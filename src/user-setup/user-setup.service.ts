import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, IsNull, Repository } from 'typeorm';
import { UserSetup } from '../database/entity/user-setup.entity.js';
import { ShootingPractice } from '../database/entity/shooting-practice.entity.js';
import { ShootingShot } from '../database/entity/shooting-shot.entity.js';
import { UserSetupDto } from './dto/user-setup.dto.js';
import { UserSetupCreateDto } from './dto/user-setup-create.dto.js';
import { ShotCountDto } from './dto/update-shot-count.dto.js';

/**
 * Service de gestion des configurations d’équipement de l’utilisateur.
 *
 * Fournit les opérations de consultation et de création des setups, ainsi que
 * le calcul et la mise à jour du nombre total de tirs enregistrés.
 */
@Injectable()
export class UserSetupService {
  constructor(
    @InjectRepository(UserSetup)
    private readonly userSetupRepository: Repository<UserSetup>,
  ) {}

  /**
   * Retourne les setups de l’utilisateur avec leur nombre de tirs.
   *
   * Les setups et leurs compteurs sont lus dans une transaction à cohérence
   * stable.
   *
   * @param userSub Identifiant de l’utilisateur propriétaire des setups.
   * @returns La liste de ses setups avec le nombre de tirs enregistrés et total.
   * @throws UnauthorizedException Si l’utilisateur n’est pas identifié.
   */
  public async findAll(userSub: string): Promise<UserSetupDto[]> {
    if (!userSub) throw new UnauthorizedException();
    return this.userSetupRepository.manager.transaction(
      'REPEATABLE READ',
      async (manager) => {
        const result = await manager.getRepository(UserSetup).find({
          where: {
            userSubId: userSub,
          },
          relations: {
            weapon: {
              factory: true,
            },
            optic: {
              factory: true,
            },
          },
        });
        const counts = await this.recordedShots(
          manager,
          result.map((setup) => setup.id),
          userSub,
        );
        return result.map((setup) =>
          this.withShotCount(setup, counts.get(setup.id) ?? 0),
        );
      },
    );
  }

  /**
   * Crée un setup pour l’utilisateur.
   *
   * @param sub Identifiant de l’utilisateur propriétaire du setup.
   * @param setup Données de la configuration à créer.
   * @returns Le setup créé avec ses compteurs de tirs initialisés à zéro.
   * @throws UnauthorizedException Si l’utilisateur n’est pas identifié.
   */
  async create(sub: string, setup: UserSetupCreateDto): Promise<UserSetupDto> {
    if (!sub) throw new UnauthorizedException();
    const entity = this.userSetupRepository.create({
      userSubId: sub,
      weapon: setup.weapon,
      optic: setup.optic,
      zeroingDistance: setup.zeroingDistance ?? 50,
    });
    const saved = await this.userSetupRepository.save(entity);
    return this.withShotCount(saved, 0);
  }

  /**
   * Recherche un setup appartenant à l’utilisateur avec son historique de tir.
   *
   * L’historique est limité aux séances non supprimées de l’utilisateur et trié
   * de la plus récente à la plus ancienne.
   *
   * @param id Identifiant du setup.
   * @param userSub Identifiant de l’utilisateur propriétaire du setup.
   * @returns Le setup, ses compteurs et son historique de séances.
   * @throws UnauthorizedException Si l’utilisateur n’est pas identifié.
   * @throws NotFoundException Si le setup n’existe pas pour cet utilisateur.
   */
  public async findById(id: number, userSub: string): Promise<UserSetupDto> {
    if (!userSub) throw new UnauthorizedException();
    const result = await this.userSetupRepository.findOne({
      where: {
        id: id,
        userSubId: userSub,
      },
      relations: {
        weapon: {
          factory: true,
          caliber: true,
        },
        optic: {
          factory: true,
        },
        shootingHistories: {
          ammunition: {
            factory: true,
          },
        },
      },
    });
    if (!result) throw new NotFoundException('Setup introuvable');
    const histories = result.shootingHistories
      .filter((s) => s.userSubId === userSub)
      .sort((a, b) => b.shootingAt.getTime() - a.shootingAt.getTime());
    const count = histories.reduce((sum, s) => sum + s.numberOfShots, 0);
    const shotCounts = histories.length
      ? await this.userSetupRepository.manager
          .getRepository(ShootingShot)
          .createQueryBuilder('shot')
          .select('shot.shootingPracticeId', 'id')
          .addSelect('COUNT(*)', 'count')
          .where('shot.shootingPracticeId IN (:...ids)', {
            ids: histories.map((s) => s.id),
          })
          .groupBy('shot.shootingPracticeId')
          .getRawMany<{ id: number; count: string }>()
      : [];
    const countsByPractice = new Map(
      shotCounts.map((row) => [Number(row.id), Number(row.count)]),
    );

    return {
      ...this.withShotCount(result, count),
      shootingHPractice: histories.map((s) => {
        return {
          ammunition: `${s.ammunition.factory.name}-${s.ammunition.name}`,
          ammunitionFactory: s.ammunition.factory.name,
          ammunitionName: s.ammunition.name,
          ammunitionWeight: s.ammunition.weight,
          numberOfShots: s.numberOfShots,
          shotCount: countsByPractice.get(s.id) ?? 0,
          version: s.version,
          stockId: s.stockId,
          distance: s.distance,
          zeroingDistance: s.zeroingDistance,
          range: s.range,
          pressure: s.pressure,
          id: s.id,
          humidity: s.humidity,
          shootingAt: s.shootingAt,
          notes: s.notes,
          windSpeed: s.windSpeed,
          windDirection: s.windDirection,
          temperature: s.temperature,
          driftCorrection: s.driftCorrection,
          elevationCorrection: s.elevationCorrection,
          spread: s.spread,
          maxAmmoSpeed: s.maxAmmoSpeed,
          minAmmoSpeed: s.minAmmoSpeed,
          standardDeviation: s.standardDeviation,
          averageSpeed: s.averageSpeed,
        };
      }),
    };
  }

  async updateZeroingDistance(
    id: number,
    userSub: string,
    zeroingDistance: number,
  ): Promise<{ zeroingDistance: number }> {
    if (!userSub) throw new UnauthorizedException();
    if (
      !Number.isInteger(zeroingDistance) ||
      zeroingDistance < 1 ||
      zeroingDistance > 2147483647
    ) {
      throw new BadRequestException('Distance de zerotage invalide');
    }
    const result = await this.userSetupRepository.update(
      { id, userSubId: userSub, deletedAt: IsNull() },
      { zeroingDistance },
    );
    if (!result.affected) throw new NotFoundException('Setup introuvable');
    return { zeroingDistance };
  }

  /**
   * Met à jour le total de tirs du setup en calculant l’ajustement par rapport
   * aux tirs déjà enregistrés dans les séances.
   *
   * @param id Identifiant du setup.
   * @param userSub Identifiant de l’utilisateur propriétaire du setup.
   * @param totalShots Nouveau total de tirs souhaité.
   * @returns Le nombre de tirs enregistrés et le total demandé.
   * @throws UnauthorizedException Si l’utilisateur n’est pas identifié.
   * @throws BadRequestException Si le total est invalide ou ne dépasse pas le
   * nombre de tirs déjà enregistrés.
   * @throws NotFoundException Si le setup n’existe pas pour cet utilisateur.
   */
  async updateShotCount(
    id: number,
    userSub: string,
    totalShots: number,
  ): Promise<ShotCountDto> {
    if (!userSub) throw new UnauthorizedException();
    if (
      !Number.isSafeInteger(totalShots) ||
      totalShots < 1 ||
      totalShots > 2147483647
    ) {
      throw new BadRequestException('Nombre de coups invalide');
    }
    return this.userSetupRepository.manager.transaction(async (manager) => {
      const repository = manager.getRepository(UserSetup);
      const setup = await repository.findOne({
        where: { id, userSubId: userSub },
        lock: { mode: 'pessimistic_write' },
      });
      if (!setup) throw new NotFoundException('Setup introuvable');
      const counts = await this.recordedShots(manager, [id], userSub);
      const recordedShots = counts.get(id) ?? 0;
      if (totalShots <= recordedShots) {
        throw new BadRequestException(
          'Le total doit dépasser celui des séances',
        );
      }
      await repository.update(
        { id, userSubId: userSub },
        { shotsAdjustment: totalShots - recordedShots },
      );
      return { recordedShots, totalShots };
    });
  }

  /**
   * Ajoute au setup les compteurs de tirs dérivés et masque son ajustement
   * interne.
   *
   * @param setup Entité de setup.
   * @param recordedShots Nombre de tirs cumulés dans les séances.
   * @returns Le setup avec ses nombres de tirs enregistrés et total.
   * @throws BadRequestException Si les compteurs calculés sont hors plage.
   */
  private withShotCount(setup: UserSetup, recordedShots: number): UserSetupDto {
    const totalShots = recordedShots + (setup.shotsAdjustment ?? 0);
    if (
      !Number.isSafeInteger(recordedShots) ||
      recordedShots < 0 ||
      !Number.isSafeInteger(totalShots)
    ) {
      throw new BadRequestException('Nombre de coups hors plage');
    }
    const { shotsAdjustment: _adjustment, ...data } = setup;
    return { ...data, recordedShots, totalShots };
  }

  /**
   * Calcule le nombre de tirs enregistrés par setup pour un utilisateur.
   *
   * Les séances supprimées ne sont pas comptabilisées.
   *
   * @param manager Gestionnaire de la transaction courante.
   * @param ids Identifiants des setups à compter.
   * @param userSub Identifiant de l’utilisateur propriétaire des séances.
   * @returns Une map associant chaque identifiant de setup au nombre de tirs.
   */
  private async recordedShots(
    manager: EntityManager,
    ids: number[],
    userSub: string,
  ): Promise<Map<number, number>> {
    if (!ids.length) return new Map();
    const rows = await manager
      .getRepository(ShootingPractice)
      .createQueryBuilder('practice')
      .select('"practice"."userSetupId"', 'id')
      .addSelect('SUM("practice"."numberOfShots")', 'count')
      .where('"practice"."userSetupId" IN (:...ids)', { ids })
      .andWhere('"practice"."userSubId" = :userSub', { userSub })
      .andWhere('"practice"."deletedAt" IS NULL')
      .groupBy('"practice"."userSetupId"')
      .getRawMany<{ id: number; count: string }>();
    return new Map(rows.map((row) => [row.id, Number(row.count)]));
  }
}

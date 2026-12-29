import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ShootingPracticeCreateDto } from './dto/shootingPracticeCreate.dto.js';
import { ShootingPracticeDto } from './dto/shootingPractice.dto.js';
import { InjectRepository } from '@nestjs/typeorm';

import { EntityManager, IsNull, Repository } from 'typeorm';
import { ShootingPractice } from '../database/entity/shooting-practice.entity.js';
import { UserSetup } from '../database/entity/user-setup.entity.js';
import { ShootingPracticeTableDto } from './dto/ShootingPracticeTable.dto.js';
import { DeleteResultDto } from '../utils/delete-result.dto.js';
import { AmmunitionStock } from '../database/entity/ammuinition-stock.entity.js';
import {
  consumeStock,
  restoreStock,
} from '../ammunition-stock/stock-quantity.js';
import { ShootingShot } from '../database/entity/shooting-shot.entity.js';
import {
  ShootingShotDto,
  ShootingShotsImportDto,
} from './dto/shootingShot.dto.js';

/**
 * Service de gestion des séances de tir.
 *
 * Gère la création, la consultation, la modification et la suppression des
 * séances, ainsi que la consommation ou la restitution des munitions du stock.
 */
@Injectable()
export class ShootingPracticeService {
  constructor(
    @InjectRepository(ShootingPractice)
    private readonly repository: Repository<ShootingPractice>,
  ) {}

  /**
   * Crée une séance de tir et, si un stock est associé, en déduit les munitions
   * consommées dans une transaction.
   *
   * @param practiceCreateDto Données de la séance à créer.
   * @param sub Identifiant de l’utilisateur propriétaire de la séance.
   * @returns La séance créée avec les informations de son équipement.
   * @throws UnauthorizedException Si l’utilisateur n’est pas identifié.
   * @throws BadRequestException Si le nombre de tirs, la munition ou les
   * quantités prélevées du stock sont invalides ou incohérents.
   * @throws NotFoundException Si le setup ou le stock est introuvable.
   */
  public async create(
    practiceCreateDto: ShootingPracticeCreateDto,
    sub: string,
  ): Promise<ShootingPracticeDto> {
    if (!sub) throw new UnauthorizedException();
    this.validateShots(practiceCreateDto.numberOfShots, false);
    return this.repository.manager.transaction(async (manager) => {
      await this.lockSetup(manager, practiceCreateDto.userSetupId, sub);
      let stock: AmmunitionStock | null = null;
      if (practiceCreateDto.stockId != null) {
        if (
          !Number.isInteger(practiceCreateDto.ammunition?.id) ||
          practiceCreateDto.ammunition.id < 1
        )
          throw new BadRequestException('Munition invalide');
        stock = await this.lockStock(manager, practiceCreateDto.stockId, sub);
        const matching = await manager.getRepository(AmmunitionStock).findOne({
          where: {
            id: stock.id,
            userSubId: sub,
            ammunition: { id: practiceCreateDto.ammunition?.id },
          },
        });
        if (!matching)
          throw new BadRequestException('Munition du stock incoherente');
        const boxes = practiceCreateDto.stockBoxes;
        const loose = practiceCreateDto.stockLoose;
        if (
          !Number.isInteger(boxes) ||
          !Number.isInteger(loose) ||
          boxes! < 0 ||
          loose! < 0 ||
          loose! > practiceCreateDto.numberOfShots ||
          (boxes! > 0 && loose! === practiceCreateDto.numberOfShots) ||
          boxes! * stock.boxPackaging + loose! <
            practiceCreateDto.numberOfShots ||
          boxes! * stock.boxPackaging + loose! >
            stock.boxQuantity * stock.boxPackaging + stock.quantityOutOfBox
        )
          throw new BadRequestException('Quantites de seance incoherentes');
        consumeStock(stock, practiceCreateDto.numberOfShots, boxes);
        await manager.getRepository(AmmunitionStock).save(stock);
      } else if (
        practiceCreateDto.stockBoxes !== undefined ||
        practiceCreateDto.stockLoose !== undefined
      ) {
        throw new BadRequestException('Stock absent');
      }
      const repository = manager.getRepository(ShootingPractice);
      const entity = repository.create({
        userSubId: sub,
        ammunition: practiceCreateDto.ammunition,
        distance: practiceCreateDto.distance,
        zeroingDistance: practiceCreateDto.zeroingDistance,
        humidity: practiceCreateDto.humidity,
        notes: practiceCreateDto.notes,
        numberOfShots: practiceCreateDto.numberOfShots,
        pressure: practiceCreateDto.pressure,
        range: practiceCreateDto.range,
        shootingAt: practiceCreateDto.shootingAt,
        userSetup: {
          id: practiceCreateDto.userSetupId,
        },
        temperature: practiceCreateDto.temperature,
        windDirection: practiceCreateDto.windDirection,
        windSpeed: practiceCreateDto.windSpeed,
        elevationCorrection: practiceCreateDto.elevationCorrection,
        driftCorrection: practiceCreateDto.driftCorrection,
        spread: practiceCreateDto.spread,
        maxAmmoSpeed: practiceCreateDto.maxAmmoSpeed,
        minAmmoSpeed: practiceCreateDto.minAmmoSpeed,
        standardDeviation: practiceCreateDto.standardDeviation,
        averageSpeed: practiceCreateDto.averageSpeed,
        stockId: stock?.id ?? null,
        stockConsumed: stock ? practiceCreateDto.numberOfShots : 0,
      });
      const created = await repository.save(entity);
      if (practiceCreateDto.shots?.length)
        await this.insertShots(manager, created.id, practiceCreateDto.shots);
      const saved = await repository.findOneOrFail({
        where: {
          id: created.id,
        },
        relations: {
          userSetup: {
            optic: {
              factory: true,
            },
            weapon: {
              factory: true,
            },
          },
        },
      });
      return this.mapToDto(saved, practiceCreateDto.userSetupId);
    });
  }

  /**
   * Convertit une séance en DTO en y ajoutant les noms de son équipement.
   *
   * @param entity Entité de séance chargée avec son setup et son équipement.
   * @param userSetupid Identifiant du setup associé à la séance.
   * @returns La séance formatée en DTO.
   */
  private mapToDto(
    entity: ShootingPractice,
    userSetupid: number,
  ): ShootingPracticeDto {
    return {
      ...entity,
      setup: {
        opticFactoryName: entity.userSetup.optic.factory.name,
        opticName: entity.userSetup.optic.name,
        weaponFactoryName: entity.userSetup.weapon.factory.name,
        weaponName: entity.userSetup.weapon.name,
      },
      userSetupId: userSetupid,
    };
  }

  /**
   * Recherche une séance par son identifiant.
   *
   * @param id Identifiant de la séance.
   * @returns La séance avec les informations de son setup et de son équipement.
   * @throws EntityNotFoundError Si aucune séance ne correspond à cet
   * identifiant.
   */
  public async findById(id: number): Promise<ShootingPracticeDto> {
    const practice = await this.repository.findOneOrFail({
      where: {
        id: id,
      },
      relations: {
        userSetup: {
          optic: {
            factory: true,
          },
          weapon: {
            factory: true,
          },
        },
      },
    });
    return this.mapToDto(practice, practice.userSetup.id);
  }

  /**
   * Met à jour une séance appartenant à l’utilisateur.
   *
   * Ajuste également le stock associé selon la différence du nombre de tirs,
   * puis retourne la séance mise à jour sous forme de DTO de tableau.
   *
   * @param id Identifiant de la séance à modifier.
   * @param practiceTableDto Nouvelles données de la séance, avec sa version.
   * @param userSub Identifiant de l’utilisateur propriétaire de la séance.
   * @returns La séance mise à jour.
   * @throws UnauthorizedException Si l’utilisateur n’est pas identifié.
   * @throws BadRequestException Si les identifiants ou le nombre de tirs sont
   * invalides.
   * @throws ConflictException Si la version de la séance est obsolète ou si le
   * stock ne permet pas l’ajustement demandé.
   * @throws NotFoundException Si la séance ou le stock associé est introuvable.
   */
  async update(
    id: number,
    practiceTableDto: ShootingPracticeTableDto,
    userSub: string,
  ): Promise<ShootingPracticeTableDto> {
    if (!userSub) {
      throw new UnauthorizedException();
    }
    if (id !== practiceTableDto.id) {
      throw new BadRequestException('Identifiants de séance incohérents');
    }
    return this.repository.manager.transaction(async (manager) => {
      const repository = manager.getRepository(ShootingPractice);
      const current = await this.lockPracticeSetup(manager, id, userSub);
      this.validateShots(
        practiceTableDto.numberOfShots,
        current.numberOfShots === 0 && practiceTableDto.numberOfShots === 0,
      );
      if (current.version !== practiceTableDto.version)
        throw new ConflictException('Seance modifiee, rechargez la page');
      const difference = practiceTableDto.numberOfShots - current.numberOfShots;
      if (current.stockId && difference !== 0) {
        const stock = await this.lockStock(manager, current.stockId, userSub);
        if (difference > 0) consumeStock(stock, difference);
        else restoreStock(stock, -difference);
        await manager.getRepository(AmmunitionStock).save(stock);
      }
      const result = await repository.update(
        { id, userSubId: userSub, deletedAt: IsNull() },
        {
          standardDeviation: practiceTableDto.standardDeviation,
          windDirection: practiceTableDto.windDirection,
          temperature: practiceTableDto.temperature,
          shootingAt: practiceTableDto.shootingAt,
          range: practiceTableDto.range,
          pressure: practiceTableDto.pressure,
          numberOfShots: practiceTableDto.numberOfShots,
          notes: practiceTableDto.notes,
          distance: practiceTableDto.distance,
          driftCorrection: practiceTableDto.driftCorrection,
          elevationCorrection: practiceTableDto.elevationCorrection,
          humidity: practiceTableDto.humidity,
          maxAmmoSpeed: practiceTableDto.maxAmmoSpeed,
          minAmmoSpeed: practiceTableDto.minAmmoSpeed,
          spread: practiceTableDto.spread,
          averageSpeed: practiceTableDto.averageSpeed,
          windSpeed: practiceTableDto.windSpeed,
          stockConsumed: current.stockId ? practiceTableDto.numberOfShots : 0,
        },
      );
      if (!result.affected) {
        throw new NotFoundException('Séance introuvable');
      }

      return this.findTableDto(repository, id, userSub);
    });
  }

  async findShots(id: number, userSub: string): Promise<ShootingShotDto[]> {
    if (!userSub) throw new UnauthorizedException();
    const practice = await this.repository.findOne({
      where: { id, userSubId: userSub },
    });
    if (!practice) throw new NotFoundException('Séance introuvable');
    const shots = await this.repository.manager
      .getRepository(ShootingShot)
      .find({
        where: { shootingPracticeId: id },
        order: { number: 'ASC' },
      });
    return shots.map(
      ({ number, speed, deviation, time, cleanBore, coldBore, note }) => ({
        number,
        speed,
        deviation,
        time,
        cleanBore,
        coldBore,
        note,
      }),
    );
  }

  /**
   * Remplace les tirs chronographiés d’une séance et ses statistiques de
   * vitesse. La date, le nombre de tirs et le stock ne sont pas modifiés.
   *
   * @param id Identifiant de la séance.
   * @param importDto Tirs et statistiques du fichier, avec la version.
   * @param userSub Identifiant de l’utilisateur propriétaire de la séance.
   * @returns La séance mise à jour.
   * @throws UnauthorizedException Si l’utilisateur n’est pas identifié.
   * @throws ConflictException Si la version de la séance est obsolète.
   * @throws NotFoundException Si la séance est introuvable.
   */
  async replaceShots(
    id: number,
    importDto: ShootingShotsImportDto,
    userSub: string,
  ): Promise<ShootingPracticeTableDto> {
    if (!userSub) throw new UnauthorizedException();
    return this.repository.manager.transaction(async (manager) => {
      const repository = manager.getRepository(ShootingPractice);
      const current = await this.lockPracticeSetup(manager, id, userSub);
      if (current.version !== importDto.version)
        throw new ConflictException('Seance modifiee, rechargez la page');
      await manager
        .getRepository(ShootingShot)
        .delete({ shootingPracticeId: id });
      await this.insertShots(manager, id, importDto.shots);
      await repository.update(
        { id, userSubId: userSub },
        {
          averageSpeed: importDto.averageSpeed,
          standardDeviation: importDto.standardDeviation,
          spread: importDto.spread,
          minAmmoSpeed: importDto.minAmmoSpeed,
          maxAmmoSpeed: importDto.maxAmmoSpeed,
        },
      );
      return this.findTableDto(repository, id, userSub);
    });
  }

  private async insertShots(
    manager: EntityManager,
    shootingPracticeId: number,
    shots: ShootingShotDto[],
  ): Promise<void> {
    await manager.getRepository(ShootingShot).insert(
      shots.map((shot) => ({
        shootingPracticeId,
        number: shot.number,
        speed: shot.speed,
        deviation: shot.deviation,
        time: shot.time,
        cleanBore: shot.cleanBore,
        coldBore: shot.coldBore,
        note: shot.note,
      })),
    );
  }

  private async findTableDto(
    repository: Repository<ShootingPractice>,
    id: number,
    userSub: string,
  ): Promise<ShootingPracticeTableDto> {
    const practice = await repository.findOne({
      where: { id, userSubId: userSub },
      relations: { ammunition: { factory: true } },
    });
    if (!practice) throw new NotFoundException('Séance introuvable');
    return this.mapEntityToTableDto(practice);
  }

  /**
   * Convertit une séance en DTO pour l’affichage dans le tableau.
   *
   * @param entity Entité de séance, éventuellement chargée avec sa munition et
   * son fabricant.
   * @returns La séance avec le nom de munition formaté pour le tableau.
   */
  private mapEntityToTableDto(
    entity: ShootingPractice,
  ): ShootingPracticeTableDto {
    return {
      ...entity,
      ammunition: [entity.ammunition?.factory?.name, entity.ammunition?.name]
        .filter(Boolean)
        .join('-'),
    };
  }

  /**
   * Supprime une séance appartenant à l’utilisateur.
   *
   * Si la séance consomme un stock, la valeur de `restore` détermine si les
   * munitions consommées doivent y être restituées avant la suppression.
   *
   * @param id Identifiant de la séance à supprimer.
   * @param userSub Identifiant de l’utilisateur propriétaire de la séance.
   * @param restore Indique s’il faut restituer les munitions consommées au stock.
   * @returns Le résultat de la suppression.
   * @throws UnauthorizedException Si l’utilisateur n’est pas identifié.
   * @throws BadRequestException Si le choix de restitution est requis ou si la
   * quantité restaurée est invalide.
   * @throws NotFoundException Si la séance ou le stock associé est introuvable.
   */
  public async delete(
    id: number,
    userSub: string,
    restore?: boolean,
  ): Promise<DeleteResultDto> {
    if (!userSub) {
      throw new UnauthorizedException();
    }
    return this.repository.manager.transaction(async (manager) => {
      const current = await this.lockPracticeSetup(manager, id, userSub);
      if (current.stockId) {
        if (restore === undefined)
          throw new BadRequestException('Choix de restitution requis');
        if (restore) {
          const stock = await this.lockStock(manager, current.stockId, userSub);
          restoreStock(stock, current.stockConsumed);
          await manager.getRepository(AmmunitionStock).save(stock);
        }
      }
      const result = await manager
        .getRepository(ShootingPractice)
        .delete({ id, userSubId: userSub });

      if (
        result.affected === null ||
        result.affected === undefined ||
        result.affected === 0
      ) {
        throw new NotFoundException('Suppression impossible id inconnu');
      }
      return {
        id: id,
        deleted: result.affected > 0,
      };
    });
  }

  /**
   * Vérifie que le nombre de tirs est un entier dans la plage autorisée.
   *
   * @param value Nombre de tirs à vérifier.
   * @param allowZero Indique si zéro est accepté.
   * @throws BadRequestException Si la valeur n’est pas un entier autorisé.
   */
  private validateShots(value: number, allowZero: boolean): void {
    if (
      !Number.isInteger(value) ||
      value < (allowZero ? 0 : 1) ||
      value > 2147483647
    ) {
      throw new BadRequestException('Nombre de coups invalide');
    }
  }

  /**
   * Verrouille le setup de l’utilisateur dans la transaction courante.
   *
   * @param manager Gestionnaire de la transaction.
   * @param id Identifiant du setup.
   * @param userSub Identifiant de l’utilisateur propriétaire du setup.
   * @throws NotFoundException Si le setup n’existe pas pour cet utilisateur.
   */
  private async lockSetup(
    manager: EntityManager,
    id: number,
    userSub: string,
  ): Promise<void> {
    const setup = await manager.getRepository(UserSetup).findOne({
      where: { id, userSubId: userSub },
      lock: { mode: 'pessimistic_write' },
    });
    if (!setup) throw new NotFoundException('Setup introuvable');
  }

  /**
   * Verrouille le setup puis la séance de l’utilisateur dans la transaction.
   *
   * @param manager Gestionnaire de la transaction.
   * @param id Identifiant de la séance.
   * @param userSub Identifiant de l’utilisateur propriétaire de la séance.
   * @returns La séance verrouillée.
   * @throws NotFoundException Si la séance, son setup ou la séance verrouillée
   * est introuvable pour cet utilisateur.
   */
  private async lockPracticeSetup(
    manager: EntityManager,
    id: number,
    userSub: string,
  ): Promise<ShootingPractice> {
    const practice = await manager.getRepository(ShootingPractice).findOne({
      where: { id, userSubId: userSub },
      relations: { userSetup: true },
    });
    if (!practice?.userSetup) throw new NotFoundException('Séance introuvable');
    await this.lockSetup(manager, practice.userSetup.id, userSub);
    const locked = await manager.getRepository(ShootingPractice).findOne({
      where: { id, userSubId: userSub },
      lock: { mode: 'pessimistic_write' },
    });
    if (!locked) throw new NotFoundException('Séance introuvable');
    return locked;
  }

  /**
   * Verrouille le stock de l’utilisateur dans la transaction courante.
   *
   * @param manager Gestionnaire de la transaction.
   * @param id Identifiant du stock.
   * @param userSubId Identifiant de l’utilisateur propriétaire du stock.
   * @returns Le stock verrouillé.
   * @throws NotFoundException Si le stock n’existe pas pour cet utilisateur.
   */
  private async lockStock(
    manager: EntityManager,
    id: number,
    userSubId: string,
  ): Promise<AmmunitionStock> {
    const stock = await manager.getRepository(AmmunitionStock).findOne({
      where: { id, userSubId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!stock) throw new NotFoundException('Stock introuvable');
    return stock;
  }
}

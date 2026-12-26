import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { UserSetup } from '../database/entity/user-setup.entity.js';
import { ShootingPractice } from '../database/entity/shooting-practice.entity.js';
import { UserSetupDto } from './dto/user-setup.dto.js';
import { UserSetupCreateDto } from './dto/user-setup-create.dto.js';
import { ShotCountDto } from './dto/update-shot-count.dto.js';

@Injectable()
export class UserSetupService {
  constructor(
    @InjectRepository(UserSetup)
    private readonly userSetupRepository: Repository<UserSetup>,
  ) {}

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

  async create(sub: string, setup: UserSetupCreateDto): Promise<UserSetupDto> {
    if (!sub) throw new UnauthorizedException();
    const entity = this.userSetupRepository.create({
      userSubId: sub,
      weapon: setup.weapon,
      optic: setup.optic,
    });
    const saved = await this.userSetupRepository.save(entity);
    return this.withShotCount(saved, 0);
  }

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

    return {
      ...this.withShotCount(result, count),
      shootingHPractice: histories.map((s) => {
        return {
          ammunition: `${s.ammunition.factory.name}-${s.ammunition.name}`,
          numberOfShots: s.numberOfShots,
          version: s.version,
          stockId: s.stockId,
          distance: s.distance,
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
        };
      }),
    };
  }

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

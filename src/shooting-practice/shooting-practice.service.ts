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

@Injectable()
export class ShootingPracticeService {
  constructor(
    @InjectRepository(ShootingPractice)
    private readonly repository: Repository<ShootingPractice>,
  ) {}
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
        stockId: stock?.id ?? null,
        stockConsumed: stock ? practiceCreateDto.numberOfShots : 0,
      });
      const created = await repository.save(entity);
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
          windSpeed: practiceTableDto.windSpeed,
          stockConsumed: current.stockId ? practiceTableDto.numberOfShots : 0,
        },
      );
      if (!result.affected) {
        throw new NotFoundException('Séance introuvable');
      }

      const updated = await repository.findOne({
        where: { id, userSubId: userSub },
        relations: { ammunition: { factory: true } },
      });
      if (!updated) {
        throw new NotFoundException('Séance introuvable');
      }
      return this.mapEntityToTableDto(updated);
    });
  }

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

  private validateShots(value: number, allowZero: boolean): void {
    if (
      !Number.isInteger(value) ||
      value < (allowZero ? 0 : 1) ||
      value > 2147483647
    ) {
      throw new BadRequestException('Nombre de coups invalide');
    }
  }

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

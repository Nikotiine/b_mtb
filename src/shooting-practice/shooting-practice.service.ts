import {
  BadRequestException,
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
    this.validateShots(practiceCreateDto.numberOfShots);
    return this.repository.manager.transaction(async (manager) => {
      await this.lockSetup(manager, practiceCreateDto.userSetupId, sub);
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
    this.validateShots(practiceTableDto.numberOfShots);
    return this.repository.manager.transaction(async (manager) => {
      const repository = manager.getRepository(ShootingPractice);
      await this.lockPracticeSetup(manager, id, userSub);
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

  public async delete(id: number, userSub: string): Promise<DeleteResultDto> {
    if (!userSub) {
      throw new UnauthorizedException();
    }
    return this.repository.manager.transaction(async (manager) => {
      await this.lockPracticeSetup(manager, id, userSub);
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

  private validateShots(value: number): void {
    if (!Number.isInteger(value) || value < 0 || value > 2147483647) {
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
  ): Promise<void> {
    const practice = await manager.getRepository(ShootingPractice).findOne({
      where: { id, userSubId: userSub },
      relations: { userSetup: true },
    });
    if (!practice?.userSetup) throw new NotFoundException('Séance introuvable');
    await this.lockSetup(manager, practice.userSetup.id, userSub);
  }
}

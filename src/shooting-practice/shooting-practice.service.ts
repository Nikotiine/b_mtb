import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ShootingPracticeCreateDto } from './dto/shootingPracticeCreate.dto.js';
import { ShootingPracticeDto } from './dto/shootingPractice.dto.js';
import { InjectRepository } from '@nestjs/typeorm';

import { Repository } from 'typeorm';
import { ShootingPractice } from '../database/entity/shooting-practice.entity.js';
import { ShootingPracticeTableDto } from './dto/ShootingPracticeTable.dto.js';
import { DeleteResultDto } from '../utils/delete-result.dto.js';
import { NotFoundError } from 'rxjs';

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
    const entity = this.repository.create({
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
    const created = await this.repository.save(entity);
    const saved = await this.repository.findOneOrFail({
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
  ): Promise<ShootingPracticeTableDto> {
    const existingStock = await this.repository.findOne({
      where: { id },
    });
    if (!existingStock) {
      throw new Error('Stock not found');
    }
    const preload = await this.repository.preload({
      id: practiceTableDto.id,
      standardDeviation: practiceTableDto.elevationCorrection,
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
    });
    if (preload) {
      const updated = await this.repository.save(preload);
      return this.mapEntityToTableDto(updated);
    }

    return practiceTableDto;
  }

  private mapEntityToTableDto(
    entity: ShootingPractice,
  ): ShootingPracticeTableDto {
    return {
      ...entity,
      ammunition: `${entity.ammunition.factory.name}-${entity.ammunition.name}`,
    };
  }

  public async delete(id: number, userSub: string): Promise<DeleteResultDto> {
    if (!userSub) {
      throw new UnauthorizedException();
    }
    const result = await this.repository.delete({ id, userSubId: userSub });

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
  }
}

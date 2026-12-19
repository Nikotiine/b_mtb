import { Injectable } from '@nestjs/common';
import { ShootingPracticeCreateDto } from './dto/shootingPracticeCreate.dto.js';
import { ShootingPracticeDto } from './dto/shootingPractice.dto.js';
import { InjectRepository } from '@nestjs/typeorm';

import { Repository } from 'typeorm';
import { ShootingPractice } from '../database/entity/shooting-practice.entity.js';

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

  async findById(id: number): Promise<ShootingPracticeDto> {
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
}

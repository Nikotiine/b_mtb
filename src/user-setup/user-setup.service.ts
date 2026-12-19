import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserSetup } from '../database/entity/user-setup.entity.js';
import { UserSetupDto } from './dto/user-setup.dto.js';
import { UserSetupCreateDto } from './dto/user-setup-create.dto.js';

@Injectable()
export class UserSetupService {
  constructor(
    @InjectRepository(UserSetup)
    private readonly userSetupRepository: Repository<UserSetup>,
  ) {}

  public async findAll(userSub: string): Promise<UserSetupDto[]> {
    const result = await this.userSetupRepository.find({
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
    return result;
  }

  async create(sub: string, setup: UserSetupCreateDto): Promise<UserSetupDto> {
    const entity = this.userSetupRepository.create({
      userSubId: sub,
      weapon: setup.weapon,
      optic: setup.optic,
    });
    return await this.userSetupRepository.save(entity);
  }

  public async findById(id: number): Promise<UserSetupDto> {
    const result = await this.userSetupRepository.findOneOrFail({
      where: {
        id: id,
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

    return {
      ...result,
      shootingHPractice: result.shootingHistories.map((s) => {
        return {
          ammunition: `${s.ammunition.factory.name}-${s.ammunition.name}`,
          numberOfShots: s.numberOfShots,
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
}

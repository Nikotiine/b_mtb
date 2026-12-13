import { Injectable } from '@nestjs/common';
import { WeaponDto } from './dto/WeaponDto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Weapon } from '../database/entity/weapon.entity.js';

@Injectable()
export class WeaponService {
  constructor(
    @InjectRepository(Weapon)
    private readonly weaponRepository: Repository<Weapon>,
  ) {}

  public async findAll(): Promise<WeaponDto[]> {
    return await this.weaponRepository.find({
      relations: {
        caliber: true,
        factory: true,
      },
    });
  }
}

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { WeaponDto } from './dto/WeaponDto.js';
import { WeaponCreateDto } from './dto/weapon-create.dto.js';
import { WeaponUpdateDto } from './dto/weapon-update.dto.js';
import { Weapon } from '../database/entity/weapon.entity.js';
import { Factory } from '../database/entity/factory.entity.js';
import { Caliber } from '../database/entity/caliber.entity.js';
import { CodeError } from '../enums/code-error.enum.js';
import { DeleteResultDto } from '../utils/delete-result.dto.js';

@Injectable()
export class WeaponService {
  constructor(
    @InjectRepository(Weapon)
    private readonly weaponRepository: Repository<Weapon>,
    @InjectRepository(Factory)
    private readonly factoryRepository: Repository<Factory>,
    @InjectRepository(Caliber)
    private readonly caliberRepository: Repository<Caliber>,
  ) {}

  public async findAll(): Promise<WeaponDto[]> {
    return await this.weaponRepository.find({
      relations: { caliber: true, factory: true },
    });
  }

  public async create(dto: WeaponCreateDto): Promise<WeaponDto> {
    const [factory, caliber] = await Promise.all([
      this.factoryRepository.findOneBy({ id: dto.factory.id }),
      this.caliberRepository.findOneBy({ id: dto.caliber.id }),
    ]);
    if (!factory || !caliber) {
      throw new BadRequestException('Fabricant ou calibre introuvable');
    }
    const entity = this.weaponRepository.create({
      name: dto.name,
      barrelLength: dto.barrelLength,
      strips: dto.strips,
      factory,
      caliber,
    });
    try {
      return await this.weaponRepository.save(entity);
    } catch (error) {
      this.rethrowConstraint(error);
    }
  }

  public async update(id: number, dto: WeaponUpdateDto): Promise<WeaponDto> {
    if (dto.barrelLength === undefined && dto.strips === undefined) {
      throw new BadRequestException('Aucune modification fournie');
    }
    try {
      const result = await this.weaponRepository.update({ id }, dto);
      if (!result.affected) throw new NotFoundException('Arme introuvable');
    } catch (error) {
      this.rethrowConstraint(error);
    }
    const weapon = await this.weaponRepository.findOne({
      where: { id },
      relations: { factory: true, caliber: true },
    });
    if (!weapon) throw new NotFoundException('Arme introuvable');
    return weapon;
  }

  public async delete(id: number): Promise<DeleteResultDto> {
    try {
      const result = await this.weaponRepository.delete({ id });
      if (!result.affected) throw new NotFoundException('Arme introuvable');
      return { id, deleted: true };
    } catch (error) {
      this.rethrowConstraint(error);
    }
  }

  private rethrowConstraint(error: unknown): never {
    if (error instanceof QueryFailedError) {
      const driverError = error.driverError as {
        code?: string;
        constraint?: string;
      };
      if (
        driverError.code === '23505' &&
        driverError.constraint === 'UQ_weapon_identity'
      ) {
        throw new ConflictException(CodeError.WEAPON_IS_EXIST);
      }
      if (
        driverError.code === '23503' &&
        driverError.constraint === 'FK_2ac594e2696dd2edbf89d661796'
      ) {
        throw new ConflictException(CodeError.WEAPON_IN_USE);
      }
    }
    throw error;
  }
}

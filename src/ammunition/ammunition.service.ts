import { BadRequestException, Injectable } from '@nestjs/common';
import { Ammunition } from '../database/entity/ammunition.entity.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateAmmunitionDto } from './dto/create-ammunition.dto.js';
import { CodeError } from '../enums/code-error.enum.js';
import { AmmunitionDto } from './dto/ammunition.dto.js';

@Injectable()
export class AmmunitionService {
  constructor(
    @InjectRepository(Ammunition)
    private readonly ammunitionRepository: Repository<Ammunition>,
  ) {}

  public async create(ammunition: CreateAmmunitionDto): Promise<AmmunitionDto> {
    await this.verifyIfNotExist(ammunition.name, ammunition.factory.id);
    const entity: Ammunition = this.ammunitionRepository.create({
      name: ammunition.name,
      description: ammunition.description,
      caliber: ammunition.caliber,
      factory: ammunition.factory,
      initialSpeed: ammunition.initialSpeed,
    });
    return await this.ammunitionRepository.save(entity);
  }

  public async findAll(): Promise<AmmunitionDto[]> {
    return this.ammunitionRepository.find();
  }

  private async verifyIfNotExist(
    name: string,
    factoryId: number,
  ): Promise<void> {
    const ammunition = await this.ammunitionRepository.findOne({
      where: {
        name: name,
        factory: {
          id: factoryId,
        },
      },
    });

    if (ammunition) {
      throw new BadRequestException(CodeError.AMMUNITION_IS_EXIST);
    }
  }
}

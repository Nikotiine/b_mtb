import { BadRequestException, Injectable } from '@nestjs/common';
import { Ammunition } from '../database/entity/ammunition.entity.js';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { CreateAmmunitionDto } from './dto/create-ammunition.dto.js';
import { CodeError } from '../enums/code-error.enum.js';
import { AmmunitionDto } from './dto/ammunition.dto.js';
import { buildWhereGeneric } from '../utils/where-builder.js';
import { AmmunitionFilter } from './filters/ammunition.filter.js';
import { ammunitionWhereFilterConfig } from './filters/ammunition-where-filter.config.js';
import { PaginatedResponseDto } from '../decorators/paginated-response.decorator.js';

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
      weight: ammunition.weight,
    });
    return await this.ammunitionRepository.save(entity);
  }

  public async findAll(
    filters: AmmunitionFilter,
  ): Promise<PaginatedResponseDto<AmmunitionDto>> {
    const { limit = 10, offset = 0 } = filters;
    const where: FindOptionsWhere<Ammunition> = buildWhereGeneric<
      AmmunitionFilter,
      Ammunition
    >(filters, ammunitionWhereFilterConfig);
    const [entities, total] = await this.ammunitionRepository.findAndCount({
      relations: {
        factory: true,
        caliber: true,
      },
      where,
      take: limit,
      skip: offset,
      order: { id: 'DESC' },
    });
    return new PaginatedResponseDto<AmmunitionDto>(
      entities,
      total,
      limit,
      offset,
    );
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

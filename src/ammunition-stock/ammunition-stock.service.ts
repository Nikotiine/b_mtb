import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AmmunitionStock } from '../database/entity/ammuinition-stock.entity.js';
import { AmmunitionStockDto } from './dto/ammunition-stock.dto.js';
import { AmmunitionStockCreateDto } from './dto/ammunition-stock-create.dto.js';
import { AmmunitionDto } from '../ammunition/dto/ammunition.dto.js';
import { Ammunition } from '../database/entity/ammunition.entity.js';
import { DeleteResultDto } from '../utils/delete-result.dto.js';
import { ShootingPractice } from '../database/entity/shooting-practice.entity.js';
import { StockPracticeDto } from './dto/stock-practice.dto.js';
import { PaginatedResponseDto } from '../decorators/paginated-response.decorator.js';
import { StockByPracticeFilter } from './filters/stock-by-practice.filter.js';

@Injectable()
export class AmmunitionStockService {
  constructor(
    @InjectRepository(AmmunitionStock)
    private readonly ammunitionStockRepository: Repository<AmmunitionStock>,
  ) {}

  public async create(
    stock: AmmunitionStockCreateDto,
    userSub: string,
  ): Promise<AmmunitionStockDto> {
    if (!userSub) throw new UnauthorizedException();
    this.validateStock(stock);
    const entity = this.ammunitionStockRepository.create({
      userSubId: userSub,
      ammunition: stock.ammunition,
      boxPackaging: stock.boxPackaging,
      boxQuantity: stock.boxQuantity,
      quantityOutOfBox: stock.quantityOutOfBox,
    });
    try {
      return await this.ammunitionStockRepository.save(entity);
    } catch (error) {
      this.rethrowConflict(error);
    }
  }

  public async update(
    id: number,
    stock: AmmunitionStockDto,
    userSub: string,
  ): Promise<AmmunitionStockDto> {
    if (!userSub) throw new UnauthorizedException();
    if (
      id !== stock.id ||
      userSub !== stock.userSubId ||
      !Number.isInteger(stock.version)
    )
      throw new BadRequestException('Stock invalide');
    this.validateStock(stock);
    try {
      return await this.ammunitionStockRepository.manager.transaction(
        async (manager) => {
          const repository = manager.getRepository(AmmunitionStock);
          const existing = await repository.findOne({
            where: { id, userSubId: userSub },
            lock: { mode: 'pessimistic_write' },
          });
          if (!existing) throw new NotFoundException('Stock introuvable');
          if (existing.version !== stock.version)
            throw new ConflictException('Stock modifie, rechargez la page');
          const linked = await manager
            .getRepository(ShootingPractice)
            .countBy({ stockId: id });
          const sameAmmo = await repository.findOne({
            where: { id, ammunition: { id: stock.ammunition.id } },
          });
          if (linked && !sameAmmo)
            throw new ConflictException('Stock lie a une seance');
          return repository.save(
            Object.assign(existing, {
              boxQuantity: stock.boxQuantity,
              boxPackaging: stock.boxPackaging,
              quantityOutOfBox: stock.quantityOutOfBox,
              ammunition: stock.ammunition,
            }),
          );
        },
      );
    } catch (error) {
      this.rethrowConflict(error);
    }
  }

  public async findAll(userSub: string): Promise<AmmunitionStockDto[]> {
    const result = await this.ammunitionStockRepository.find({
      where: {
        userSubId: userSub,
      },
      relations: {
        ammunition: {
          factory: true,
          caliber: true,
        },
      },
    });
    return result;
  }

  public async delete(id: number, userSub: string): Promise<DeleteResultDto> {
    if (!userSub) {
      throw new UnauthorizedException();
    }

    try {
      const result = await this.ammunitionStockRepository.delete({
        id,
        userSubId: userSub,
      });
      if (!result.affected)
        throw new NotFoundException('Suppression impossible id inconnu');
      return { id, deleted: true };
    } catch (error) {
      this.rethrowConflict(error);
    }
  }

  public async findPractices(
    userSub: string,
    filters: StockByPracticeFilter,
  ): Promise<PaginatedResponseDto<StockPracticeDto>> {
    const { limit = 5, offset = 0 } = filters;
    console.log(filters);
    if (!userSub) throw new UnauthorizedException();
    const stock = await this.ammunitionStockRepository.findOne({
      where: { id: filters.practiceId, userSubId: userSub },
    });
    if (!stock) throw new NotFoundException('Stock introuvable');
    const [entities, total] = await this.ammunitionStockRepository.manager
      .getRepository(ShootingPractice)
      .findAndCount({
        where: { stockId: filters.practiceId, userSubId: userSub },
        relations: { userSetup: { weapon: { factory: true }, optic: true } },
        order: { shootingAt: 'DESC' },
        take: limit,
        skip: offset,
      });

    const data = entities.map((practice) => ({
      id: practice.id,
      shootingAt: practice.shootingAt,
      numberOfShots: practice.stockConsumed,
      range: practice.range,
      setup: [
        practice.userSetup?.weapon?.factory?.name,
        practice.userSetup?.weapon?.name,
        practice.userSetup?.optic?.name,
      ]
        .filter(Boolean)
        .join(' / '),
    }));
    return new PaginatedResponseDto<StockPracticeDto>(
      data,
      total,
      limit,
      offset,
    );
  }

  private validateStock(stock: AmmunitionStockCreateDto): void {
    if (
      !Number.isInteger(stock.ammunition?.id) ||
      stock.ammunition.id < 1 ||
      [stock.boxQuantity, stock.boxPackaging, stock.quantityOutOfBox].some(
        (value) => !Number.isInteger(value) || value < 0 || value > 2147483647,
      )
    )
      throw new BadRequestException('Quantites de stock invalides');
  }

  private rethrowConflict(error: unknown): never {
    const code =
      (error as { driverError?: { code?: string }; code?: string })?.driverError
        ?.code ?? (error as { code?: string })?.code;
    if (code === '23505')
      throw new ConflictException('Cette munition existe deja dans le stock');
    if (code === '23503')
      throw new ConflictException(
        'Stock lie a une seance ou munition inconnue',
      );
    throw error;
  }

  public async findByCaliberId(
    userSub: string,
    caliberId: number,
  ): Promise<AmmunitionDto[]> {
    const result = await this.ammunitionStockRepository.find({
      where: {
        userSubId: userSub,
        ammunition: {
          caliber: {
            id: caliberId,
          },
        },
      },
      relations: {
        ammunition: {
          caliber: true,
          factory: true,
        },
      },
    });

    return result
      .map((stock) => stock.ammunition)
      .filter((ammo): ammo is Ammunition => Boolean(ammo));
  }
}

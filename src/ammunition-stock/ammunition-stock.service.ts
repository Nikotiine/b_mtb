import {
  Injectable,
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
    const entity = this.ammunitionStockRepository.create({
      userSubId: userSub,
      ammunition: stock.ammunition,
      boxPackaging: stock.boxPackaging,
      boxQuantity: stock.boxQuantity,
      quantityOutOfBox: stock.quantityOutOfBox,
    });
    return await this.ammunitionStockRepository.save(entity);
  }

  public async update(
    id: number,
    stock: AmmunitionStockDto,
    userSub: string,
  ): Promise<AmmunitionStockDto> {
    if (userSub !== stock.userSubId) {
      throw new Error('User not authorized to update this stock');
    }
    const existingStock = await this.ammunitionStockRepository.findOne({
      where: { id },
    });
    if (!existingStock) {
      throw new Error('Stock not found');
    }
    if (existingStock.userSubId !== userSub) {
      throw new Error('User not authorized to update this stock');
    }
    const preload = await this.ammunitionStockRepository.preload({
      id: stock.id,
      boxQuantity: stock.boxQuantity,
      quantityOutOfBox: stock.quantityOutOfBox,
      ammunition: stock.ammunition,
      boxPackaging: stock.boxPackaging,
    });
    return preload ? this.ammunitionStockRepository.save(preload) : stock;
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

    const result = await this.ammunitionStockRepository.delete({
      id,
      userSubId: userSub,
    });
    if (!result.affected) {
      throw new NotFoundException('Suppression impossible id inconnu');
    }
    return { id, deleted: true };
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

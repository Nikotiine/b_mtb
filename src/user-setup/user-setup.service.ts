import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AmmunitionStock } from '../database/entity/ammuinition-stock.entity.js';
import { Repository } from 'typeorm';
import { UserSetup } from '../database/entity/user-setup.entity.js';
import { AmmunitionStockDto } from '../ammunition-stock/dto/ammunition-stock.dto.js';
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
        weapon: true,
        shootingHistories: true,
      },
    });
    return result;
  }

  async create(sub: string, setup: UserSetupCreateDto): Promise<UserSetupDto> {
    const entity = this.userSetupRepository.create({
      userSubId: sub,
      weapon: setup.weapon,
    });
    return await this.userSetupRepository.save(entity);
  }
}

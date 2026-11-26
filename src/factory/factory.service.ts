import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Factory } from '../database/entity/factory.entity.js';
import { Repository } from 'typeorm';
import { FactoryDto } from './dto/factory.dto.js';

@Injectable()
export class FactoryService {
  constructor(
    @InjectRepository(Factory)
    private readonly factoryRepository: Repository<Factory>,
  ) {}

  public async findAll(): Promise<FactoryDto[]> {
    return this.factoryRepository.find();
  }
}

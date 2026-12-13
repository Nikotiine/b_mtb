import { Injectable } from '@nestjs/common';
import { OpticDto } from './dto/opticDto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Caliber } from '../database/entity/caliber.entity.js';
import { Repository } from 'typeorm';
import { Optic } from '../database/entity/optic.entity.js';

@Injectable()
export class OpticService {
  constructor(
    @InjectRepository(Optic)
    private readonly opticRepository: Repository<Optic>,
  ) {}
  async findAll(): Promise<OpticDto[]> {
    return this.opticRepository.find({
      relations: {
        factory: true,
      },
    });
  }
}

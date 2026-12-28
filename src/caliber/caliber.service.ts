import { Injectable } from '@nestjs/common';
import { Caliber } from '../database/entity/caliber.entity.js';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { CaliberDto } from './dto/caliber.dto.js';

/**
 * Service de consultation des calibres disponibles.
 */
@Injectable()
export class CaliberService {
  constructor(
    @InjectRepository(Caliber)
    private readonly caliberRepository: Repository<Caliber>,
  ) {}

  /**
   * Récupère les calibres enregistrés et retourne leurs informations utiles.
   *
   * @returns La liste des calibres avec leur identifiant, leur nom et leur
   * référence.
   */
  public async findAll(): Promise<CaliberDto[]> {
    const calibers: Caliber[] = await this.caliberRepository.find();
    return calibers.map((caliber: Caliber) => {
      return {
        name: caliber.name,
        id: caliber.id,
        reference: caliber.reference,
      };
    });
  }
}

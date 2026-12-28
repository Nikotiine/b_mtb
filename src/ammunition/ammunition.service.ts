import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Ammunition } from '../database/entity/ammunition.entity.js';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, QueryFailedError, Repository } from 'typeorm';
import { CreateAmmunitionDto } from './dto/create-ammunition.dto.js';
import { CodeError } from '../enums/code-error.enum.js';
import { AmmunitionDto } from './dto/ammunition.dto.js';
import { buildWhereGeneric } from '../utils/where-builder.js';
import { AmmunitionFilter } from './filters/ammunition.filter.js';
import { ammunitionWhereFilterConfig } from './filters/ammunition-where-filter.config.js';
import { PaginatedResponseDto } from '../decorators/paginated-response.decorator.js';
import { UpdateAmmunitionDto } from './dto/update-ammunition.dto.js';
import { Factory } from '../database/entity/factory.entity.js';
import { Caliber } from '../database/entity/caliber.entity.js';
import { DeleteResultDto } from '../utils/delete-result.dto.js';

/**
 * Service de gestion des munitions.
 *
 * Fournit les opérations de création, modification, suppression et recherche
 * des munitions ainsi que la gestion de leurs erreurs métier.
 */
@Injectable()
export class AmmunitionService {
  constructor(
    @InjectRepository(Ammunition)
    private readonly ammunitionRepository: Repository<Ammunition>,
    @InjectRepository(Factory)
    private readonly factoryRepository: Repository<Factory>,
    @InjectRepository(Caliber)
    private readonly caliberRepository: Repository<Caliber>,
  ) {}

  /**
   * Crée une nouvelle munition.
   *
   * Vérifie l’existence du fabricant et du calibre avant l’enregistrement.
   *
   * @param ammunition Données nécessaires à la création de la munition.
   * @returns La munition créée.
   * @throws BadRequestException Si le fabricant ou le calibre est introuvable.
   * @throws ConflictException Si une munition identique existe déjà.
   */
  public async create(ammunition: CreateAmmunitionDto): Promise<AmmunitionDto> {
    const [factory, caliber] = await Promise.all([
      this.factoryRepository.findOneBy({ id: ammunition.factory.id }),
      this.caliberRepository.findOneBy({ id: ammunition.caliber.id }),
    ]);
    if (!factory || !caliber) {
      throw new BadRequestException('Fabricant ou calibre introuvable');
    }
    const entity: Ammunition = this.ammunitionRepository.create({
      name: ammunition.name,
      description: ammunition.description ?? undefined,
      caliber,
      factory,
      initialSpeed: ammunition.initialSpeed,
      weight: ammunition.weight,
      ballisticCoefficient: ammunition.ballisticCoefficient,
    });
    try {
      return await this.ammunitionRepository.save(entity);
    } catch (error) {
      this.rethrowConstraint(error);
    }
  }

  /**
   * Met à jour une munition existante.
   *
   * @param id Identifiant de la munition à modifier.
   * @param ammunition Champs à mettre à jour.
   * @returns La munition mise à jour avec ses relations fabricant et calibre.
   * @throws BadRequestException Si aucune modification n’est fournie.
   * @throws NotFoundException Si la munition est introuvable.
   * @throws ConflictException Si la modification viole une contrainte métier.
   */
  public async update(
    id: number,
    ammunition: UpdateAmmunitionDto,
  ): Promise<AmmunitionDto> {
    if (Object.keys(ammunition).length === 0) {
      throw new BadRequestException('Aucune modification fournie');
    }
    try {
      const result = await this.ammunitionRepository.update({ id }, ammunition);
      if (!result.affected) throw new NotFoundException('Munition introuvable');
    } catch (error) {
      this.rethrowConstraint(error);
    }
    const result = await this.ammunitionRepository.findOne({
      where: { id },
      relations: { factory: true, caliber: true },
    });
    if (!result) throw new NotFoundException('Munition introuvable');
    return result;
  }

  /**
   * Supprime une munition.
   *
   * @param id Identifiant de la munition à supprimer.
   * @returns Le résultat de la suppression.
   * @throws NotFoundException Si la munition est introuvable.
   * @throws ConflictException Si la munition est encore utilisée.
   */
  public async delete(id: number): Promise<DeleteResultDto> {
    try {
      const result = await this.ammunitionRepository.delete({ id });
      if (!result.affected) throw new NotFoundException('Munition introuvable');
      return { id, deleted: true };
    } catch (error) {
      this.rethrowConstraint(error);
    }
  }

  /**
   * Recherche les munitions correspondant aux filtres fournis.
   *
   * Les résultats sont associés à leur fabricant et à leur calibre, triés par
   * identifiant décroissant et paginés.
   *
   * @param filters Filtres de recherche, limite et décalage de pagination.
   * @returns Une réponse paginée contenant les munitions trouvées.
   */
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

  /**
   * Transforme les erreurs de contraintes PostgreSQL en exceptions métier.
   *
   * @param error Erreur remontée par TypeORM.
   * @throws ConflictException Si la contrainte porte sur une munition existante
   * ou utilisée par une autre entité.
   * Relance également l’erreur d’origine lorsqu’elle n’est pas reconnue.
   */
  private rethrowConstraint(error: unknown): never {
    if (error instanceof QueryFailedError) {
      const driverError = error.driverError as {
        code?: string;
        constraint?: string;
      };
      if (
        driverError.code === '23505' &&
        driverError.constraint === 'UQ_ammunition_identity'
      ) {
        throw new ConflictException(CodeError.AMMUNITION_IS_EXIST);
      }
      if (
        driverError.code === '23503' &&
        [
          'FK_95bd81e9668a6701e051a7be8e0',
          'FK_c5d6b87f7b4cb3b5498027c320e',
        ].includes(driverError.constraint ?? '')
      ) {
        throw new ConflictException(CodeError.AMMUNITION_IN_USE);
      }
    }
    throw error;
  }
}

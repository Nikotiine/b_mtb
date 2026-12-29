import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OpticDto } from './dto/opticDto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Optic } from '../database/entity/optic.entity.js';
import { Factory } from '../database/entity/factory.entity.js';
import { CreateOpticDto } from './dto/create-optic.dto.js';
import { UpdateOpticDto } from './dto/update-optic.dto.js';
import { CodeError } from '../enums/code-error.enum.js';
import { DeleteResultDto } from '../utils/delete-result.dto.js';

/**
 * Service de gestion des optiques.
 *
 * Fournit la consultation publique du catalogue ainsi que la création, la
 * modification et la suppression des optiques, et convertit les erreurs de
 * contraintes PostgreSQL en erreurs métier.
 */
@Injectable()
export class OpticService {
  constructor(
    @InjectRepository(Optic)
    private readonly opticRepository: Repository<Optic>,
    @InjectRepository(Factory)
    private readonly factoryRepository: Repository<Factory>,
  ) {}

  /**
   * Retourne toutes les optiques avec leur fabricant.
   *
   * @returns La liste des optiques disponibles.
   */
  async findAll(): Promise<OpticDto[]> {
    return this.opticRepository.find({
      relations: {
        factory: true,
      },
    });
  }

  /**
   * Crée une optique.
   *
   * Vérifie l’existence du fabricant et applique les valeurs par défaut des
   * caractéristiques non fournies.
   *
   * @param dto Données de l’optique à créer.
   * @returns L’optique créée.
   * @throws BadRequestException Si le fabricant est introuvable ou si le zoom
   * mini dépasse le zoom maxi.
   * @throws ConflictException Si une optique identique existe déjà.
   */
  public async create(dto: CreateOpticDto): Promise<OpticDto> {
    const entity = this.opticRepository.create({
      name: dto.name,
      factory: await this.findFactory(dto.factory.id),
      minZoom: dto.minZoom ?? 0,
      maxZoom: dto.maxZoom ?? 0,
      bodyDiameter: dto.bodyDiameter ?? 0,
      lensDiameter: dto.lensDiameter ?? 0,
      maxElevation: dto.maxElevation ?? 0,
      maxDrift: dto.maxDrift ?? 0,
      opticUnit: dto.opticUnit ?? 'MOA',
      focalPlan: dto.focalPlan ?? 'SFP',
      clickValue: dto.clickValue ?? '1/4',
    });
    this.assertZoomRange(entity);
    try {
      return await this.opticRepository.save(entity);
    } catch (error) {
      this.rethrowConstraint(error);
    }
  }

  /**
   * Met à jour partiellement une optique.
   *
   * La cohérence du zoom est contrôlée sur la combinaison des valeurs fournies
   * et des valeurs déjà enregistrées.
   *
   * @param id Identifiant de l’optique à modifier.
   * @param dto Champs à mettre à jour.
   * @returns L’optique mise à jour avec son fabricant.
   * @throws BadRequestException Si aucune modification n’est fournie, si le
   * fabricant est introuvable ou si le zoom mini dépasse le zoom maxi.
   * @throws NotFoundException Si l’optique est introuvable.
   * @throws ConflictException Si la modification crée un doublon.
   */
  public async update(id: number, dto: UpdateOpticDto): Promise<OpticDto> {
    const { factory, ...values } = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    ) as UpdateOpticDto;
    if (!factory && Object.keys(values).length === 0) {
      throw new BadRequestException('Aucune modification fournie');
    }
    const optic = await this.opticRepository.findOne({
      where: { id },
      relations: { factory: true },
    });
    if (!optic) throw new NotFoundException('Optique introuvable');
    Object.assign(optic, values);
    if (factory) optic.factory = await this.findFactory(factory.id);
    this.assertZoomRange(optic);
    try {
      return await this.opticRepository.save(optic);
    } catch (error) {
      this.rethrowConstraint(error);
    }
  }

  /**
   * Supprime physiquement une optique non utilisée.
   *
   * @param id Identifiant de l’optique à supprimer.
   * @returns Le résultat de la suppression.
   * @throws NotFoundException Si l’optique est introuvable.
   * @throws ConflictException Si l’optique est utilisée par une configuration.
   */
  public async delete(id: number): Promise<DeleteResultDto> {
    try {
      const result = await this.opticRepository.delete({ id });
      if (!result.affected) throw new NotFoundException('Optique introuvable');
      return { id, deleted: true };
    } catch (error) {
      this.rethrowConstraint(error);
    }
  }

  /**
   * Charge le fabricant référencé.
   *
   * @param id Identifiant du fabricant.
   * @returns Le fabricant trouvé.
   * @throws BadRequestException Si le fabricant est introuvable.
   */
  private async findFactory(id: number): Promise<Factory> {
    const factory = await this.factoryRepository.findOneBy({ id });
    if (!factory) throw new BadRequestException('Fabricant introuvable');
    return factory;
  }

  /**
   * Vérifie que le zoom mini ne dépasse pas le zoom maxi.
   *
   * @param optic Optique à contrôler.
   * @throws BadRequestException Si le zoom mini dépasse le zoom maxi.
   */
  private assertZoomRange(optic: Pick<Optic, 'minZoom' | 'maxZoom'>): void {
    if (optic.minZoom > optic.maxZoom) {
      throw new BadRequestException(
        'Le zoom mini doit etre inferieur ou egal au zoom maxi',
      );
    }
  }

  /**
   * Transforme les erreurs de contraintes PostgreSQL en exceptions métier.
   *
   * @param error Erreur remontée par TypeORM.
   * @throws ConflictException Si l’optique existe déjà ou est utilisée par une
   * configuration.
   * @throws BadRequestException Si le zoom enregistré est incohérent
   * (modification concurrente).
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
        driverError.constraint === 'UQ_optic_identity'
      ) {
        throw new ConflictException(CodeError.OPTIC_IS_EXIST);
      }
      if (
        driverError.code === '23503' &&
        driverError.constraint === 'FK_293f7ae1527addea1113faa1144'
      ) {
        throw new ConflictException(CodeError.OPTIC_IN_USE);
      }
      if (
        driverError.code === '23514' &&
        driverError.constraint === 'CHK_optic_zoom_range'
      ) {
        throw new BadRequestException(
          'Le zoom mini doit etre inferieur ou egal au zoom maxi',
        );
      }
    }
    throw error;
  }
}

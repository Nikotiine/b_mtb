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

/**
 * Service de gestion du stock de munitions propre à chaque utilisateur.
 *
 * Permet de créer, modifier, consulter et supprimer des stocks ainsi que de
 * consulter les séances associées et les munitions filtrées par calibre.
 */
@Injectable()
export class AmmunitionStockService {
  constructor(
    @InjectRepository(AmmunitionStock)
    private readonly ammunitionStockRepository: Repository<AmmunitionStock>,
  ) {}

  /**
   * Ajoute une munition au stock de l’utilisateur.
   *
   * @param stock Données du stock à créer.
   * @param userSub Identifiant de l’utilisateur propriétaire du stock.
   * @returns Le stock créé.
   * @throws UnauthorizedException Si l’utilisateur n’est pas identifié.
   * @throws BadRequestException Si les quantités ou la munition sont invalides.
   * @throws ConflictException Si cette munition est déjà présente dans le stock
   * ou si une relation référencée est introuvable.
   */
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

  /**
   * Met à jour un stock appartenant à l’utilisateur.
   *
   * Vérifie la version fournie pour éviter d’écraser une modification
   * concurrente et empêche de remplacer la munition si le stock est lié à une
   * séance de tir.
   *
   * @param id Identifiant du stock à modifier.
   * @param stock Données mises à jour, incluant son identifiant et sa version.
   * @param userSub Identifiant de l’utilisateur propriétaire du stock.
   * @returns Le stock mis à jour.
   * @throws UnauthorizedException Si l’utilisateur n’est pas identifié.
   * @throws BadRequestException Si les données du stock sont invalides.
   * @throws NotFoundException Si le stock n’existe pas pour cet utilisateur.
   * @throws ConflictException Si la version est obsolète, si le stock est lié à
   * une séance et que sa munition change, ou si une contrainte est violée.
   */
  public async update(
    id: number,
    stock: AmmunitionStockDto,
    userSub: string,
  ): Promise<AmmunitionStockDto> {
    if (!userSub) throw new UnauthorizedException();
    if (
      Number(id) !== stock.id ||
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

  /**
   * Retourne les stocks appartenant à l’utilisateur avec leurs munitions,
   * fabricants et calibres.
   *
   * @param userSub Identifiant de l’utilisateur propriétaire des stocks.
   * @returns La liste des stocks de l’utilisateur.
   */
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

  /**
   * Supprime un stock appartenant à l’utilisateur.
   *
   * @param id Identifiant du stock à supprimer.
   * @param userSub Identifiant de l’utilisateur propriétaire du stock.
   * @returns Le résultat de la suppression.
   * @throws UnauthorizedException Si l’utilisateur n’est pas identifié.
   * @throws NotFoundException Si le stock est introuvable pour cet utilisateur.
   * @throws ConflictException Si le stock ne peut pas être supprimé en raison
   * d’une relation ou d’une contrainte en base de données.
   */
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

  /**
   * Recherche les séances liées à un stock de l’utilisateur.
   *
   * Les séances sont triées de la plus récente à la plus ancienne et renvoyées
   * avec les informations de configuration de tir disponibles.
   *
   * @param userSub Identifiant de l’utilisateur propriétaire du stock.
   * @param filters Identifiant du stock et paramètres de pagination.
   * @returns Les séances correspondantes dans une réponse paginée.
   * @throws UnauthorizedException Si l’utilisateur n’est pas identifié.
   * @throws NotFoundException Si le stock n’existe pas pour cet utilisateur.
   */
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
      userSetupId: practice.userSetup?.id ?? null,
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

  /**
   * Vérifie que la munition et les quantités du stock sont valides.
   *
   * @param stock Données du stock à vérifier.
   * @throws BadRequestException Si l’identifiant de munition n’est pas un
   * entier positif, ou si une quantité n’est pas un entier positif ou nul dans
   * la plage autorisée.
   */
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

  /**
   * Convertit les erreurs de contraintes de base de données en conflits métier.
   *
   * @param error Erreur remontée lors d’une opération sur le stock.
   * @throws ConflictException Si une munition est déjà dans le stock ou si une
   * relation est inconnue ou empêche l’opération.
   * Relance l’erreur d’origine si elle ne correspond pas à une contrainte
   * reconnue.
   */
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

  /**
   * Retourne les munitions du stock de l’utilisateur pour un calibre donné.
   *
   * @param userSub Identifiant de l’utilisateur propriétaire du stock.
   * @param caliberId Identifiant du calibre recherché.
   * @returns Les munitions trouvées, avec leur calibre et leur fabricant.
   */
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

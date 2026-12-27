import { BadRequestException } from '@nestjs/common';
import type { AmmunitionStock } from '../database/entity/ammuinition-stock.entity.js';

const MAX = 2147483647;

/**
 * Déduit des tirs et des boîtes du stock.
 *
 * Ouvre automatiquement le nombre de boîtes nécessaire lorsque les munitions
 * déjà sorties des boîtes ne suffisent pas aux tirs demandés.
 *
 * @param stock Stock à mettre à jour.
 * @param shots Nombre de munitions consommées pour les tirs.
 * @param boxes Nombre de boîtes à ouvrir explicitement, zéro par défaut.
 * @throws BadRequestException Si les quantités sont invalides, le stock est
 * insuffisant ou la quantité restante dépasse la plage autorisée.
 */
export function consumeStock(
  stock: AmmunitionStock,
  shots: number,
  boxes = 0,
): void {
  const { boxPackaging, boxQuantity, quantityOutOfBox } = stock;
  if (
    !Number.isInteger(boxPackaging) ||
    boxPackaging < 1 ||
    !Number.isInteger(boxQuantity) ||
    boxQuantity < 0 ||
    !Number.isInteger(quantityOutOfBox) ||
    quantityOutOfBox < 0 ||
    !Number.isInteger(shots) ||
    shots < 0 ||
    !Number.isInteger(boxes) ||
    boxes < 0 ||
    boxes > boxQuantity
  )
    throw new BadRequestException('Quantites de stock invalides');
  const remainingAfterOpening = quantityOutOfBox + boxes * boxPackaging - shots;
  const open = Math.ceil(Math.max(0, -remainingAfterOpening) / boxPackaging);
  if (boxes + open > boxQuantity)
    throw new BadRequestException('Stock insuffisant');
  const remaining = remainingAfterOpening + open * boxPackaging;
  if (remaining > MAX) throw new BadRequestException('Quantite hors plage');
  stock.boxQuantity -= boxes + open;
  stock.quantityOutOfBox = remaining;
}

/**
 * Restaure des munitions dans la quantité sortie des boîtes du stock.
 *
 * @param stock Stock à mettre à jour.
 * @param shots Nombre de munitions à restaurer.
 * @throws BadRequestException Si le nombre de munitions est invalide ou si la
 * quantité restante dépasse la plage autorisée.
 */
export function restoreStock(stock: AmmunitionStock, shots: number): void {
  if (
    !Number.isInteger(shots) ||
    shots < 0 ||
    !Number.isInteger(stock.quantityOutOfBox) ||
    stock.quantityOutOfBox < 0 ||
    stock.quantityOutOfBox + shots > MAX
  )
    throw new BadRequestException('Quantite hors plage');
  stock.quantityOutOfBox += shots;
}

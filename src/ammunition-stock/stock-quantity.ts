import { BadRequestException } from '@nestjs/common';
import type { AmmunitionStock } from '../database/entity/ammuinition-stock.entity.js';

const MAX = 2147483647;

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

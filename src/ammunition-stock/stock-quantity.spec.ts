import { BadRequestException } from '@nestjs/common';
import type { AmmunitionStock } from '../database/entity/ammuinition-stock.entity.js';
import { consumeStock, restoreStock } from './stock-quantity.js';

function stock(boxQuantity: number, quantityOutOfBox = 0): AmmunitionStock {
  return { boxQuantity, boxPackaging: 50, quantityOutOfBox } as AmmunitionStock;
}

describe('stock quantities', () => {
  it('opens a box for loose rounds and restores them as loose rounds', () => {
    const value = stock(2);
    consumeStock(value, 10);
    expect(value).toMatchObject({ boxQuantity: 1, quantityOutOfBox: 40 });
    restoreStock(value, 10);
    expect(value).toMatchObject({ boxQuantity: 1, quantityOutOfBox: 50 });
  });

  it('deducts declared complete boxes and uses existing loose rounds first', () => {
    const value = stock(3, 20);
    consumeStock(value, 65, 1);
    expect(value).toMatchObject({ boxQuantity: 2, quantityOutOfBox: 5 });
  });

  it('moves the remainder of an opened box into loose stock', () => {
    const value = stock(6, 10);
    consumeStock(value, 30, 1);
    expect(value).toMatchObject({ boxQuantity: 5, quantityOutOfBox: 30 });
  });

  it('rejects insufficient stock and impossible box declarations without changing stock', () => {
    const value = stock(1, 10);
    expect(() => consumeStock(value, 61)).toThrow(BadRequestException);
    expect(() => consumeStock(value, 10, 2)).toThrow(BadRequestException);
    expect(value).toMatchObject({ boxQuantity: 1, quantityOutOfBox: 10 });
  });

  it('rejects invalid packaging and restoration overflow', () => {
    const value = { ...stock(1), boxPackaging: 0 };
    expect(() => consumeStock(value, 1)).toThrow(BadRequestException);
    expect(() => restoreStock(stock(0, 2147483647), 1)).toThrow(
      BadRequestException,
    );
  });
});

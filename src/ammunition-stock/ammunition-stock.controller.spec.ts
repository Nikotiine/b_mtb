import type { UserDto } from '../auth/dto/user.dto.js';
import { AmmunitionStockController } from './ammunition-stock.controller.js';
import type { AmmunitionStockService } from './ammunition-stock.service.js';

describe('AmmunitionStockController.delete', () => {
  it('passes the authenticated subject to the service', async () => {
    const deleteStock = vi.fn().mockResolvedValue({ id: 42, deleted: true });
    const controller = new AmmunitionStockController({
      delete: deleteStock,
    } as unknown as AmmunitionStockService);

    await controller.delete(42, { sub: 'owner' } as UserDto);

    expect(deleteStock).toHaveBeenCalledWith(42, 'owner');
  });
});

import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import type { AmmunitionStock } from '../database/entity/ammuinition-stock.entity.js';
import { AmmunitionStockService } from './ammunition-stock.service.js';

describe('AmmunitionStockService.findPractices', () => {
  it('returns the setup of each session so it can be opened', async () => {
    const findAndCount = vi
      .fn()
      .mockResolvedValue([[{ id: 1, userSetup: { id: 4 } }, { id: 2 }], 2]);
    const service = new AmmunitionStockService({
      findOne: vi.fn().mockResolvedValue({ id: 7 }),
      manager: { getRepository: () => ({ findAndCount }) },
    } as unknown as Repository<AmmunitionStock>);

    const result = await service.findPractices('owner', { practiceId: 7 });

    expect(result.data.map((row) => row.userSetupId)).toEqual([4, null]);
  });
});

describe('AmmunitionStockService.delete', () => {
  const deleteRow = vi.fn();
  const service = new AmmunitionStockService({
    delete: deleteRow,
  } as unknown as Repository<AmmunitionStock>);

  beforeEach(() => {
    deleteRow.mockReset();
  });

  it('only deletes a stock row belonging to the authenticated user', async () => {
    deleteRow.mockResolvedValue({ affected: 1 });

    await expect(service.delete(42, 'owner')).resolves.toEqual({
      id: 42,
      deleted: true,
    });
    expect(deleteRow).toHaveBeenCalledWith({ id: 42, userSubId: 'owner' });
  });

  it.each([0, null, undefined])(
    'does not disclose a missing or another user stock row (%s)',
    async (affected) => {
      deleteRow.mockResolvedValue({ affected });
      await expect(service.delete(42, 'other')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(deleteRow).toHaveBeenCalledWith({ id: 42, userSubId: 'other' });
    },
  );

  it('rejects a token without a subject before accessing the repository', async () => {
    await expect(service.delete(42, '')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(deleteRow).not.toHaveBeenCalled();
  });
});

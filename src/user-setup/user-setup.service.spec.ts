import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Repository } from 'typeorm';
import { UserSetup } from '../database/entity/user-setup.entity.js';
import { UserSetupService } from './user-setup.service.js';

describe('UserSetupService shot counters', () => {
  const find = vi.fn();
  const findOne = vi.fn();
  const update = vi.fn();
  const getRawMany = vi.fn();
  const builder = {
    select: vi.fn().mockReturnThis(),
    addSelect: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    groupBy: vi.fn().mockReturnThis(),
    getRawMany,
  };
  const setups = { find, findOne, update };
  const sessions = { createQueryBuilder: vi.fn().mockReturnValue(builder) };
  const manager = {
    getRepository: (entity: unknown) =>
      entity === UserSetup ? setups : sessions,
    transaction: (...args: unknown[]) => {
      const callback = args[args.length - 1] as (value: unknown) => unknown;
      return callback(manager);
    },
  };
  const service = new UserSetupService({
    ...setups,
    manager,
  } as unknown as Repository<UserSetup>);

  beforeEach(() => {
    vi.clearAllMocks();
    find.mockResolvedValue([]);
    findOne.mockResolvedValue({
      id: 1,
      userSubId: 'owner',
      shotsAdjustment: 0,
    });
    getRawMany.mockResolvedValue([]);
    update.mockResolvedValue({ affected: 1 });
  });

  it('counts sessions independently for setups sharing a weapon', async () => {
    const weapon = { id: 7 };
    find.mockResolvedValue([
      { id: 1, userSubId: 'owner', weapon, shotsAdjustment: 50 },
      { id: 2, userSubId: 'owner', weapon, shotsAdjustment: 0 },
    ]);
    getRawMany.mockResolvedValue([
      { id: 1, count: '100' },
      { id: 2, count: '20' },
    ]);
    const result = await service.findAll('owner');
    expect(
      result.map(({ id, recordedShots, totalShots }) => ({
        id,
        recordedShots,
        totalShots,
      })),
    ).toEqual([
      { id: 1, recordedShots: 100, totalShots: 150 },
      { id: 2, recordedShots: 20, totalShots: 20 },
    ]);
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userSubId: 'owner' } }),
    );
    expect(builder.andWhere).toHaveBeenCalledWith(
      '"practice"."userSubId" = :userSub',
      { userSub: 'owner' },
    );
  });

  it('stores the difference between the requested total and recorded sessions', async () => {
    getRawMany.mockResolvedValue([{ id: 1, count: '100' }]);
    await expect(service.updateShotCount(1, 'owner', 150)).resolves.toEqual({
      recordedShots: 100,
      totalShots: 150,
    });
    expect(findOne).toHaveBeenCalledWith({
      where: { id: 1, userSubId: 'owner' },
      lock: { mode: 'pessimistic_write' },
    });
    expect(update).toHaveBeenCalledWith(
      { id: 1, userSubId: 'owner' },
      { shotsAdjustment: 50 },
    );
  });

  it('rejects equality, lower values, zero and fractional input', async () => {
    getRawMany.mockResolvedValue([{ id: 1, count: '100' }]);
    for (const value of [100, 99, 0, 100.5]) {
      await expect(
        service.updateShotCount(1, 'owner', value),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(update).not.toHaveBeenCalled();
  });

  it('allows one above zero and rejects a missing subject or a foreign setup', async () => {
    await expect(service.updateShotCount(1, 'owner', 1)).resolves.toEqual({
      recordedShots: 0,
      totalShots: 1,
    });
    update.mockClear();
    await expect(service.updateShotCount(1, '', 1)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    findOne.mockResolvedValue(null);
    await expect(service.updateShotCount(1, 'other', 1)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(update).not.toHaveBeenCalled();
  });
});

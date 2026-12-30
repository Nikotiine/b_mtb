import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Repository } from 'typeorm';
import { UserSetup } from '../database/entity/user-setup.entity.js';
import { UserSetupService } from './user-setup.service.js';
import { UserSetupCreateDto } from './dto/user-setup-create.dto.js';
import { UpdateZeroingDistanceDto } from './dto/update-zeroing-distance.dto.js';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

describe('UserSetupService shot counters', () => {
  const find = vi.fn();
  const findOne = vi.fn();
  const update = vi.fn();
  const create = vi.fn((value) => value);
  const save = vi.fn((value) => Promise.resolve(value));
  const getRawMany = vi.fn();
  const builder = {
    select: vi.fn().mockReturnThis(),
    addSelect: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    groupBy: vi.fn().mockReturnThis(),
    getRawMany,
  };
  const setups = { find, findOne, update, create, save };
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

  it('updates the distance only for the owner', async () => {
    await expect(
      service.updateZeroingDistance(1, 'owner', 100),
    ).resolves.toEqual({
      zeroingDistance: 100,
    });

    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        userSubId: 'owner',
        deletedAt: expect.anything(),
      }),
      { zeroingDistance: 100 },
    );
    update.mockResolvedValueOnce({ affected: 0 });
    await expect(
      service.updateZeroingDistance(1, 'other', 100),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('uses 50 by default and preserves a supplied setup distance', async () => {
    const setup = { weapon: { id: 1 } };
    await expect(
      service.create('owner', setup as UserSetupCreateDto),
    ).resolves.toMatchObject({
      zeroingDistance: 50,
    });
    await expect(
      service.create('owner', {
        ...setup,
        zeroingDistance: 100,
      } as UserSetupCreateDto),
    ).resolves.toMatchObject({
      zeroingDistance: 100,
    });
  });

  it('returns each saved session distance independently of the current setup', async () => {
    findOne.mockResolvedValue({
      id: 1,
      userSubId: 'owner',
      shotsAdjustment: 0,
      zeroingDistance: 100,
      shootingHistories: [
        {
          id: 2,
          userSubId: 'owner',
          shootingAt: new Date('2026-01-01'),
          ammunition: { name: 'A', factory: { name: 'F' }, weight: 168 },
          numberOfShots: 10,
          zeroingDistance: 50,
        },
      ],
    });
    getRawMany.mockResolvedValue([{ id: 2, count: '3' }]);
    const result = await service.findById(1, 'owner');
    expect(result.shootingHPractice?.[0]).toMatchObject({
      ammunitionFactory: 'F',
      ammunitionName: 'A',
      ammunitionWeight: 168,
    });
    expect(result.zeroingDistance).toBe(100);
    expect(result.shootingHPractice?.[0]?.zeroingDistance).toBe(50);
    expect(result.shootingHPractice?.[0]?.shotCount).toBe(3);
    expect(builder.where).toHaveBeenCalledWith(
      'shot.shootingPracticeId IN (:...ids)',
      { ids: [2] },
    );
  });

  describe('setup zeroing distance validation', () => {
    it.each([0, -1, 1.5, 2147483648])(
      'rejects invalid distance %s',
      (zeroingDistance) => {
        for (const dto of [UserSetupCreateDto, UpdateZeroingDistanceDto]) {
          expect(
            validateSync(plainToInstance(dto, { zeroingDistance })),
          ).not.toEqual([]);
        }
      },
    );

    it('accepts a positive setup distance and the default when omitted', () => {
      expect(validateSync(plainToInstance(UserSetupCreateDto, {}))).toEqual([]);
      expect(
        validateSync(
          plainToInstance(UserSetupCreateDto, { zeroingDistance: 100 }),
        ),
      ).toEqual([]);
      expect(
        validateSync(plainToInstance(UpdateZeroingDistanceDto, {})),
      ).not.toEqual([]);
    });
  });

  it('rejects invalid distances and unauthenticated updates', async () => {
    for (const value of [0, -1, 1.5, 2147483648]) {
      await expect(
        service.updateZeroingDistance(1, 'owner', value),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
    await expect(
      service.updateZeroingDistance(1, '', 50),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(update).not.toHaveBeenCalled();
  });
});

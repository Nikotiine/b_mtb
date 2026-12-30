import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Repository } from 'typeorm';
import { ShootingShot } from '../database/entity/shooting-shot.entity.js';
import { ShootingPractice } from '../database/entity/shooting-practice.entity.js';
import { UserSetup } from '../database/entity/user-setup.entity.js';
import type { ShootingPracticeCreateDto } from './dto/shootingPracticeCreate.dto.js';

describe('ShootingPracticeService.create', () => {
  const lockSetup = vi.fn();
  const create = vi.fn((value) => value);
  const save = vi.fn().mockResolvedValue({ id: 1 });
  const findOneOrFail = vi.fn().mockResolvedValue({
    id: 1,
    userSetup: {
      optic: { name: 'O', factory: { name: 'F' } },
      weapon: { name: 'W', factory: { name: 'F' } },
    },
  });
  const manager = {
    getRepository: (entity: unknown) =>
      entity === UserSetup
        ? { findOne: lockSetup }
        : { create, save, findOneOrFail },
  };
  const service = new ShootingPracticeService({
    manager: {
      transaction: (callback: (value: unknown) => unknown) => callback(manager),
    },
  } as unknown as Repository<ShootingPractice>);
  const practice = { userSetupId: 5, numberOfShots: 10, zeroingDistance: 50 };

  beforeEach(() => {
    vi.clearAllMocks();
    lockSetup.mockResolvedValue({ id: 5, zeroingDistance: 100 });
  });

  it('locks the owner setup before saving a session', async () => {
    await service.create(practice as ShootingPracticeCreateDto, 'owner');
    expect(lockSetup).toHaveBeenCalledWith({
      where: { id: 5, userSubId: 'owner' },
      lock: { mode: 'pessimistic_write' },
    });
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        userSubId: 'owner',
        userSetup: { id: 5 },
        numberOfShots: 10,
        zeroingDistance: 50,
      }),
    );
    expect(lockSetup.mock.invocationCallOrder[0]).toBeLessThan(
      save.mock.invocationCallOrder[0],
    );
  });

  it('rejects foreign setups and invalid shot counts without saving', async () => {
    lockSetup.mockResolvedValue(null);
    await expect(
      service.create(practice as ShootingPracticeCreateDto, 'other'),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.create(
        { ...practice, numberOfShots: -1 } as ShootingPracticeCreateDto,
        'owner',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(save).not.toHaveBeenCalled();
  });
});
import { ShootingPracticeService } from './shooting-practice.service.js';
import type { ShootingPracticeTableDto } from './dto/ShootingPracticeTable.dto.js';

const practice = {
  id: 42,
  range: 'Stand',
  numberOfShots: 10,
  distance: 100,
  zeroingDistance: 50,
  version: 1,
  ammunition: 'Fabrique-Exemple',
  pressure: 1013.25,
  temperature: 20.25,
  humidity: 60,
  windSpeed: 3.75,
  windDirection: 'Nord',
  notes: '',
  shootingAt: new Date('2026-01-01T10:00:00Z'),
  elevationCorrection: 2,
  driftCorrection: 3,
  standardDeviation: 7,
  spread: 5,
  minAmmoSpeed: 500,
  maxAmmoSpeed: 600,
  averageSpeed: 550.5,
} satisfies ShootingPracticeTableDto;

describe('ShootingPracticeService.findShots', () => {
  const findOne = vi.fn();
  const find = vi.fn();
  const service = new ShootingPracticeService({
    findOne,
    manager: { getRepository: () => ({ find }) },
  } as unknown as Repository<ShootingPractice>);

  beforeEach(() => {
    vi.clearAllMocks();
    findOne.mockResolvedValue({ id: 42 });
    find.mockResolvedValue([
      {
        number: 1,
        speed: 310,
        deviation: 0,
        time: '',
        cleanBore: '',
        coldBore: '',
        note: '',
        id: 7,
      },
    ]);
  });

  it('returns only the owner shots ordered by number', async () => {
    await expect(service.findShots(42, 'owner')).resolves.toEqual([
      {
        number: 1,
        speed: 310,
        deviation: 0,
        time: '',
        cleanBore: '',
        coldBore: '',
        note: '',
      },
    ]);
    expect(findOne).toHaveBeenCalledWith({
      where: { id: 42, userSubId: 'owner' },
    });
    expect(find).toHaveBeenCalledWith({
      where: { shootingPracticeId: 42 },
      order: { number: 'ASC' },
    });
  });

  it('rejects unauthenticated and foreign sessions before reading shots', async () => {
    await expect(service.findShots(42, '')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    findOne.mockResolvedValue(null);
    await expect(service.findShots(42, 'other')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(find).not.toHaveBeenCalled();
  });
});

describe('ShootingPracticeService.replaceShots', () => {
  const update = vi.fn();
  const findOne = vi.fn();
  const remove = vi.fn();
  const insert = vi.fn();
  const manager = {
    getRepository: (entity: unknown) => {
      if (entity === UserSetup)
        return { findOne: vi.fn().mockResolvedValue({ id: 5 }) };
      if (entity === ShootingShot) return { delete: remove, insert };
      return { findOne, update };
    },
  };
  const service = new ShootingPracticeService({
    manager: {
      transaction: (callback: (manager: unknown) => unknown) =>
        callback(manager),
    },
  } as unknown as Repository<ShootingPractice>);
  const dto = {
    version: 1,
    averageSpeed: 330.5,
    standardDeviation: 3.4,
    spread: 17.5,
    minAmmoSpeed: 323.5,
    maxAmmoSpeed: 341,
    shots: [
      {
        number: 1,
        speed: 341,
        deviation: 10.5,
        time: '15:41:03',
        cleanBore: '',
        coldBore: '',
        note: '',
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    findOne.mockResolvedValue({ ...practice, userSetup: { id: 5 } });
  });

  it('replaces the shots and the speed statistics only', async () => {
    await service.replaceShots(42, dto, 'owner');
    expect(remove).toHaveBeenCalledWith({ shootingPracticeId: 42 });
    expect(insert).toHaveBeenCalledWith([
      { shootingPracticeId: 42, ...dto.shots[0] },
    ]);
    expect(update).toHaveBeenCalledWith(
      { id: 42, userSubId: 'owner' },
      {
        averageSpeed: 330.5,
        standardDeviation: 3.4,
        spread: 17.5,
        minAmmoSpeed: 323.5,
        maxAmmoSpeed: 341,
      },
    );
  });

  it('keeps the existing shots when the version is stale', async () => {
    await expect(
      service.replaceShots(42, { ...dto, version: 2 }, 'owner'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(remove).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });
});

describe('ShootingPracticeService.update', () => {
  const update = vi.fn();
  const findOne = vi.fn();
  const lockSetup = vi.fn();
  const practiceRepository = { update, findOne };
  const manager = {
    getRepository: (entity: unknown) =>
      entity === UserSetup ? { findOne: lockSetup } : practiceRepository,
  };
  const service = new ShootingPracticeService({
    ...practiceRepository,
    manager: {
      transaction: (callback: (manager: unknown) => unknown) =>
        callback(manager),
    },
  } as unknown as Repository<ShootingPractice>);

  beforeEach(() => {
    update.mockReset();
    findOne.mockReset();
    findOne.mockResolvedValueOnce({ userSetup: { id: 5 } });
    lockSetup.mockReset().mockResolvedValue({ id: 5 });
  });

  it('updates only the owner, preserves independent values and reloads relations', async () => {
    update.mockResolvedValue({ affected: 1 });
    findOne.mockResolvedValue({
      ...practice,
      ammunition: { name: 'Exemple', factory: { name: 'Fabrique' } },
    });

    await expect(service.update(42, practice, 'owner')).resolves.toEqual(
      practice,
    );
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 42,
        userSubId: 'owner',
        deletedAt: expect.anything(),
      }),
      expect.objectContaining({
        standardDeviation: 7,
        elevationCorrection: 2,
        temperature: 20.25,
        windSpeed: 3.75,
        pressure: 1013.25,
        notes: '',
      }),
    );
    expect(findOne).toHaveBeenLastCalledWith({
      where: { id: 42, userSubId: 'owner' },
      relations: { ammunition: { factory: true } },
    });
  });

  it('does not change the stored zeroing distance during a session update', async () => {
    update.mockResolvedValue({ affected: 1 });
    findOne.mockResolvedValue({
      ...practice,
      ammunition: { name: 'Exemple', factory: { name: 'Fabrique' } },
    });
    const result = await service.update(
      42,
      { ...practice, zeroingDistance: 200 },
      'owner',
    );
    expect(update.mock.calls[0][1]).not.toHaveProperty('zeroingDistance');
    expect(result.zeroingDistance).toBe(50);
  });

  it('rejects a missing subject and inconsistent identifiers before writing', async () => {
    await expect(service.update(42, practice, '')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(service.update(43, practice, 'owner')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      service.update(
        42,
        { ...practice, id: undefined } as unknown as ShootingPracticeTableDto,
        'owner',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(update).not.toHaveBeenCalled();
  });

  it('returns the same 404 for missing and foreign sessions without loading ammunition', async () => {
    update.mockResolvedValue({ affected: 0 });
    await expect(service.update(42, practice, 'other')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(update).not.toHaveBeenCalled();
    expect(findOne).toHaveBeenCalledTimes(2);
    expect(findOne).toHaveBeenNthCalledWith(1, {
      where: { id: 42, userSubId: 'other' },
      relations: { userSetup: true },
    });
  });

  it('does not report success when the updated row cannot be reloaded', async () => {
    update.mockResolvedValue({ affected: 1 });
    findOne.mockResolvedValue(null);
    await expect(service.update(42, practice, 'owner')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe('ShootingPracticeService.delete', () => {
  const deleteRow = vi.fn();
  const findPractice = vi.fn();
  const lockSetup = vi.fn();
  const practiceRepository = { delete: deleteRow, findOne: findPractice };
  const manager = {
    getRepository: (entity: unknown) =>
      entity === UserSetup ? { findOne: lockSetup } : practiceRepository,
  };
  const service = new ShootingPracticeService({
    ...practiceRepository,
    manager: {
      transaction: (callback: (manager: unknown) => unknown) =>
        callback(manager),
    },
  } as unknown as Repository<ShootingPractice>);

  beforeEach(() => {
    deleteRow.mockReset();
    findPractice.mockReset().mockResolvedValue({ userSetup: { id: 5 } });
    lockSetup.mockReset().mockResolvedValue({ id: 5 });
  });

  it('deletes only the matching user session', async () => {
    deleteRow.mockResolvedValue({ affected: 1 });

    await expect(service.delete(42, 'owner')).resolves.toEqual({
      id: 42,
      deleted: true,
    });
    expect(deleteRow).toHaveBeenCalledWith({ id: 42, userSubId: 'owner' });
    expect(lockSetup).toHaveBeenCalledWith({
      where: { id: 5, userSubId: 'owner' },
      lock: { mode: 'pessimistic_write' },
    });
  });

  it('does not disclose a missing or another user session', async () => {
    deleteRow.mockResolvedValue({ affected: 0 });

    await expect(service.delete(42, 'other')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(deleteRow).toHaveBeenCalledWith({ id: 42, userSubId: 'other' });
  });

  it('rejects a token without a subject before accessing the repository', async () => {
    await expect(service.delete(42, '')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(deleteRow).not.toHaveBeenCalled();
  });

  it('refuses deletion when the setup belongs to someone else', async () => {
    lockSetup.mockResolvedValue(null);
    await expect(service.delete(42, 'other')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(deleteRow).not.toHaveBeenCalled();
  });
});

import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError, type Repository } from 'typeorm';
import { Weapon } from '../database/entity/weapon.entity.js';
import { Factory } from '../database/entity/factory.entity.js';
import { Caliber } from '../database/entity/caliber.entity.js';
import { WeaponService } from './weapon.service.js';

describe('WeaponService', () => {
  const weapons = {
    find: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn((value) => value),
    save: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const factories = { findOneBy: vi.fn() };
  const calibers = { findOneBy: vi.fn() };
  const service = new WeaponService(
    weapons as unknown as Repository<Weapon>,
    factories as unknown as Repository<Factory>,
    calibers as unknown as Repository<Caliber>,
  );
  const dto = {
    name: 'Model',
    barrelLength: 20.25,
    strips: '1/10',
    factory: { id: 1 },
    caliber: { id: 2 },
  };
  const failedQuery = (code: string, constraint: string) =>
    new QueryFailedError(
      'query',
      [],
      Object.assign(new Error(), { code, constraint }),
    );

  beforeEach(() => {
    vi.resetAllMocks();
    weapons.create.mockImplementation((value) => value);
    factories.findOneBy.mockResolvedValue({ id: 1, name: 'Factory' });
    calibers.findOneBy.mockResolvedValue({ id: 2, name: 'Caliber' });
  });

  it('creates with existing references', async () => {
    weapons.save.mockImplementation(async (weapon) => ({ id: 1, ...weapon }));
    expect(await service.create(dto)).toMatchObject({ ...dto, id: 1 });
  });

  it('rejects an unknown reference', async () => {
    calibers.findOneBy.mockResolvedValue(null);
    await expect(service.create(dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(weapons.save).not.toHaveBeenCalled();
  });

  it('maps database uniqueness conflicts on create and update', async () => {
    weapons.save.mockRejectedValue(failedQuery('23505', 'UQ_weapon_identity'));
    await expect(service.create(dto)).rejects.toMatchObject({
      response: expect.objectContaining({ message: 'error.weapon.exist' }),
    });
    weapons.update.mockRejectedValue(
      failedQuery('23505', 'UQ_weapon_identity'),
    );
    await expect(
      service.update(1, { barrelLength: 20 }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('updates only supplied fields and returns fresh relations', async () => {
    weapons.update.mockResolvedValue({ affected: 1 });
    weapons.findOne.mockResolvedValue({ id: 1, ...dto, strips: 'none' });
    expect(await service.update(1, { strips: 'none' })).toMatchObject({
      strips: 'none',
    });
    expect(weapons.update).toHaveBeenCalledWith({ id: 1 }, { strips: 'none' });
  });

  it('rejects an empty update and missing records', async () => {
    await expect(service.update(1, {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    weapons.update.mockResolvedValue({ affected: 0 });
    await expect(service.update(1, { strips: 'none' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    weapons.delete.mockResolvedValue({ affected: 0 });
    await expect(service.delete(1)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('reports references even if the database detects a concurrent insertion', async () => {
    weapons.delete.mockRejectedValue(
      failedQuery('23503', 'FK_2ac594e2696dd2edbf89d661796'),
    );
    await expect(service.delete(1)).rejects.toMatchObject({
      response: expect.objectContaining({ message: 'error.weapon.inUse' }),
    });
    weapons.delete.mockResolvedValue({ affected: 1 });
    await expect(service.delete(1)).resolves.toEqual({ id: 1, deleted: true });
  });
});

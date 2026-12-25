import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { CodeError } from '../enums/code-error.enum.js';
import { AmmunitionService } from './ammunition.service.js';

describe('AmmunitionService', () => {
  const repository = {
    create: vi.fn((value) => value),
    save: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findOne: vi.fn(),
  };
  const factories = { findOneBy: vi.fn() };
  const calibers = { findOneBy: vi.fn() };
  const service = new AmmunitionService(
    repository as any,
    factories as any,
    calibers as any,
  );
  const input = {
    name: 'Model',
    factory: { id: 1 },
    caliber: { id: 2 },
    initialSpeed: 320.5,
    weight: 40,
    ballisticCoefficient: 0.123,
  };
  const failedQuery = (code: string, constraint: string) =>
    new QueryFailedError(
      'query',
      [],
      Object.assign(new Error('database'), { code, constraint }),
    );

  beforeEach(() => {
    vi.clearAllMocks();
    factories.findOneBy.mockResolvedValue({ id: 1, name: 'Factory' });
    calibers.findOneBy.mockResolvedValue({
      id: 2,
      name: 'Caliber',
      reference: 'C',
    });
    repository.save.mockImplementation(async (value) => value);
  });

  it('saves the coefficient and resolved references', async () => {
    const result = await service.create(input);
    expect(result.ballisticCoefficient).toBe(0.123);
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        factory: { id: 1, name: 'Factory' },
        ballisticCoefficient: 0.123,
      }),
    );
  });

  it('rejects missing references and unique conflicts', async () => {
    factories.findOneBy.mockResolvedValueOnce(null);
    await expect(service.create(input)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    repository.save.mockRejectedValueOnce(
      failedQuery('23505', 'UQ_ammunition_identity'),
    );
    await expect(service.create(input)).rejects.toMatchObject({
      response: expect.objectContaining({
        message: CodeError.AMMUNITION_IS_EXIST,
      }),
    });
  });

  it('returns the updated row, rejects empty updates and reports missing records', async () => {
    await expect(service.update(1, {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    repository.update.mockResolvedValueOnce({ affected: 1 });
    repository.findOne.mockResolvedValueOnce({
      id: 1,
      ...input,
      description: '',
    });
    await expect(service.update(1, { description: '' })).resolves.toMatchObject(
      { description: '' },
    );
    repository.update.mockResolvedValueOnce({ affected: 0 });
    await expect(
      service.update(99, { initialSpeed: 321 }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it.each(['FK_95bd81e9668a6701e051a7be8e0', 'FK_c5d6b87f7b4cb3b5498027c320e'])(
    'reports in-use deletion for %s',
    async (constraint) => {
      repository.delete.mockRejectedValueOnce(failedQuery('23503', constraint));
      await expect(service.delete(1)).rejects.toMatchObject({
        response: expect.objectContaining({
          message: CodeError.AMMUNITION_IN_USE,
        }),
      });
    },
  );

  it('reports duplicate edits and missing deletions', async () => {
    repository.update.mockRejectedValueOnce(
      failedQuery('23505', 'UQ_ammunition_identity'),
    );
    await expect(
      service.update(1, { initialSpeed: 320 }),
    ).rejects.toBeInstanceOf(ConflictException);
    repository.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.delete(1)).rejects.toBeInstanceOf(NotFoundException);
  });
});

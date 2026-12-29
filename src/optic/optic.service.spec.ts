import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { CodeError } from '../enums/code-error.enum.js';
import { OpticService } from './optic.service.js';

describe('OpticService', () => {
  const repository = {
    find: vi.fn(),
    create: vi.fn((value) => value),
    save: vi.fn(),
    delete: vi.fn(),
    findOne: vi.fn(),
  };
  const factories = { findOneBy: vi.fn() };
  const service = new OpticService(repository as any, factories as any);
  const factory = { id: 1, name: 'Factory' };
  const persisted = () => ({
    id: 3,
    name: 'HD2',
    factory,
    minZoom: 2,
    maxZoom: 5,
    bodyDiameter: 30,
    lensDiameter: 50,
    maxElevation: 20,
    maxDrift: 10,
    opticUnit: 'MRAD',
    focalPlan: 'FFP',
    clickValue: '1/10',
  });
  const failedQuery = (code: string, constraint: string) =>
    new QueryFailedError(
      'query',
      [],
      Object.assign(new Error('database'), { code, constraint }),
    );

  beforeEach(() => {
    vi.clearAllMocks();
    factories.findOneBy.mockResolvedValue(factory);
    repository.save.mockImplementation(async (value) => value);
    repository.findOne.mockImplementation(async () => persisted());
  });

  it('keeps findAll as a plain list with the factory relation', async () => {
    repository.find.mockResolvedValueOnce([persisted()]);
    await expect(service.findAll()).resolves.toHaveLength(1);
    expect(repository.find).toHaveBeenCalledWith({
      relations: { factory: true },
    });
  });

  it('applies defaults to missing characteristics on creation', async () => {
    await service.create({ name: 'HD2', factory: { id: 1 } });
    expect(repository.save).toHaveBeenCalledWith({
      name: 'HD2',
      factory,
      minZoom: 0,
      maxZoom: 0,
      bodyDiameter: 0,
      lensDiameter: 0,
      maxElevation: 0,
      maxDrift: 0,
      opticUnit: 'MOA',
      focalPlan: 'SFP',
      clickValue: '1/4',
    });
  });

  it('rejects unknown factory, inverted zoom and duplicates on creation', async () => {
    factories.findOneBy.mockResolvedValueOnce(null);
    await expect(
      service.create({ name: 'HD2', factory: { id: 9 } }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create({ name: 'HD2', factory: { id: 1 }, minZoom: 6 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    repository.save.mockRejectedValueOnce(
      failedQuery('23505', 'UQ_optic_identity'),
    );
    await expect(
      service.create({ name: 'HD2', factory: { id: 1 } }),
    ).rejects.toMatchObject({
      response: expect.objectContaining({
        message: CodeError.OPTIC_IS_EXIST,
      }),
    });
    expect(repository.save).toHaveBeenCalledTimes(1);
  });

  it('rejects empty updates and missing optics', async () => {
    await expect(service.update(3, {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(service.update(3, { name: undefined })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    repository.findOne.mockResolvedValueOnce(null);
    await expect(service.update(99, { name: 'X' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('checks the zoom range against the persisted values', async () => {
    await expect(service.update(3, { minZoom: 10 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(service.update(3, { maxZoom: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(repository.save).not.toHaveBeenCalled();
    await expect(service.update(3, { maxZoom: 2 })).resolves.toMatchObject({
      minZoom: 2,
      maxZoom: 2,
      name: 'HD2',
    });
  });

  it('verifies and replaces the factory on update', async () => {
    factories.findOneBy.mockResolvedValueOnce(null);
    await expect(
      service.update(3, { factory: { id: 9 } }),
    ).rejects.toBeInstanceOf(BadRequestException);
    const other = { id: 2, name: 'Other' };
    factories.findOneBy.mockResolvedValueOnce(other);
    await expect(
      service.update(3, { factory: { id: 2 }, name: 'New' }),
    ).resolves.toMatchObject({ factory: other, name: 'New', minZoom: 2 });
    expect(factories.findOneBy).toHaveBeenLastCalledWith({ id: 2 });
  });

  it('reports duplicates on update', async () => {
    repository.save.mockRejectedValueOnce(
      failedQuery('23505', 'UQ_optic_identity'),
    );
    await expect(service.update(3, { name: 'HD2' })).rejects.toMatchObject({
      response: expect.objectContaining({
        message: CodeError.OPTIC_IS_EXIST,
      }),
    });
  });

  it('deletes free optics, reports missing and used ones', async () => {
    repository.delete.mockResolvedValueOnce({ affected: 1 });
    await expect(service.delete(3)).resolves.toEqual({ id: 3, deleted: true });
    repository.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(service.delete(3)).rejects.toBeInstanceOf(NotFoundException);
    repository.delete.mockRejectedValueOnce(
      failedQuery('23503', 'FK_293f7ae1527addea1113faa1144'),
    );
    const error = await service.delete(3).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ConflictException);
    expect(error).toMatchObject({
      response: expect.objectContaining({ message: CodeError.OPTIC_IN_USE }),
    });
  });
});

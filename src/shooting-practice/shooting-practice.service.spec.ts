import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Repository } from 'typeorm';
import { ShootingPractice } from '../database/entity/shooting-practice.entity.js';
import { ShootingPracticeService } from './shooting-practice.service.js';
import type { ShootingPracticeTableDto } from './dto/ShootingPracticeTable.dto.js';

const practice = {
  id: 42,
  range: 'Stand',
  numberOfShots: 10,
  distance: 100,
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
} satisfies ShootingPracticeTableDto;

describe('ShootingPracticeService.update', () => {
  const update = vi.fn();
  const findOne = vi.fn();
  const service = new ShootingPracticeService({
    update,
    findOne,
  } as unknown as Repository<ShootingPractice>);

  beforeEach(() => {
    update.mockReset();
    findOne.mockReset();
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
    expect(findOne).toHaveBeenCalledWith({
      where: { id: 42, userSubId: 'owner' },
      relations: { ammunition: { factory: true } },
    });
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

  it('returns the same 404 for missing and foreign sessions without loading relations', async () => {
    update.mockResolvedValue({ affected: 0 });
    await expect(service.update(42, practice, 'other')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ id: 42, userSubId: 'other' }),
      expect.anything(),
    );
    expect(findOne).not.toHaveBeenCalled();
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
  const service = new ShootingPracticeService({
    delete: deleteRow,
  } as unknown as Repository<ShootingPractice>);

  beforeEach(() => {
    deleteRow.mockReset();
  });

  it('deletes only the matching user session', async () => {
    deleteRow.mockResolvedValue({ affected: 1 });

    await expect(service.delete(42, 'owner')).resolves.toEqual({
      id: 42,
      deleted: true,
    });
    expect(deleteRow).toHaveBeenCalledWith({ id: 42, userSubId: 'owner' });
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
});

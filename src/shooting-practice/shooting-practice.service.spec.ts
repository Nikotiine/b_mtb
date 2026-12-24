import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { ShootingPractice } from '../database/entity/shooting-practice.entity.js';
import { ShootingPracticeService } from './shooting-practice.service.js';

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

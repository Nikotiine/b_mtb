import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DashboardService } from './dashboard.service.js';
import type { Repository } from 'typeorm';
import type { ShootingPractice } from '../database/entity/shooting-practice.entity.js';

describe('DashboardService validation', () => {
  const query = vi.fn();
  const service = new DashboardService({
    manager: { query },
  } as unknown as Repository<ShootingPractice>);

  it('refuse les requetes sans utilisateur ou periode valide', async () => {
    await expect(service.getDashboard('', '6', 'UTC')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(
      service.getDashboard('alice', '2', 'UTC'),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.getDashboard('alice', '6', 'invalid'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(query).not.toHaveBeenCalled();
  });
});

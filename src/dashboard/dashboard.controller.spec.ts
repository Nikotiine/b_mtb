import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';

describe('DashboardController', () => {
  let app: INestApplication;
  const getDashboard = vi.fn();

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [DashboardController],
      providers: [{ provide: DashboardService, useValue: { getDashboard } }],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterAll(async () => app.close());

  it('refuse les statistiques sans jeton authentifie', async () => {
    await request(app.getHttpServer())
      .get('/dashboard?period=6&timezone=UTC')
      .expect(401);
    expect(getDashboard).not.toHaveBeenCalled();
  });
});

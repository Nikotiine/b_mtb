import { INestApplication, UnauthorizedException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AdminGuard } from '../auth/guard/admin.guard.js';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import { OpticController } from './optic.controller.js';
import { OpticService } from './optic.service.js';

describe('OpticController', () => {
  let app: INestApplication;
  const service = {
    findAll: vi.fn().mockResolvedValue([]),
    create: vi.fn().mockImplementation((dto) => ({ id: 1, ...dto })),
    update: vi.fn().mockImplementation((id, dto) => ({ id, ...dto })),
    delete: vi.fn().mockResolvedValue({ id: 1, deleted: true }),
  };
  const payload = {
    name: 'HD2',
    factory: { id: 1 },
    minZoom: 6,
    maxZoom: 30,
    bodyDiameter: 34,
    lensDiameter: 56,
    maxElevation: 32,
    maxDrift: 30,
    opticUnit: 'MRAD',
    focalPlan: 'FFP',
    clickValue: '1/10',
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [OpticController],
      providers: [AdminGuard, { provide: OpticService, useValue: service }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: any) => {
          const req = context.switchToHttp().getRequest();
          if (!req.headers.authorization) throw new UnauthorizedException();
          req.user = {
            realm_access: {
              roles:
                req.headers.authorization === 'Bearer admin'
                  ? ['MTB_ADMIN']
                  : [],
            },
          };
          return true;
        },
      })
      .compile();
    app = module.createNestApplication();
    await app.init();
  });
  beforeEach(() => vi.clearAllMocks());
  afterAll(async () => app.close());

  it.each(['create', 'update', 'delete'] as const)(
    'declares JWT and admin guards on %s',
    (method) => {
      expect(
        Reflect.getMetadata(GUARDS_METADATA, OpticController.prototype[method]),
      ).toEqual([JwtAuthGuard, AdminGuard]);
    },
  );

  it('keeps the catalog public and returns an array', async () => {
    const response = await request(app.getHttpServer())
      .get('/optic/all')
      .expect(200);
    expect(response.body).toEqual([]);
  });

  it.each([
    ['post', '/optic'],
    ['patch', '/optic/1'],
    ['delete', '/optic/1'],
  ] as const)(
    'protects %s from anonymous and non-admin users',
    async (method, path) => {
      await request(app.getHttpServer())
        [method](path)
        .send(payload)
        .expect(401);
      await request(app.getHttpServer())
        [method](path)
        .set('Authorization', 'Bearer user')
        .send(payload)
        .expect(403);
      expect(service.create).not.toHaveBeenCalled();
      expect(service.update).not.toHaveBeenCalled();
      expect(service.delete).not.toHaveBeenCalled();
    },
  );

  it('accepts creation, minimal creation, edits and deletion for an administrator', async () => {
    await request(app.getHttpServer())
      .post('/optic')
      .set('Authorization', 'Bearer admin')
      .send(payload)
      .expect(201);
    await request(app.getHttpServer())
      .post('/optic')
      .set('Authorization', 'Bearer admin')
      .send({ name: '  570C ', factory: { id: 2 } })
      .expect(201);
    expect(service.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: '570C', factory: { id: 2 } }),
    );
    await request(app.getHttpServer())
      .patch('/optic/1')
      .set('Authorization', 'Bearer admin')
      .send({ name: 'New', factory: { id: 2 }, minZoom: 1 })
      .expect(200);
    expect(service.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ name: 'New', factory: { id: 2 }, minZoom: 1 }),
    );
    await request(app.getHttpServer())
      .delete('/optic/1')
      .set('Authorization', 'Bearer admin')
      .expect(200);
    expect(service.delete).toHaveBeenCalledWith(1);
  });

  it.each([
    { name: ' ' },
    { factory: undefined },
    { factory: { id: 0 } },
    { factory: { id: 1, name: 'unexpected' } },
    { opticUnit: 'MIL' },
    { focalPlan: 'FPP' },
    { focalPlan: '' },
    { minZoom: 1.5 },
    { maxZoom: -1 },
    { lensDiameter: 2147483648 },
    { clickValue: ' ' },
    { maxDrift: null },
    { other: 1 },
  ])('rejects invalid creation %j', async (override) => {
    await request(app.getHttpServer())
      .post('/optic')
      .set('Authorization', 'Bearer admin')
      .send({ ...payload, ...override })
      .expect(400);
    expect(service.create).not.toHaveBeenCalled();
  });

  it.each([
    { name: '' },
    { name: null },
    { factory: null },
    { minZoom: null },
    { opticUnit: null },
    { clickValue: '' },
    { opticUnit: 'MIL' },
    { focalPlan: 'XFP' },
    { bodyDiameter: 2.5 },
    { maxElevation: -3 },
  ])('rejects invalid update %j', async (body) => {
    await request(app.getHttpServer())
      .patch('/optic/1')
      .set('Authorization', 'Bearer admin')
      .send(body)
      .expect(400);
    expect(service.update).not.toHaveBeenCalled();
  });
});

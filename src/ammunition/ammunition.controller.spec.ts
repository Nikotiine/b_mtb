import { INestApplication, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AdminGuard } from '../auth/guard/admin.guard.js';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import { AmmunitionController } from './ammunition.controller.js';
import { AmmunitionService } from './ammunition.service.js';

describe('AmmunitionController', () => {
  let app: INestApplication;
  const service = {
    findAll: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    create: vi.fn().mockImplementation((dto) => ({ id: 1, ...dto })),
    update: vi.fn().mockImplementation((id, dto) => ({ id, ...dto })),
    delete: vi.fn().mockResolvedValue({ id: 1, deleted: true }),
  };
  const payload = {
    name: 'Model',
    description: 'Description',
    factory: { id: 1 },
    caliber: { id: 2 },
    initialSpeed: 320.5,
    weight: 40,
    ballisticCoefficient: 0.123,
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [AmmunitionController],
      providers: [
        AdminGuard,
        { provide: AmmunitionService, useValue: service },
      ],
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

  it('keeps the catalog public', async () => {
    await request(app.getHttpServer()).get('/ammunition/all').expect(200);
  });

  it.each([
    ['post', '/ammunition'],
    ['patch', '/ammunition/1'],
    ['delete', '/ammunition/1'],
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

  it('accepts valid creation, edits and deletion for an administrator', async () => {
    await request(app.getHttpServer())
      .post('/ammunition')
      .set('Authorization', 'Bearer admin')
      .send(payload)
      .expect(201);
    expect(service.create).toHaveBeenCalledWith(
      expect.objectContaining({ ballisticCoefficient: 0.123 }),
    );
    await request(app.getHttpServer())
      .patch('/ammunition/1')
      .set('Authorization', 'Bearer admin')
      .send({ initialSpeed: 321.1, description: '' })
      .expect(200);
    expect(service.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ initialSpeed: 321.1, description: '' }),
    );
    await request(app.getHttpServer())
      .delete('/ammunition/1')
      .set('Authorization', 'Bearer admin')
      .expect(200);
  });

  it.each([
    { initialSpeed: 0 },
    { initialSpeed: 1.23 },
    { weight: 0 },
    { weight: 1.5 },
    { ballisticCoefficient: 0 },
    { ballisticCoefficient: 0.1234 },
    { initialSpeed: null },
    { name: 'Other' },
    { factory: { id: 2 } },
  ])('rejects invalid or forbidden update %j', async (body) => {
    await request(app.getHttpServer())
      .patch('/ammunition/1')
      .set('Authorization', 'Bearer admin')
      .send(body)
      .expect(400);
    expect(service.update).not.toHaveBeenCalled();
  });

  it('validates creation and disallows unexpected reference fields', async () => {
    for (const body of [
      { ...payload, weight: -1 },
      { ...payload, ballisticCoefficient: 0.0001 },
      { ...payload, initialSpeed: 1.01 },
      { ...payload, name: ' ' },
      { ...payload, factory: { id: 1, name: 'unexpected' } },
    ]) {
      await request(app.getHttpServer())
        .post('/ammunition')
        .set('Authorization', 'Bearer admin')
        .send(body)
        .expect(400);
    }
    expect(service.create).not.toHaveBeenCalled();
  });
});

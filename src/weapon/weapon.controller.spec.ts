import { INestApplication, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import { AdminGuard } from '../auth/guard/admin.guard.js';
import { WeaponController } from './weapon.controller.js';
import { WeaponService } from './weapon.service.js';

describe('WeaponController', () => {
  let app: INestApplication;
  const service = {
    findAll: vi.fn().mockResolvedValue([]),
    create: vi.fn().mockImplementation((dto) => ({ id: 1, ...dto })),
    update: vi.fn().mockImplementation((id, dto) => ({ id, ...dto })),
    delete: vi.fn().mockImplementation((id) => ({ id, deleted: true })),
  };
  const payload = {
    name: 'Model',
    barrelLength: 20.25,
    strips: '1/10',
    factory: { id: 1 },
    caliber: { id: 2 },
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [WeaponController],
      providers: [AdminGuard, { provide: WeaponService, useValue: service }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: any) => {
          const req = context.switchToHttp().getRequest();
          const token = req.headers.authorization;
          if (!token) throw new UnauthorizedException();
          req.user = {
            realm_access: {
              roles: token === 'Bearer admin' ? ['MTB_ADMIN'] : [],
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
    await request(app.getHttpServer()).get('/weapon/all').expect(200);
  });

  it.each([
    ['post', '/weapon'],
    ['patch', '/weapon/1'],
    ['delete', '/weapon/1'],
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

  it('creates a validated model for administrators', async () => {
    await request(app.getHttpServer())
      .post('/weapon')
      .set('Authorization', 'Bearer admin')
      .send({ ...payload, name: ' Model ', strips: ' 1/10 ' })
      .expect(201);
    expect(service.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Model',
        strips: '1/10',
        barrelLength: 20.25,
      }),
    );
  });

  it.each([0, -1, 1.234, 100000000])(
    'rejects invalid length %s',
    async (barrelLength) => {
      await request(app.getHttpServer())
        .post('/weapon')
        .set('Authorization', 'Bearer admin')
        .send({ ...payload, barrelLength })
        .expect(400);
      expect(service.create).not.toHaveBeenCalled();
    },
  );

  it('rejects invalid references, empty strings and protected update fields', async () => {
    for (const body of [
      { ...payload, name: ' ' },
      { ...payload, strips: ' ' },
      { ...payload, caliber: { id: 0 } },
      { ...payload, factory: null },
    ]) {
      await request(app.getHttpServer())
        .post('/weapon')
        .set('Authorization', 'Bearer admin')
        .send(body)
        .expect(400);
    }
    for (const body of [
      { name: 'Other' },
      { barrelLength: null },
      { strips: '' },
    ]) {
      await request(app.getHttpServer())
        .patch('/weapon/1')
        .set('Authorization', 'Bearer admin')
        .send(body)
        .expect(400);
    }
    expect(service.create).not.toHaveBeenCalled();
    expect(service.update).not.toHaveBeenCalled();
  });

  it('allows admins to update one field and delete', async () => {
    await request(app.getHttpServer())
      .patch('/weapon/1')
      .set('Authorization', 'Bearer admin')
      .send({ barrelLength: 24.5 })
      .expect(200);
    expect(service.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ barrelLength: 24.5 }),
    );
    await request(app.getHttpServer())
      .delete('/weapon/1')
      .set('Authorization', 'Bearer admin')
      .expect(200);
    expect(service.delete).toHaveBeenCalledWith(1);
  });
});

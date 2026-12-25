import 'dotenv/config';
import { INestApplication, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource, type QueryRunner } from 'typeorm';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import { Ammunition } from '../database/entity/ammunition.entity.js';
import { AmmunitionStock } from '../database/entity/ammuinition-stock.entity.js';
import { Caliber } from '../database/entity/caliber.entity.js';
import { Factory } from '../database/entity/factory.entity.js';
import { Optic } from '../database/entity/optic.entity.js';
import { ShootingPractice } from '../database/entity/shooting-practice.entity.js';
import { UserSetup } from '../database/entity/user-setup.entity.js';
import { Weapon } from '../database/entity/weapon.entity.js';
import { Version1799000000000 } from '../database/migrations/1799000000000-Version.js';
import { AdminGuard } from '../auth/guard/admin.guard.js';
import { WeaponController } from './weapon.controller.js';
import { WeaponService } from './weapon.service.js';

describe.skipIf(process.env.TEST_WEAPON_MIGRATION !== '1')(
  'weapon HTTP and database integration',
  () => {
    let source: DataSource;
    let runner: QueryRunner;
    let app: INestApplication;

    beforeAll(async () => {
      source = new DataSource({
        type: 'postgres',
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT ?? 5432),
        username: process.env.APP_DB_USER,
        password: process.env.APP_DB_PASSWORD,
        database: process.env.APP_DB_NAME,
        entities: [
          Weapon,
          Factory,
          Caliber,
          Ammunition,
          AmmunitionStock,
          Optic,
          UserSetup,
          ShootingPractice,
        ],
      });
      await source.initialize();
      runner = source.createQueryRunner();
      await runner.connect();
      await runner.startTransaction();
      await runner.query(`
      CREATE TEMP TABLE factory (
        id serial PRIMARY KEY, name varchar NOT NULL,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now(), "deletedAt" timestamp
      ) ON COMMIT DROP;
      CREATE TEMP TABLE caliber (
        id serial PRIMARY KEY, name varchar NOT NULL, reference varchar NOT NULL,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now(), "deletedAt" timestamp
      ) ON COMMIT DROP;
      CREATE TEMP TABLE weapon (
        id serial PRIMARY KEY, name varchar NOT NULL, "barrelLength" integer NOT NULL,
        strips varchar NOT NULL, "factoryId" integer, "caliberId" integer,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now(), "deletedAt" timestamp
      ) ON COMMIT DROP;
      CREATE TEMP TABLE user_setup (
        id serial PRIMARY KEY, "weaponId" integer,
        CONSTRAINT "FK_2ac594e2696dd2edbf89d661796"
          FOREIGN KEY ("weaponId") REFERENCES weapon(id)
      ) ON COMMIT DROP;
      INSERT INTO factory (id, name) VALUES (1, 'Factory');
      INSERT INTO caliber (id, name, reference) VALUES (2, 'Caliber', 'C')
    `);
      await new Version1799000000000().up(runner);
      const service = new WeaponService(
        runner.manager.getRepository(Weapon),
        runner.manager.getRepository(Factory),
        runner.manager.getRepository(Caliber),
      );
      const module = await Test.createTestingModule({
        controllers: [WeaponController],
        providers: [AdminGuard, { provide: WeaponService, useValue: service }],
      })
        .overrideGuard(JwtAuthGuard)
        .useValue({
          canActivate: (context: any) => {
            const req = context.switchToHttp().getRequest();
            if (!req.headers.authorization) throw new UnauthorizedException();
            req.user = { realm_access: { roles: ['MTB_ADMIN'] } };
            return true;
          },
        })
        .compile();
      app = module.createNestApplication();
      await app.init();
    });

    afterAll(async () => {
      await app?.close();
      await runner?.rollbackTransaction();
      await runner?.release();
      await source?.destroy();
    });

    it('creates variants, propagates changes and prevents deleting referenced models', async () => {
      const body = {
        name: 'Model',
        barrelLength: 20,
        strips: '1/10',
        factory: { id: 1 },
        caliber: { id: 2 },
      };
      const created = await request(app.getHttpServer())
        .post('/weapon')
        .set('Authorization', 'Bearer admin')
        .send(body)
        .expect(201);
      const id = created.body.id;
      await runner.query('SAVEPOINT duplicate_check');
      await request(app.getHttpServer())
        .post('/weapon')
        .set('Authorization', 'Bearer admin')
        .send({ ...body, name: ' MODEL ' })
        .expect(409);
      await runner.query('ROLLBACK TO SAVEPOINT duplicate_check');
      const variant = await request(app.getHttpServer())
        .post('/weapon')
        .set('Authorization', 'Bearer admin')
        .send({ ...body, barrelLength: 24 })
        .expect(201);
      await runner.query('INSERT INTO user_setup ("weaponId") VALUES ($1)', [
        id,
      ]);
      const updated = await request(app.getHttpServer())
        .patch(`/weapon/${id}`)
        .set('Authorization', 'Bearer admin')
        .send({ barrelLength: 20.25 })
        .expect(200);
      expect(updated.body.barrelLength).toBe(20.25);
      expect(
        await runner.query(`
      SELECT w."barrelLength" FROM user_setup s JOIN weapon w ON w.id = s."weaponId"
    `),
      ).toEqual([{ barrelLength: '20.25' }]);
      await runner.query('SAVEPOINT update_duplicate_check');
      await request(app.getHttpServer())
        .patch(`/weapon/${variant.body.id}`)
        .set('Authorization', 'Bearer admin')
        .send({ barrelLength: 20.25 })
        .expect(409);
      await runner.query('ROLLBACK TO SAVEPOINT update_duplicate_check');
      await runner.query('SAVEPOINT reference_check');
      const blocked = await request(app.getHttpServer())
        .delete(`/weapon/${id}`)
        .set('Authorization', 'Bearer admin')
        .expect(409);
      expect(blocked.body.message).toBe('error.weapon.inUse');
      await runner.query('ROLLBACK TO SAVEPOINT reference_check');
      await request(app.getHttpServer())
        .delete(`/weapon/${variant.body.id}`)
        .set('Authorization', 'Bearer admin')
        .expect(200);
    });
  },
);

import 'dotenv/config';
import { INestApplication, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource, type QueryRunner } from 'typeorm';
import { AdminGuard } from '../auth/guard/admin.guard.js';
import { JwtAuthGuard } from '../auth/guard/jwt-auth.guard.js';
import { Ammunition } from '../database/entity/ammunition.entity.js';
import { AmmunitionStock } from '../database/entity/ammuinition-stock.entity.js';
import { Caliber } from '../database/entity/caliber.entity.js';
import { Factory } from '../database/entity/factory.entity.js';
import { Optic } from '../database/entity/optic.entity.js';
import { ShootingPractice } from '../database/entity/shooting-practice.entity.js';
import { UserSetup } from '../database/entity/user-setup.entity.js';
import { Weapon } from '../database/entity/weapon.entity.js';
import { Version1800000000000 } from '../database/migrations/1800000000000-Version.js';
import { AmmunitionController } from './ammunition.controller.js';
import { AmmunitionService } from './ammunition.service.js';

describe.skipIf(process.env.TEST_AMMUNITION_MIGRATION !== '1')(
  'ammunition HTTP and database integration',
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
        CREATE TEMP TABLE ammunition (
          id serial PRIMARY KEY, name varchar NOT NULL, description varchar,
          "factoryId" integer, "caliberId" integer, "initialSpeed" integer NOT NULL,
          weight integer NOT NULL, "ballisticCoefficient" numeric(10,4) NOT NULL,
          "createdAt" timestamp NOT NULL DEFAULT now(),
          "updatedAt" timestamp NOT NULL DEFAULT now(), "deletedAt" timestamp,
          CONSTRAINT "UQ_0297726227547f8778b5d149d31" UNIQUE (name, "caliberId", "factoryId")
        ) ON COMMIT DROP;
        CREATE TEMP TABLE ammunition_stock (
          id serial PRIMARY KEY, "ammunitionId" integer,
          CONSTRAINT "FK_95bd81e9668a6701e051a7be8e0"
            FOREIGN KEY ("ammunitionId") REFERENCES ammunition(id)
        ) ON COMMIT DROP;
        CREATE TEMP TABLE shooting_practice (
          id serial PRIMARY KEY, "ammunitionId" integer,
          CONSTRAINT "FK_c5d6b87f7b4cb3b5498027c320e"
            FOREIGN KEY ("ammunitionId") REFERENCES ammunition(id)
        ) ON COMMIT DROP;
        INSERT INTO factory (id, name) VALUES (1, 'Factory');
        INSERT INTO caliber (id, name, reference) VALUES (2, 'Caliber', 'C')
      `);
      await new Version1800000000000().up(runner);
      const service = new AmmunitionService(
        runner.manager.getRepository(Ammunition),
        runner.manager.getRepository(Factory),
        runner.manager.getRepository(Caliber),
      );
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

    it('saves variants and propagates edits while protecting stocks and sessions', async () => {
      const payload = {
        name: 'Model',
        factory: { id: 1 },
        caliber: { id: 2 },
        initialSpeed: 320.5,
        weight: 40,
        ballisticCoefficient: 0.123,
      };
      const first = await request(app.getHttpServer())
        .post('/ammunition')
        .set('Authorization', 'Bearer admin')
        .send(payload)
        .expect(201);
      const second = await request(app.getHttpServer())
        .post('/ammunition')
        .set('Authorization', 'Bearer admin')
        .send({ ...payload, initialSpeed: 321 })
        .expect(201);
      expect(first.body.ballisticCoefficient).toBe(0.123);
      expect(first.body.initialSpeed).toBe(320.5);
      await runner.query('SAVEPOINT duplicate_check');
      await request(app.getHttpServer())
        .post('/ammunition')
        .set('Authorization', 'Bearer admin')
        .send({ ...payload, name: ' model ' })
        .expect(409);
      await runner.query('ROLLBACK TO SAVEPOINT duplicate_check');

      await runner.query(
        'INSERT INTO ammunition_stock ("ammunitionId") VALUES ($1)',
        [first.body.id],
      );
      await runner.query(
        'INSERT INTO shooting_practice ("ammunitionId") VALUES ($1)',
        [second.body.id],
      );
      const updated = await request(app.getHttpServer())
        .patch(`/ammunition/${first.body.id}`)
        .set('Authorization', 'Bearer admin')
        .send({ weight: 42, description: '' })
        .expect(200);
      expect(updated.body.initialSpeed).toBe(320.5);
      expect(updated.body.ballisticCoefficient).toBe(0.123);
      expect(
        await runner.query(`
        SELECT ammunition.weight, ammunition.description
        FROM ammunition_stock JOIN ammunition ON ammunition.id = ammunition_stock."ammunitionId"
      `),
      ).toEqual([{ weight: 42, description: '' }]);
      await request(app.getHttpServer())
        .patch(`/ammunition/${second.body.id}`)
        .set('Authorization', 'Bearer admin')
        .send({ ballisticCoefficient: 0.456 })
        .expect(200);
      expect(
        await runner.query(`
        SELECT ammunition."ballisticCoefficient"
        FROM shooting_practice JOIN ammunition ON ammunition.id = shooting_practice."ammunitionId"
      `),
      ).toEqual([{ ballisticCoefficient: '0.456' }]);
      for (const id of [first.body.id, second.body.id]) {
        await runner.query('SAVEPOINT delete_check');
        const response = await request(app.getHttpServer())
          .delete(`/ammunition/${id}`)
          .set('Authorization', 'Bearer admin')
          .expect(409);
        expect(response.body.message).toBe('error.ammunition.inUse');
        await runner.query('ROLLBACK TO SAVEPOINT delete_check');
      }
    });
  },
);

import 'dotenv/config';
import { DataSource, type QueryRunner } from 'typeorm';
import { Version1800000000000 } from '../database/migrations/1800000000000-Version.js';

describe.skipIf(process.env.TEST_AMMUNITION_MIGRATION !== '1')(
  'ammunition migration',
  () => {
    let source: DataSource;
    let runner: QueryRunner;
    const migration = new Version1800000000000();

    beforeAll(async () => {
      source = new DataSource({
        type: 'postgres',
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT ?? 5432),
        username: process.env.APP_DB_USER,
        password: process.env.APP_DB_PASSWORD,
        database: process.env.APP_DB_NAME,
      });
      await source.initialize();
    });
    beforeEach(async () => {
      runner = source.createQueryRunner();
      await runner.connect();
      await runner.startTransaction();
      await runner.query(`
      CREATE TEMP TABLE ammunition (
        id serial PRIMARY KEY, name varchar NOT NULL, "factoryId" integer, "caliberId" integer,
        "initialSpeed" integer NOT NULL, weight integer NOT NULL,
        "ballisticCoefficient" numeric(10,4) NOT NULL,
        CONSTRAINT "UQ_0297726227547f8778b5d149d31" UNIQUE (name, "caliberId", "factoryId")
      ) ON COMMIT DROP
    `);
    });
    afterEach(async () => {
      await runner.rollbackTransaction();
      await runner.release();
    });
    afterAll(async () => source.destroy());

    it('enforces identity, preserves values and refuses lossy rollback', async () => {
      await runner.query(`INSERT INTO ammunition (name, "factoryId", "caliberId", "initialSpeed", weight, "ballisticCoefficient")
      VALUES ('Model', 1, 2, 320, 40, 0.123)`);
      await migration.up(runner);
      await runner.query('SAVEPOINT duplicate_check');
      await expect(
        runner.query(`INSERT INTO ammunition (name, "factoryId", "caliberId", "initialSpeed", weight, "ballisticCoefficient")
      VALUES (' model ', 1, 3, 320, 40, 0.123)`),
      ).rejects.toThrow();
      await runner.query('ROLLBACK TO SAVEPOINT duplicate_check');
      await runner.query(`UPDATE ammunition SET "initialSpeed" = 320.5`);
      await runner.query('SAVEPOINT rollback_check');
      await expect(migration.down(runner)).rejects.toThrow('without data loss');
      await runner.query('ROLLBACK TO SAVEPOINT rollback_check');
      await runner.query(`UPDATE ammunition SET "initialSpeed" = 320`);
      await migration.down(runner);
      expect(
        await runner.query(
          'SELECT "initialSpeed", "ballisticCoefficient" FROM ammunition',
        ),
      ).toEqual([{ initialSpeed: 320, ballisticCoefficient: '0.1230' }]);
    });

    it('refuses to round existing coefficients and leaves rows intact', async () => {
      await runner.query(`INSERT INTO ammunition (name, "factoryId", "caliberId", "initialSpeed", weight, "ballisticCoefficient")
      VALUES ('Model', 1, 2, 320, 40, 0.1234)`);
      await runner.query('SAVEPOINT migration_check');
      await expect(migration.up(runner)).rejects.toThrow(
        'invalid references or numeric values',
      );
      await runner.query('ROLLBACK TO SAVEPOINT migration_check');
      expect(
        await runner.query('SELECT "ballisticCoefficient" FROM ammunition'),
      ).toEqual([{ ballisticCoefficient: '0.1234' }]);
    });

    it('refuses rollback when speed variants violate the old identity', async () => {
      await migration.up(runner);
      await runner.query(`INSERT INTO ammunition (name, "factoryId", "caliberId", "initialSpeed", weight, "ballisticCoefficient")
      VALUES ('Model', 1, 2, 320, 40, 0.123), ('Model', 1, 2, 321, 40, 0.123)`);
      await runner.query('SAVEPOINT rollback_check');
      await expect(migration.down(runner)).rejects.toThrow(
        'previous ammunition uniqueness',
      );
      await runner.query('ROLLBACK TO SAVEPOINT rollback_check');
    });

    it('refuses rollback for coefficients outside the previous numeric range', async () => {
      await migration.up(runner);
      await runner.query(`INSERT INTO ammunition (name, "factoryId", "caliberId", "initialSpeed", weight, "ballisticCoefficient")
      VALUES ('Model', 1, 2, 320, 40, 1000000)`);
      await runner.query('SAVEPOINT rollback_check');
      await expect(migration.down(runner)).rejects.toThrow('without data loss');
      await runner.query('ROLLBACK TO SAVEPOINT rollback_check');
    });
  },
);

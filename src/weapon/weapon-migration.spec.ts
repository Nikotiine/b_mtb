import 'dotenv/config';
import { DataSource, type QueryRunner } from 'typeorm';
import { Version1799000000000 } from '../database/migrations/1799000000000-Version.js';

describe.skipIf(process.env.TEST_WEAPON_MIGRATION !== '1')(
  'weapon migration',
  () => {
    let source: DataSource;
    let runner: QueryRunner;
    const migration = new Version1799000000000();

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
      CREATE TEMP TABLE weapon (
        id serial PRIMARY KEY, "factoryId" integer, "caliberId" integer,
        name varchar NOT NULL, "barrelLength" integer NOT NULL
      ) ON COMMIT DROP
    `);
    });
    afterEach(async () => {
      await runner.rollbackTransaction();
      await runner.release();
    });
    afterAll(async () => source.destroy());

    it('preserves existing lengths, enforces normalized uniqueness and guards rollback', async () => {
      await runner.query(`INSERT INTO weapon ("factoryId", "caliberId", name, "barrelLength")
      VALUES (1, 2, 'Model', 20)`);
      await migration.up(runner);
      expect(await runner.query('SELECT "barrelLength" FROM weapon')).toEqual([
        { barrelLength: '20.00' },
      ]);
      await runner.query('SAVEPOINT duplicate_check');
      await expect(
        runner.query(`INSERT INTO weapon ("factoryId", "caliberId", name, "barrelLength")
        VALUES (1, 2, ' model ', 20)`),
      ).rejects.toThrow();
      await runner.query('ROLLBACK TO SAVEPOINT duplicate_check');
      await runner.query(`UPDATE weapon SET "barrelLength" = 20.25`);
      await runner.query('SAVEPOINT rollback_check');
      await expect(migration.down(runner)).rejects.toThrow('without data loss');
      await runner.query('ROLLBACK TO SAVEPOINT rollback_check');
      await runner.query(`UPDATE weapon SET "barrelLength" = 20`);
      await migration.down(runner);
      expect(await runner.query('SELECT "barrelLength" FROM weapon')).toEqual([
        { barrelLength: 20 },
      ]);
    });

    it('stops without changing legacy rows when identities conflict', async () => {
      await runner.query(`INSERT INTO weapon ("factoryId", "caliberId", name, "barrelLength")
      VALUES (1, 2, 'Model', 20), (1, 2, ' model ', 20)`);
      await runner.query('SAVEPOINT migration_check');
      await expect(migration.up(runner)).rejects.toThrow(
        'duplicate weapon identities',
      );
      await runner.query('ROLLBACK TO SAVEPOINT migration_check');
      expect(
        await runner.query('SELECT count(*)::int AS count FROM weapon'),
      ).toEqual([{ count: 2 }]);
    });
  },
);

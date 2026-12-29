import 'dotenv/config';
import { DataSource, type QueryRunner } from 'typeorm';
import { OpticAdmin1803000000000 } from './1803000000000-OpticAdmin.js';

describe.skipIf(process.env.TEST_OPTIC_MIGRATION !== '1')(
  'optic admin migration',
  () => {
    let source: DataSource;
    let runner: QueryRunner;
    const migration = new OpticAdmin1803000000000();
    const insert = (values: string) =>
      runner.query(`INSERT INTO optic (name, "factoryId", "minZoom", "maxZoom", "bodyDiameter",
        "lensDiameter", "maxElevation", "maxDrift", "opticUnit", "focalPlan", "clickValue")
        VALUES ${values}`);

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
      CREATE TEMP TABLE optic (
        id serial PRIMARY KEY, name varchar NOT NULL, "factoryId" integer,
        "minZoom" integer NOT NULL, "maxZoom" integer NOT NULL,
        "bodyDiameter" integer NOT NULL, "lensDiameter" integer NOT NULL,
        "maxElevation" integer NOT NULL, "maxDrift" integer NOT NULL,
        "opticUnit" varchar NOT NULL, "focalPlan" varchar NOT NULL,
        "clickValue" varchar NOT NULL
      ) ON COMMIT DROP
    `);
    });
    afterEach(async () => {
      await runner.rollbackTransaction();
      await runner.release();
    });
    afterAll(async () => source.destroy());

    it('applies defaults, checks and identity, then reverts', async () => {
      await insert(`('HD2', 1, 6, 30, 34, 56, 32, 30, 'MRAD', 'FFP', '1/10')`);
      await migration.up(runner);
      await runner.query(
        `INSERT INTO optic (name, "factoryId") VALUES ('Red dot', 1)`,
      );
      expect(
        await runner.query(
          `SELECT "minZoom", "opticUnit", "focalPlan", "clickValue" FROM optic WHERE name = 'Red dot'`,
        ),
      ).toEqual([
        { minZoom: 0, opticUnit: 'MOA', focalPlan: 'SFP', clickValue: '1/4' },
      ]);
      for (const invalid of [
        `(' hd2 ', 1, 6, 30, 30, 56, 0, 0, 'MOA', 'SFP', '1/4')`,
        `('Other', NULL, 0, 0, 0, 0, 0, 0, 'MOA', 'SFP', '1/4')`,
        `('Other', 1, 5, 2, 0, 0, 0, 0, 'MOA', 'SFP', '1/4')`,
        `('Other', 1, 0, 0, -1, 0, 0, 0, 'MOA', 'SFP', '1/4')`,
        `('Other', 1, 0, 0, 0, 0, 0, 0, 'MIL', 'SFP', '1/4')`,
        `('Other', 1, 0, 0, 0, 0, 0, 0, 'MOA', '', '1/4')`,
      ]) {
        await runner.query('SAVEPOINT invalid_check');
        await expect(insert(invalid)).rejects.toThrow();
        await runner.query('ROLLBACK TO SAVEPOINT invalid_check');
      }
      await migration.down(runner);
      await insert(`('Legacy', NULL, 0, 0, 0, 0, 0, 0, 'MOA', '', '1/4')`);
      expect(
        await runner.query('SELECT count(*)::int AS count FROM optic'),
      ).toEqual([{ count: 3 }]);
    });

    it.each([
      [`('A', NULL, 0, 0, 0, 0, 0, 0, 'MOA', 'SFP', '1/4')`, 'invalid'],
      [`('A', 1, 0, 0, 0, 0, 0, 0, 'MOA', '', '1/4')`, 'invalid'],
      [
        `('A', 1, 0, 0, 0, 0, 0, 0, 'MOA', 'SFP', '1/4'), (' a ', 1, 0, 0, 0, 0, 0, 0, 'MOA', 'SFP', '1/4')`,
        'duplicate optic identities',
      ],
    ])('refuses legacy rows %s', async (values, message) => {
      await insert(values);
      await runner.query('SAVEPOINT migration_check');
      await expect(migration.up(runner)).rejects.toThrow(message);
      await runner.query('ROLLBACK TO SAVEPOINT migration_check');
    });
  },
);

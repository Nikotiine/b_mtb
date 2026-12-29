import { DataSource, type QueryRunner } from 'typeorm';
import { ZeroingDistance1802000000000 } from './1802000000000-ZeroingDistance.js';

const databaseUrl = process.env.ZEROING_TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)(
  'zeroing distance migration with PostgreSQL',
  () => {
    let source: DataSource;
    let runner: QueryRunner;
    const migration = new ZeroingDistance1802000000000();

    beforeAll(async () => {
      source = new DataSource({ type: 'postgres', url: databaseUrl });
      await source.initialize();
      runner = source.createQueryRunner();
      await runner.connect();
      await runner.query('CREATE TEMP TABLE "user_setup" (id integer)');
      await runner.query('CREATE TEMP TABLE "shooting_practice" (id integer)');
    });

    afterAll(async () => {
      await runner?.release();
      await source?.destroy();
    });

    it('refuses existing sessions, then applies and reverts the schema safely', async () => {
      await runner.query('INSERT INTO "shooting_practice" (id) VALUES (1)');
      await expect(migration.up(runner)).rejects.toThrow('anciennes seances');
      await runner.query('DELETE FROM "shooting_practice"');
      await migration.up(runner);
      await runner.query('INSERT INTO "user_setup" (id) VALUES (1)');
      expect(
        await runner.query('SELECT "zeroingDistance" FROM "user_setup"'),
      ).toEqual([{ zeroingDistance: 50 }]);
      await runner.query(
        'INSERT INTO "shooting_practice" (id, "zeroingDistance") VALUES (2, 100)',
      );
      await expect(
        runner.query(
          'INSERT INTO "shooting_practice" (id, "zeroingDistance") VALUES (3, 0)',
        ),
      ).rejects.toThrow();
      await migration.down(runner);
      const columns = await runner.query(`
      SELECT attname FROM pg_attribute
      WHERE attrelid = 'pg_temp.shooting_practice'::regclass
        AND attname = 'zeroingDistance' AND NOT attisdropped
    `);
      expect(columns).toEqual([]);
    });
  },
);

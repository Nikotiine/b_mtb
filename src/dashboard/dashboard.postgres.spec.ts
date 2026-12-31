import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { DataSource, type QueryRunner, type Repository } from 'typeorm';
import { DashboardService } from './dashboard.service.js';
import type { ShootingPractice } from '../database/entity/shooting-practice.entity.js';

const databaseUrl = process.env.DASHBOARD_TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)('DashboardService PostgreSQL', () => {
  let connection: DataSource;
  let runner: QueryRunner;
  let service: DashboardService;

  beforeAll(async () => {
    connection = await new DataSource({
      type: 'postgres',
      url: databaseUrl,
    }).initialize();
    runner = connection.createQueryRunner();
    await runner.connect();
    await runner.query(`
      CREATE TEMP TABLE factory (id integer PRIMARY KEY, name text);
      CREATE TEMP TABLE caliber (id integer PRIMARY KEY, name text);
      CREATE TEMP TABLE ammunition (id integer PRIMARY KEY, name text, weight integer, "factoryId" integer, "caliberId" integer);
      CREATE TEMP TABLE weapon (id integer PRIMARY KEY, name text, "factoryId" integer);
      CREATE TEMP TABLE optic (id integer PRIMARY KEY, name text);
      CREATE TEMP TABLE user_setup (id integer PRIMARY KEY, "userSubId" text, "weaponId" integer, "opticId" integer, "deletedAt" timestamp);
      CREATE TEMP TABLE shooting_practice (id integer PRIMARY KEY, "userSubId" text, "userSetupId" integer, "ammunitionId" integer, "shootingAt" timestamp, "numberOfShots" integer, "standardDeviation" numeric, spread numeric, range text, "deletedAt" timestamp);
      CREATE TEMP TABLE ammunition_stock (id integer PRIMARY KEY, "userSubId" text, "ammunitionId" integer, "boxQuantity" integer, "boxPackaging" integer, "quantityOutOfBox" integer, "deletedAt" timestamp);
      INSERT INTO factory VALUES (1, 'Fab'), (2, 'Arme');
      INSERT INTO caliber VALUES (1, '.22'), (2, '9 mm');
      INSERT INTO ammunition VALUES (1, 'A', 40, 1, 1), (2, 'B', 120, 1, 2);
      INSERT INTO weapon VALUES (1, 'Modele', 2);
      INSERT INTO optic VALUES (1, 'Optique');
      INSERT INTO user_setup VALUES (1, 'alice', 1, 1, NULL), (2, 'alice', 1, 1, NULL), (3, 'bob', 1, 1, NULL);
      INSERT INTO shooting_practice VALUES
        (1, 'alice', 1, 1, '2026-10-10', 10, 1, 3, 'A', NULL),
        (2, 'alice', 1, 2, '2026-12-10', 9, 0, 4, 'A', NULL),
        (3, 'alice', 2, 1, '2026-12-12', 20, 2, 0, 'B', NULL),
        (4, 'bob', 3, 2, '2026-12-12', 99, 0.1, 0.1, 'B', NULL),
        (5, 'alice', 1, 1, '2027-01-01 12:00:00', 99, 0.1, 0.1, 'B', NULL),
        (6, 'alice', 1, 1, '2026-11-01', 99, 0.1, 0.1, 'B', now()),
        (7, 'alice', 3, 1, '2026-11-01', 99, 0.1, 0.1, 'B', NULL);
      INSERT INTO ammunition_stock VALUES
        (1, 'alice', 1, 2, 50, 5, NULL),
        (2, 'alice', 2, 1, 10, 1, NULL),
        (3, 'bob', 1, 1, 99, 0, NULL),
        (4, 'alice', 1, 1, 99, 0, now());
    `);
    service = new DashboardService({
      manager: runner.manager,
    } as Repository<ShootingPractice>);
  });

  afterAll(async () => {
    await runner?.release();
    await connection?.destroy();
  });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-15T12:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('calcule les classements, les mois vides et le stock sans fuite entre utilisateurs', async () => {
    const result = await service.getDashboard('alice', '3', 'UTC');
    expect(result.ammunition.map((item) => [item.id, item.count])).toEqual([
      [1, 30],
      [2, 9],
    ]);
    expect(result.ammunition.map((item) => item.name)).toEqual([
      '.22/Fab-A',
      '9 mm/Fab-B',
    ]);
    expect(result.setups.map((item) => [item.id, item.count])).toEqual([
      [1, 2],
      [2, 1],
    ]);
    expect(result.ranges.map((item) => [item.name, item.count])).toEqual([
      ['A', 2],
      ['B', 1],
    ]);
    expect(result.standardDeviations.map((item) => item.value)).toEqual([1, 2]);
    expect(result.spreads.map((item) => item.value)).toEqual([3, 4]);
    expect(result.standardDeviations.map((item) => item.name)).toEqual([
      '.22/Fab-A',
      '.22/Fab-A',
    ]);
    expect(result.spreads.map((item) => item.name)).toEqual([
      '.22/Fab-A',
      '9 mm/Fab-B',
    ]);
    expect(result.months.map((item) => [item.month, item.sessions])).toEqual([
      ['2026-10', 1],
      ['2026-11', 0],
      ['2026-12', 2],
    ]);
    expect(
      result.months[2]?.calibers.map((item) => [item.name, item.quantity]),
    ).toEqual([
      ['.22', 20],
      ['9 mm', 9],
    ]);
    expect(result.stock.map((item) => [item.name, item.quantity])).toEqual([
      ['.22', 105],
      ['9 mm', 11],
    ]);
    expect(result.stock[0]?.details).toEqual([
      {
        name: 'Fab/A',
        quantity: 105,
        packagings: [{ boxQuantity: 2, boxPackaging: 50, quantityOutOfBox: 5 }],
      },
    ]);
    const other = await service.getDashboard('bob', 'all', 'UTC');
    expect(other.months.map((item) => item.sessions)).toEqual([1]);
    expect(other.stock[0]?.quantity).toBe(99);
  });

  it('detaille le stock par marque et nom sans inclure les stocks supprimes ou autres utilisateurs', async () => {
    await runner.query(`
      INSERT INTO ammunition VALUES (4, 'C', 40, 1, 1), (5, 'A', 50, 1, 1), (6, 'A', 60, 1, 1);
      INSERT INTO ammunition_stock VALUES
        (20, 'alice', 4, 1, 20, 0, NULL),
        (21, 'alice', 5, 1, 10, 0, NULL),
        (22, 'bob', 4, 1, 900, 0, NULL),
        (23, 'alice', 4, 1, 900, 0, now()),
        (24, 'alice', 6, 2, 50, 1, NULL);
    `);
    try {
      const result = await service.getDashboard('alice', '3', 'UTC');
      expect(result.stock[0]).toEqual({
        id: 1,
        name: '.22',
        quantity: 236,
        details: [
          {
            name: 'Fab/A',
            quantity: 216,
            packagings: [
              { boxQuantity: 1, boxPackaging: 10, quantityOutOfBox: 0 },
              { boxQuantity: 4, boxPackaging: 50, quantityOutOfBox: 6 },
            ],
          },
          {
            name: 'Fab/C',
            quantity: 20,
            packagings: [
              { boxQuantity: 1, boxPackaging: 20, quantityOutOfBox: 0 },
            ],
          },
        ],
      });
    } finally {
      await runner.query(
        'DELETE FROM ammunition_stock WHERE id IN (20, 21, 22, 23, 24)',
      );
      await runner.query('DELETE FROM ammunition WHERE id IN (4, 5, 6)');
    }
  });

  it('classe les munitions selon les tirs plutot que le nombre de seances', async () => {
    await runner.query(`
      INSERT INTO shooting_practice VALUES
        (20, 'alice', 1, 2, '2026-12-10', 50, 0, 0, 'A', NULL),
        (21, 'alice', 1, 1, '2026-12-10', 0, 0, 0, 'A', NULL);
    `);
    try {
      const result = await service.getDashboard('alice', '3', 'UTC');
      expect(result.ammunition.map((item) => [item.id, item.count])).toEqual([
        [2, 59],
        [1, 30],
      ]);
    } finally {
      await runner.query('DELETE FROM shooting_practice WHERE id IN (20, 21)');
    }
  });

  it('remplit les mois calendaires en traversant une annee bissextile', async () => {
    vi.setSystemTime(new Date('2024-03-15T12:00:00Z'));
    const result = await service.getDashboard('alice', '3', 'UTC');
    expect(result.months.map((item) => item.month)).toEqual([
      '2024-01',
      '2024-02',
      '2024-03',
    ]);
    expect(result.months.every((item) => item.sessions === 0)).toBe(true);
    expect(result.stock[0]?.quantity).toBe(105);
  });

  it('classe une seance selon le mois du fuseau utilisateur', async () => {
    vi.setSystemTime(new Date('2026-04-15T12:00:00Z'));
    await runner.query(
      `INSERT INTO shooting_practice VALUES
      (8, 'alice', 1, 1, '2026-03-31 22:30:00+00'::timestamptz AT TIME ZONE $1, 7, 0, 0, 'A', NULL)`,
      [Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'],
    );
    const utc = await service.getDashboard('alice', '3', 'UTC');
    const paris = await service.getDashboard('alice', '3', 'Europe/Paris');
    expect(utc.months.map((item) => item.sessions)).toEqual([0, 1, 0]);
    expect(paris.months.map((item) => item.sessions)).toEqual([0, 0, 1]);
  });

  it('conserve les seances et stocks dont le calibre est absent', async () => {
    await runner.query(`
      INSERT INTO ammunition VALUES (3, 'Sans calibre', 40, 1, NULL);
      INSERT INTO shooting_practice VALUES (9, 'alice', 1, 3, '2026-12-10', 5, 0, 0, 'A', NULL);
      INSERT INTO ammunition_stock VALUES (5, 'alice', 3, 1, 20, 0, NULL);
    `);
    const result = await service.getDashboard('alice', '3', 'UTC');
    expect(result.months[2]?.sessions).toBe(3);
    expect(result.months[2]?.calibers).toContainEqual({
      id: 0,
      name: '',
      quantity: 5,
    });
    expect(result.stock).toContainEqual({
      id: 0,
      name: '',
      quantity: 20,
      details: [
        {
          name: 'Fab/Sans calibre',
          quantity: 20,
          packagings: [
            { boxQuantity: 1, boxPackaging: 20, quantityOutOfBox: 0 },
          ],
        },
      ],
    });
    expect(result.ammunition.find((item) => item.id === 3)?.name).toBe(
      'Fab-Sans calibre',
    );
  });
});

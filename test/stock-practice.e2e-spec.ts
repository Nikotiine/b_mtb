import { BadRequestException, ConflictException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Ammunition } from '../src/database/entity/ammunition.entity.js';
import { AmmunitionStock } from '../src/database/entity/ammuinition-stock.entity.js';
import { Caliber } from '../src/database/entity/caliber.entity.js';
import { Factory } from '../src/database/entity/factory.entity.js';
import { Optic } from '../src/database/entity/optic.entity.js';
import { ShootingPractice } from '../src/database/entity/shooting-practice.entity.js';
import { ShootingShot } from '../src/database/entity/shooting-shot.entity.js';
import { UserSetup } from '../src/database/entity/user-setup.entity.js';
import { Weapon } from '../src/database/entity/weapon.entity.js';
import { Version1796768282158 } from '../src/database/migrations/1796768282158-Version.js';
import { Version1797668182072 } from '../src/database/migrations/1797668182072-Version.js';
import { Version1798112333013 } from '../src/database/migrations/1798112333013-Version.js';
import { Version1798117137095 } from '../src/database/migrations/1798117137095-Version.js';
import { Version1799000000000 } from '../src/database/migrations/1799000000000-Version.js';
import { Version1800000000000 } from '../src/database/migrations/1800000000000-Version.js';
import { SessionStock1801000000000 } from '../src/database/migrations/1801000000000-SessionStock.js';
import { ZeroingDistance1802000000000 } from '../src/database/migrations/1802000000000-ZeroingDistance.js';
import { ShootingShots1804000000000 } from '../src/database/migrations/1804000000000-ShootingShots.js';
import { ShootingPracticeService } from '../src/shooting-practice/shooting-practice.service.js';
import { AmmunitionStockService } from '../src/ammunition-stock/ammunition-stock.service.js';
import { UserSetupService } from '../src/user-setup/user-setup.service.js';
import type { ShootingPracticeCreateDto } from '../src/shooting-practice/dto/shootingPracticeCreate.dto.js';
import type { ShootingPracticeTableDto } from '../src/shooting-practice/dto/ShootingPracticeTable.dto.js';

describe.skipIf(!process.env.STOCK_TEST_DATABASE_URL)(
  'stock and practice PostgreSQL',
  () => {
    let db: DataSource;
    let practiceService: ShootingPracticeService;
    let stockService: AmmunitionStockService;
    let setupService: UserSetupService;
    let stockId: number;
    let setupId: number;
    let ammunitionId: number;

    beforeAll(async () => {
      db = new DataSource({
        type: 'postgres',
        url: process.env.STOCK_TEST_DATABASE_URL,
        entities: [
          Ammunition,
          AmmunitionStock,
          Caliber,
          Factory,
          Optic,
          ShootingPractice,
          ShootingShot,
          UserSetup,
          Weapon,
        ],
        migrations: [
          Version1796768282158,
          Version1797668182072,
          Version1798112333013,
          Version1798117137095,
          Version1799000000000,
          Version1800000000000,
          SessionStock1801000000000,
          ZeroingDistance1802000000000,
          ShootingShots1804000000000,
        ],
      });
      await db.initialize();
      await db.runMigrations();
      await db.query(`INSERT INTO factory (name) VALUES ('Factory')`);
      await db.query(
        `INSERT INTO caliber (name, reference) VALUES ('Caliber', 'C')`,
      );
      await db.query(
        `INSERT INTO weapon (name, "barrelLength", strips, "factoryId", "caliberId") VALUES ('Weapon', 20, '1/10', 1, 1)`,
      );
      await db.query(
        `INSERT INTO optic (name, "minZoom", "maxZoom", "bodyDiameter", "lensDiameter", "maxElevation", "maxDrift", "opticUnit", "focalPlan", "clickValue", "factoryId") VALUES ('Optic', 1, 2, 1, 1, 1, 1, 'MOA', 'FFP', '1', 1)`,
      );
      const [setup] = await db.query(
        `INSERT INTO user_setup ("userSubId", "weaponId", "opticId") VALUES ('owner', 1, 1) RETURNING id`,
      );
      const [ammo] = await db.query(
        `INSERT INTO ammunition (name, "initialSpeed", weight, "ballisticCoefficient", "factoryId", "caliberId") VALUES ('Ammo', 300, 40, 0.123, 1, 1) RETURNING id`,
      );
      const [stock] = await db.query(
        `INSERT INTO ammunition_stock ("boxQuantity", "boxPackaging", "quantityOutOfBox", "userSubId", "ammunitionId") VALUES (2, 50, 0, 'owner', $1) RETURNING id`,
        [ammo.id],
      );
      setupId = setup.id;
      ammunitionId = ammo.id;
      stockId = stock.id;
      practiceService = new ShootingPracticeService(
        db.getRepository(ShootingPractice),
      );
      stockService = new AmmunitionStockService(
        db.getRepository(AmmunitionStock),
      );
      setupService = new UserSetupService(db.getRepository(UserSetup));
    });

    afterAll(async () => {
      if (db?.isInitialized) await db.destroy();
    });

    function session(shots: number, stock = true): ShootingPracticeCreateDto {
      return {
        shootingAt: new Date('2026-01-01T10:00:00Z'),
        distance: 100,
        zeroingDistance: 50,
        range: 'Stand',
        temperature: 20,
        humidity: 60,
        windSpeed: 0,
        windDirection: 'N',
        pressure: 1013,
        notes: '',
        numberOfShots: shots,
        ammunition: { id: ammunitionId },
        userSetupId: setupId,
        elevationCorrection: 0,
        driftCorrection: 0,
        standardDeviation: 0,
        spread: 0,
        minAmmoSpeed: 0,
        maxAmmoSpeed: 0,
        ...(stock ? { stockId, stockBoxes: 0, stockLoose: shots } : {}),
      } as ShootingPracticeCreateDto;
    }

    it('creates, adjusts and restores a linked session atomically', async () => {
      const original = (await stockService.findAll('owner'))[0]!;
      await expect(
        stockService.create(
          {
            ammunition: original.ammunition,
            boxQuantity: 1,
            boxPackaging: 50,
            quantityOutOfBox: 0,
          },
          'owner',
        ),
      ).rejects.toBeInstanceOf(ConflictException);
      await expect(
        stockService.findPractices('other', { practiceId: stockId }),
      ).rejects.toThrow();
      const created = await practiceService.create(session(10), 'owner');
      let stock = await db
        .getRepository(AmmunitionStock)
        .findOneByOrFail({ id: stockId });
      expect(stock).toMatchObject({
        boxQuantity: 1,
        quantityOutOfBox: 40,
        version: 2,
      });
      await expect(
        stockService.update(stockId, { ...original, boxQuantity: 5 }, 'owner'),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(
        (await stockService.findPractices('owner', { practiceId: stockId }))
          .data,
      ).toEqual([
        expect.objectContaining({
          id: created.id,
          numberOfShots: 10,
          range: 'Stand',
          setup: 'Factory / Weapon / Optic',
        }),
      ]);
      await expect(
        stockService.delete(stockId, 'owner'),
      ).rejects.toBeInstanceOf(ConflictException);
      const row = {
        ...session(15),
        id: created.id,
        version: 1,
        ammunition: 'Factory-Ammo',
        shootingAt: new Date('2026-01-01T10:00:00Z'),
      } as unknown as ShootingPracticeTableDto;
      await practiceService.update(created.id, row, 'owner');
      stock = await db
        .getRepository(AmmunitionStock)
        .findOneByOrFail({ id: stockId });
      expect(stock).toMatchObject({
        boxQuantity: 1,
        quantityOutOfBox: 35,
        version: 3,
      });
      await expect(
        practiceService.update(created.id, row, 'owner'),
      ).rejects.toBeInstanceOf(ConflictException);
      const updated = await practiceService.update(
        created.id,
        { ...row, version: 2, numberOfShots: 5 },
        'owner',
      );
      expect(updated.version).toBe(3);
      await expect(
        practiceService.delete(created.id, 'owner'),
      ).rejects.toBeInstanceOf(BadRequestException);
      await practiceService.delete(created.id, 'owner', true);
      stock = await db
        .getRepository(AmmunitionStock)
        .findOneByOrFail({ id: stockId });
      expect(stock).toMatchObject({ boxQuantity: 1, quantityOutOfBox: 50 });
      expect(
        (await stockService.findPractices('owner', { practiceId: stockId }))
          .data,
      ).toEqual([]);
    });

    it('does not debit outside-stock sessions and rejects concurrent overdraw', async () => {
      const outside = await practiceService.create(session(5, false), 'owner');
      await practiceService.delete(outside.id, 'owner');
      const [otherSetup] = await db.query(
        `INSERT INTO user_setup ("userSubId", "weaponId", "opticId") VALUES ('owner', 1, 1) RETURNING id`,
      );
      const results = await Promise.allSettled([
        practiceService.create(session(60), 'owner'),
        practiceService.create(
          { ...session(60), userSetupId: otherSetup.id },
          'owner',
        ),
      ]);
      expect(
        results.filter((result) => result.status === 'fulfilled'),
      ).toHaveLength(1);
      expect(
        results.filter((result) => result.status === 'rejected'),
      ).toHaveLength(1);
      const stock = await db
        .getRepository(AmmunitionStock)
        .findOneByOrFail({ id: stockId });
      expect(
        stock.boxQuantity * stock.boxPackaging + stock.quantityOutOfBox,
      ).toBe(40);
      const runner = db.createQueryRunner();
      await expect(
        new SessionStock1801000000000().down(runner),
      ).rejects.toThrow('Retour impossible');
      await runner.release();
      const [linked] = (
        await stockService.findPractices('owner', { practiceId: stockId })
      ).data;
      await practiceService.delete(linked!.id, 'owner', false);
      const afterDelete = await db
        .getRepository(AmmunitionStock)
        .findOneByOrFail({ id: stockId });
      expect(
        afterDelete.boxQuantity * afterDelete.boxPackaging +
          afterDelete.quantityOutOfBox,
      ).toBe(40);
    });

    it('records a partially used box and restores only the shots fired', async () => {
      const [setup] = await db.query(
        `INSERT INTO user_setup ("userSubId", "weaponId", "opticId") VALUES ('partial-owner', 1, 1) RETURNING id`,
      );
      const [stock] = await db.query(
        `INSERT INTO ammunition_stock ("boxQuantity", "boxPackaging", "quantityOutOfBox", "userSubId", "ammunitionId")
         VALUES (6, 50, 10, 'partial-owner', $1) RETURNING id`,
        [ammunitionId],
      );
      const input = {
        ...session(30),
        userSetupId: setup.id,
        stockId: stock.id,
        stockBoxes: 1,
        stockLoose: 0,
      };
      await expect(
        practiceService.create(
          { ...input, numberOfShots: 51 },
          'partial-owner',
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        practiceService.create({ ...input, stockLoose: 31 }, 'partial-owner'),
      ).rejects.toBeInstanceOf(BadRequestException);
      const created = await practiceService.create(input, 'partial-owner');
      expect(
        await db
          .getRepository(AmmunitionStock)
          .findOneByOrFail({ id: stock.id }),
      ).toMatchObject({ boxQuantity: 5, quantityOutOfBox: 30 });
      await practiceService.delete(created.id, 'partial-owner', true);
      expect(
        await db
          .getRepository(AmmunitionStock)
          .findOneByOrFail({ id: stock.id }),
      ).toMatchObject({ boxQuantity: 5, quantityOutOfBox: 60 });
    });

    it('refuses migration when duplicate stock rows already exist', async () => {
      await db.undoLastMigration();
      await db.undoLastMigration();
      await db.undoLastMigration();
      const [duplicate] = await db.query(
        `INSERT INTO ammunition_stock ("boxQuantity", "boxPackaging", "quantityOutOfBox", "userSubId", "ammunitionId")
       VALUES (1, 50, 0, 'owner', $1) RETURNING id`,
        [ammunitionId],
      );
      await expect(db.runMigrations()).rejects.toThrow(
        'Des lignes de stock en double existent',
      );
      await db.query(`DELETE FROM ammunition_stock WHERE id = $1`, [
        duplicate.id,
      ]);
      await db.runMigrations();
    });

    it('preserves session distances when the setup changes and during edits', async () => {
      await setupService.updateZeroingDistance(setupId, 'owner', 100);
      const first = await practiceService.create(
        Object.assign(session(1, false), { zeroingDistance: 50 }),
        'owner',
      );
      await setupService.updateZeroingDistance(setupId, 'owner', 200);
      const second = await practiceService.create(
        Object.assign(session(1, false), { zeroingDistance: 200 }),
        'owner',
      );
      const detail = await setupService.findById(setupId, 'owner');
      expect(detail.zeroingDistance).toBe(200);
      expect(detail.shootingHPractice).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: first.id, zeroingDistance: 50 }),
          expect.objectContaining({ id: second.id, zeroingDistance: 200 }),
        ]),
      );
      await practiceService.update(
        first.id,
        Object.assign(session(1, false), {
          id: first.id,
          version: 1,
          ammunition: 'Factory-Ammo',
          zeroingDistance: 999,
        }) as unknown as ShootingPracticeTableDto,
        'owner',
      );
      expect(
        (await setupService.findById(setupId, 'owner')).shootingHPractice,
      ).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: first.id, zeroingDistance: 50 }),
        ]),
      );
      await practiceService.delete(first.id, 'owner');
      await practiceService.delete(second.id, 'owner');
    });

    it('counts and reads chronograph shots only for the owner', async () => {
      const created = await practiceService.create(session(2, false), 'owner');
      const shot = (number: number, speed: number) => ({
        shootingPracticeId: created.id,
        number,
        speed,
        deviation: 0,
        time: '',
        cleanBore: '',
        coldBore: '',
        note: '',
      });
      await db.getRepository(ShootingShot).insert([shot(2, 317), shot(1, 303)]);
      const detail = await setupService.findById(setupId, 'owner');
      expect(detail.shootingHPractice).toContainEqual(
        expect.objectContaining({ id: created.id, shotCount: 2 }),
      );
      expect(
        (await practiceService.findShots(created.id, 'owner')).map(
          (s) => s.number,
        ),
      ).toEqual([1, 2]);
      await expect(
        practiceService.findShots(created.id, 'other'),
      ).rejects.toThrow();
      await practiceService.delete(created.id, 'owner');
    });
  },
);

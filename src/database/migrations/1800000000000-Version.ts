import { MigrationInterface, QueryRunner } from 'typeorm';

export class Version1800000000000 implements MigrationInterface {
  name = 'Version1800000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM "ammunition"
          WHERE "factoryId" IS NULL OR "initialSpeed" <= 0 OR "weight" <= 0
             OR "ballisticCoefficient" <= 0
             OR "ballisticCoefficient" <> trunc("ballisticCoefficient", 3)
             OR "ballisticCoefficient" > 9999999.999
        ) THEN
          RAISE EXCEPTION 'Cannot migrate ammunition with invalid references or numeric values';
        END IF;
        IF EXISTS (
          SELECT 1 FROM "ammunition"
          GROUP BY "factoryId", lower(btrim("name")), "initialSpeed"
          HAVING count(*) > 1
        ) THEN
          RAISE EXCEPTION 'Cannot migrate duplicate ammunition identities';
        END IF;
      END $$
    `);
    await queryRunner.query(`
      ALTER TABLE "ammunition"
        DROP CONSTRAINT "UQ_0297726227547f8778b5d149d31",
        ALTER COLUMN "factoryId" SET NOT NULL,
        ALTER COLUMN "initialSpeed" TYPE numeric(11,1) USING "initialSpeed"::numeric,
        ALTER COLUMN "ballisticCoefficient" TYPE numeric(10,3) USING "ballisticCoefficient"::numeric,
        ADD CONSTRAINT "CHK_ammunition_initial_speed" CHECK ("initialSpeed" > 0),
        ADD CONSTRAINT "CHK_ammunition_weight" CHECK ("weight" > 0),
        ADD CONSTRAINT "CHK_ammunition_ballistic_coefficient" CHECK ("ballisticCoefficient" > 0)
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_ammunition_identity"
      ON "ammunition" ("factoryId", lower(btrim("name")), "initialSpeed")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM "ammunition"
          WHERE "initialSpeed" <> trunc("initialSpeed")
             OR "initialSpeed" > 2147483647
             OR "ballisticCoefficient" > 999999.9999
        ) THEN
          RAISE EXCEPTION 'Cannot revert fractional or out of range numeric values without data loss';
        END IF;
        IF EXISTS (
          SELECT 1 FROM "ammunition"
          WHERE "factoryId" IS NOT NULL AND "caliberId" IS NOT NULL
          GROUP BY "name", "caliberId", "factoryId"
          HAVING count(*) > 1
        ) THEN
          RAISE EXCEPTION 'Cannot restore previous ammunition uniqueness';
        END IF;
      END $$
    `);
    await queryRunner.query(`DROP INDEX "UQ_ammunition_identity"`);
    await queryRunner.query(`
      ALTER TABLE "ammunition"
        DROP CONSTRAINT "CHK_ammunition_initial_speed",
        DROP CONSTRAINT "CHK_ammunition_weight",
        DROP CONSTRAINT "CHK_ammunition_ballistic_coefficient",
        ALTER COLUMN "factoryId" DROP NOT NULL,
        ALTER COLUMN "initialSpeed" TYPE integer USING "initialSpeed"::integer,
        ALTER COLUMN "ballisticCoefficient" TYPE numeric(10,4) USING "ballisticCoefficient"::numeric,
        ADD CONSTRAINT "UQ_0297726227547f8778b5d149d31" UNIQUE ("name", "caliberId", "factoryId")
    `);
  }
}

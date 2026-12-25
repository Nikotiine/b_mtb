import { MigrationInterface, QueryRunner } from 'typeorm';

export class Version1799000000000 implements MigrationInterface {
  name = 'Version1799000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM "weapon"
          WHERE "factoryId" IS NULL OR "caliberId" IS NULL
             OR "barrelLength" <= 0 OR "barrelLength" > 99999999
        ) THEN
          RAISE EXCEPTION 'Cannot migrate weapons with missing references or invalid barrel length';
        END IF;
        IF EXISTS (
          SELECT 1 FROM "weapon"
          GROUP BY "factoryId", "caliberId", lower(btrim("name")), "barrelLength"
          HAVING count(*) > 1
        ) THEN
          RAISE EXCEPTION 'Cannot migrate duplicate weapon identities';
        END IF;
      END $$
    `);
    await queryRunner.query(`
      ALTER TABLE "weapon"
        ALTER COLUMN "barrelLength" TYPE numeric(10,2) USING "barrelLength"::numeric,
        ALTER COLUMN "factoryId" SET NOT NULL,
        ALTER COLUMN "caliberId" SET NOT NULL,
        ADD CONSTRAINT "CHK_weapon_barrel_length" CHECK ("barrelLength" > 0)
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_weapon_identity"
      ON "weapon" ("factoryId", "caliberId", lower(btrim("name")), "barrelLength")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM "weapon"
          WHERE "barrelLength" <> trunc("barrelLength")
             OR "barrelLength" > 2147483647
             OR "barrelLength" < -2147483648
        ) THEN
          RAISE EXCEPTION 'Cannot revert fractional or out of range barrel lengths without data loss';
        END IF;
      END $$
    `);
    await queryRunner.query(`DROP INDEX "UQ_weapon_identity"`);
    await queryRunner.query(`
      ALTER TABLE "weapon"
        DROP CONSTRAINT "CHK_weapon_barrel_length",
        ALTER COLUMN "factoryId" DROP NOT NULL,
        ALTER COLUMN "caliberId" DROP NOT NULL,
        ALTER COLUMN "barrelLength" TYPE integer USING "barrelLength"::integer
    `);
  }
}

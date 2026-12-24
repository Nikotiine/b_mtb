import { MigrationInterface, QueryRunner } from 'typeorm';

export class Version1798112333013 implements MigrationInterface {
  name = 'Version1798112333013';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "shooting_practice"
        ALTER COLUMN "temperature" TYPE numeric(10,2) USING "temperature"::numeric,
        ALTER COLUMN "windSpeed" TYPE numeric(10,2) USING "windSpeed"::numeric,
        ALTER COLUMN "pressure" TYPE numeric(10,2) USING ROUND("pressure", 2)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM "shooting_practice"
          WHERE "temperature" <> TRUNC("temperature")
             OR "windSpeed" <> TRUNC("windSpeed")
        ) THEN
          RAISE EXCEPTION 'Cannot revert fractional temperature or wind speed without data loss';
        END IF;
      END $$
    `);
    await queryRunner.query(`
      ALTER TABLE "shooting_practice"
        ALTER COLUMN "pressure" TYPE numeric(10,4),
        ALTER COLUMN "windSpeed" TYPE integer USING "windSpeed"::integer,
        ALTER COLUMN "temperature" TYPE integer USING "temperature"::integer
    `);
  }
}

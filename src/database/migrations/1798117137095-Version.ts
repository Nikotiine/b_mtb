import { MigrationInterface, QueryRunner } from 'typeorm';

export class Version1798117137095 implements MigrationInterface {
  name = 'Version1798117137095';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM "shooting_practice" WHERE "numberOfShots" < 0 AND "deletedAt" IS NULL) THEN
          RAISE EXCEPTION 'Cannot initialize shot counters with negative session counts';
        END IF;
      END $$
    `);
    await queryRunner.query(
      `ALTER TABLE "user_setup" ADD "shotsAdjustment" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_setup" ADD CONSTRAINT "CHK_user_setup_shots_adjustment" CHECK ("shotsAdjustment" >= 0)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM "user_setup" WHERE "shotsAdjustment" <> 0) THEN
          RAISE EXCEPTION 'Cannot remove nonzero shot adjustments without data loss';
        END IF;
      END $$
    `);
    await queryRunner.query(
      `ALTER TABLE "user_setup" DROP CONSTRAINT "CHK_user_setup_shots_adjustment"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_setup" DROP COLUMN "shotsAdjustment"`,
    );
  }
}

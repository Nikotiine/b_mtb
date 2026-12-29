import { MigrationInterface, QueryRunner } from 'typeorm';

export class ZeroingDistance1802000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$ BEGIN
        IF EXISTS (SELECT 1 FROM "shooting_practice") THEN
          RAISE EXCEPTION 'Les anciennes seances doivent etre supprimees avant cette migration';
        END IF;
      END $$;
    `);
    await queryRunner.query(
      `ALTER TABLE "user_setup" ADD "zeroingDistance" integer NOT NULL DEFAULT 50`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_setup" ADD CONSTRAINT "CHK_user_setup_zeroing_distance" CHECK ("zeroingDistance" > 0)`,
    );
    await queryRunner.query(
      `ALTER TABLE "shooting_practice" ADD "zeroingDistance" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "shooting_practice" ADD CONSTRAINT "CHK_practice_zeroing_distance" CHECK ("zeroingDistance" > 0)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "shooting_practice" DROP CONSTRAINT "CHK_practice_zeroing_distance"`,
    );
    await queryRunner.query(
      `ALTER TABLE "shooting_practice" DROP COLUMN "zeroingDistance"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_setup" DROP CONSTRAINT "CHK_user_setup_zeroing_distance"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_setup" DROP COLUMN "zeroingDistance"`,
    );
  }
}

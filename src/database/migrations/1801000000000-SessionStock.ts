import { MigrationInterface, QueryRunner } from 'typeorm';

export class SessionStock1801000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$ BEGIN
        IF EXISTS (SELECT 1 FROM ammunition_stock WHERE "ammunitionId" IS NULL) THEN
          RAISE EXCEPTION 'Des lignes de stock sont sans munition';
        END IF;
        IF EXISTS (
          SELECT 1 FROM ammunition_stock WHERE "deletedAt" IS NULL
          GROUP BY "userSubId", "ammunitionId" HAVING COUNT(*) > 1
        ) THEN
          RAISE EXCEPTION 'Des lignes de stock en double existent';
        END IF;
      END $$;
    `);
    await queryRunner.query(
      `ALTER TABLE "ammunition_stock" ALTER COLUMN "ammunitionId" SET NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_stock_user_ammunition" ON "ammunition_stock" ("userSubId", "ammunitionId") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "ammunition_stock" ADD "version" integer NOT NULL DEFAULT 1`,
    );
    await queryRunner.query(
      `ALTER TABLE "shooting_practice" ADD "stockId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "shooting_practice" ADD "stockConsumed" integer NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE "shooting_practice" ADD "version" integer NOT NULL DEFAULT 1`,
    );
    await queryRunner.query(
      `ALTER TABLE "shooting_practice" ADD CONSTRAINT "FK_practice_stock" FOREIGN KEY ("stockId") REFERENCES "ammunition_stock"("id") ON DELETE RESTRICT`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$ BEGIN
        IF EXISTS (SELECT 1 FROM shooting_practice WHERE "stockId" IS NOT NULL) THEN
          RAISE EXCEPTION 'Retour impossible : des seances sont liees au stock';
        END IF;
      END $$;
    `);
    await queryRunner.query(
      `ALTER TABLE "shooting_practice" DROP CONSTRAINT "FK_practice_stock"`,
    );
    await queryRunner.query(
      `ALTER TABLE "shooting_practice" DROP COLUMN "version"`,
    );
    await queryRunner.query(
      `ALTER TABLE "shooting_practice" DROP COLUMN "stockConsumed"`,
    );
    await queryRunner.query(
      `ALTER TABLE "shooting_practice" DROP COLUMN "stockId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ammunition_stock" DROP COLUMN "version"`,
    );
    await queryRunner.query(`DROP INDEX "UQ_stock_user_ammunition"`);
    await queryRunner.query(
      `ALTER TABLE "ammunition_stock" ALTER COLUMN "ammunitionId" DROP NOT NULL`,
    );
  }
}

import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Durcit la table des optiques pour leur administration : fabricant
 * obligatoire, valeurs contrôlées, valeurs par défaut et identité unique.
 */
export class OpticAdmin1803000000000 implements MigrationInterface {
  name = 'OpticAdmin1803000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM "optic"
          WHERE "factoryId" IS NULL
             OR "minZoom" < 0 OR "maxZoom" < 0 OR "bodyDiameter" < 0
             OR "lensDiameter" < 0 OR "maxElevation" < 0 OR "maxDrift" < 0
             OR "minZoom" > "maxZoom"
             OR "opticUnit" NOT IN ('MOA', 'MRAD')
             OR "focalPlan" NOT IN ('SFP', 'FFP')
        ) THEN
          RAISE EXCEPTION 'Cannot migrate optics with invalid references or values';
        END IF;
        IF EXISTS (
          SELECT 1 FROM "optic"
          GROUP BY "factoryId", lower(btrim("name")), "minZoom", "maxZoom", "lensDiameter"
          HAVING count(*) > 1
        ) THEN
          RAISE EXCEPTION 'Cannot migrate duplicate optic identities';
        END IF;
      END $$
    `);
    await queryRunner.query(`
      ALTER TABLE "optic"
        ALTER COLUMN "factoryId" SET NOT NULL,
        ALTER COLUMN "minZoom" SET DEFAULT 0,
        ALTER COLUMN "maxZoom" SET DEFAULT 0,
        ALTER COLUMN "bodyDiameter" SET DEFAULT 0,
        ALTER COLUMN "lensDiameter" SET DEFAULT 0,
        ALTER COLUMN "maxElevation" SET DEFAULT 0,
        ALTER COLUMN "maxDrift" SET DEFAULT 0,
        ALTER COLUMN "opticUnit" SET DEFAULT 'MOA',
        ALTER COLUMN "focalPlan" SET DEFAULT 'SFP',
        ALTER COLUMN "clickValue" SET DEFAULT '1/4',
        ADD CONSTRAINT "CHK_optic_positive_values" CHECK ("minZoom" >= 0 AND "maxZoom" >= 0 AND "bodyDiameter" >= 0 AND "lensDiameter" >= 0 AND "maxElevation" >= 0 AND "maxDrift" >= 0),
        ADD CONSTRAINT "CHK_optic_zoom_range" CHECK ("minZoom" <= "maxZoom"),
        ADD CONSTRAINT "CHK_optic_unit" CHECK ("opticUnit" IN ('MOA', 'MRAD')),
        ADD CONSTRAINT "CHK_optic_focal_plan" CHECK ("focalPlan" IN ('SFP', 'FFP'))
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_optic_identity"
      ON "optic" ("factoryId", lower(btrim("name")), "minZoom", "maxZoom", "lensDiameter")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "UQ_optic_identity"`);
    await queryRunner.query(`
      ALTER TABLE "optic"
        DROP CONSTRAINT "CHK_optic_positive_values",
        DROP CONSTRAINT "CHK_optic_zoom_range",
        DROP CONSTRAINT "CHK_optic_unit",
        DROP CONSTRAINT "CHK_optic_focal_plan",
        ALTER COLUMN "minZoom" DROP DEFAULT,
        ALTER COLUMN "maxZoom" DROP DEFAULT,
        ALTER COLUMN "bodyDiameter" DROP DEFAULT,
        ALTER COLUMN "lensDiameter" DROP DEFAULT,
        ALTER COLUMN "maxElevation" DROP DEFAULT,
        ALTER COLUMN "maxDrift" DROP DEFAULT,
        ALTER COLUMN "opticUnit" DROP DEFAULT,
        ALTER COLUMN "focalPlan" DROP DEFAULT,
        ALTER COLUMN "clickValue" DROP DEFAULT,
        ALTER COLUMN "factoryId" DROP NOT NULL
    `);
  }
}

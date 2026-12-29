import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Import du chronographe : tirs d'une séance, vitesse moyenne et statistiques
 * de vitesse décimales.
 */
export class ShootingShots1804000000000 implements MigrationInterface {
  name = 'ShootingShots1804000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "shooting_practice"
        ALTER COLUMN "standardDeviation" TYPE numeric(10,2),
        ALTER COLUMN "spread" TYPE numeric(10,2),
        ALTER COLUMN "minAmmoSpeed" TYPE numeric(10,2),
        ALTER COLUMN "maxAmmoSpeed" TYPE numeric(10,2),
        ADD "averageSpeed" numeric(10,2) NOT NULL DEFAULT '0'
    `);
    await queryRunner.query(
      `COMMENT ON COLUMN "shooting_practice"."averageSpeed" IS 'Vitesse moyenne'`,
    );
    await queryRunner.query(`
      CREATE TABLE "shooting_shot" (
        "id" SERIAL NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMP,
        "shootingPracticeId" integer NOT NULL,
        "number" integer NOT NULL,
        "speed" numeric(10,2) NOT NULL,
        "deviation" numeric(10,2) NOT NULL,
        "time" character varying NOT NULL DEFAULT '',
        "cleanBore" character varying NOT NULL DEFAULT '',
        "coldBore" character varying NOT NULL DEFAULT '',
        "note" character varying NOT NULL DEFAULT '',
        CONSTRAINT "UQ_shot_practice_number" UNIQUE ("shootingPracticeId", "number"),
        CONSTRAINT "PK_254a7c314c62076866243f0f412" PRIMARY KEY ("id"),
        CONSTRAINT "FK_d689751fcc0332ae78d98cb57a0" FOREIGN KEY ("shootingPracticeId")
          REFERENCES "shooting_practice"("id") ON DELETE CASCADE
      )
    `);
    for (const [column, comment] of [
      ['number', 'Numero du tir'],
      ['speed', 'Vitesse en m/s'],
      ['deviation', 'Ecart a la vitesse moyenne en m/s'],
      ['time', 'Heure du tir'],
      ['cleanBore', 'Ame nettoyee'],
      ['coldBore', 'Ame froide'],
      ['note', 'Notes de tir'],
    ]) {
      await queryRunner.query(
        `COMMENT ON COLUMN "shooting_shot"."${column}" IS '${comment}'`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "shooting_shot"`);
    await queryRunner.query(`
      ALTER TABLE "shooting_practice"
        DROP COLUMN "averageSpeed",
        ALTER COLUMN "standardDeviation" TYPE integer USING round("standardDeviation"),
        ALTER COLUMN "spread" TYPE integer USING round("spread"),
        ALTER COLUMN "minAmmoSpeed" TYPE integer USING round("minAmmoSpeed"),
        ALTER COLUMN "maxAmmoSpeed" TYPE integer USING round("maxAmmoSpeed")
    `);
  }
}

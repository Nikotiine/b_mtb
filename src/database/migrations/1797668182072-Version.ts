import { MigrationInterface, QueryRunner } from "typeorm";

export class Version1797668182072 implements MigrationInterface {
    name = 'Version1797668182072'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "shooting_practice" ADD "elevationCorrection" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`COMMENT ON COLUMN "shooting_practice"."elevationCorrection" IS 'Correction elevation'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ADD "driftCorrection" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`COMMENT ON COLUMN "shooting_practice"."driftCorrection" IS 'Correction derive'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ADD "standardDeviation" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`COMMENT ON COLUMN "shooting_practice"."standardDeviation" IS 'Ecart type'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ADD "spread" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ADD "minAmmoSpeed" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`COMMENT ON COLUMN "shooting_practice"."minAmmoSpeed" IS 'Vitesse mun mini'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ADD "maxAmmoSpeed" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`COMMENT ON COLUMN "shooting_practice"."maxAmmoSpeed" IS 'Vitesse mun maxi'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ALTER COLUMN "temperature" SET DEFAULT '20'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ALTER COLUMN "humidity" SET DEFAULT '60'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ALTER COLUMN "windSpeed" SET DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" DROP COLUMN "pressure"`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ADD "pressure" numeric(10,4) NOT NULL DEFAULT '1013'`);
        await queryRunner.query(`COMMENT ON COLUMN "shooting_practice"."pressure" IS 'Pression atmos'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ALTER COLUMN "numberOfShots" SET DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "ammunition_stock" ALTER COLUMN "boxPackaging" SET DEFAULT '50'`);
        await queryRunner.query(`ALTER TABLE "ammunition_stock" ALTER COLUMN "quantityOutOfBox" SET DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ammunition_stock" ALTER COLUMN "quantityOutOfBox" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "ammunition_stock" ALTER COLUMN "boxPackaging" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ALTER COLUMN "numberOfShots" DROP DEFAULT`);
        await queryRunner.query(`COMMENT ON COLUMN "shooting_practice"."pressure" IS 'Pression atmos'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" DROP COLUMN "pressure"`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ADD "pressure" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ALTER COLUMN "windSpeed" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ALTER COLUMN "humidity" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" ALTER COLUMN "temperature" DROP DEFAULT`);
        await queryRunner.query(`COMMENT ON COLUMN "shooting_practice"."maxAmmoSpeed" IS 'Vitesse mun maxi'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" DROP COLUMN "maxAmmoSpeed"`);
        await queryRunner.query(`COMMENT ON COLUMN "shooting_practice"."minAmmoSpeed" IS 'Vitesse mun mini'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" DROP COLUMN "minAmmoSpeed"`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" DROP COLUMN "spread"`);
        await queryRunner.query(`COMMENT ON COLUMN "shooting_practice"."standardDeviation" IS 'Ecart type'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" DROP COLUMN "standardDeviation"`);
        await queryRunner.query(`COMMENT ON COLUMN "shooting_practice"."driftCorrection" IS 'Correction derive'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" DROP COLUMN "driftCorrection"`);
        await queryRunner.query(`COMMENT ON COLUMN "shooting_practice"."elevationCorrection" IS 'Correction elevation'`);
        await queryRunner.query(`ALTER TABLE "shooting_practice" DROP COLUMN "elevationCorrection"`);
    }

}

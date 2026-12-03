import { MigrationInterface, QueryRunner } from 'typeorm';

export class Version1795623756791 implements MigrationInterface {
  name = 'Version1795623756791';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "factory" ("id" SERIAL NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "name" character varying NOT NULL, CONSTRAINT "UQ_aa5d056bdebd2f62b83fcd9f018" UNIQUE ("name"), CONSTRAINT "PK_1372e5a7d114a3fa80736ba66bb" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "caliber" ("id" SERIAL NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "name" character varying NOT NULL, "reference" character varying NOT NULL, CONSTRAINT "UQ_8f2ee75c04b327c695c6d3cf142" UNIQUE ("name"), CONSTRAINT "PK_c227dcd697dc6864ed64c1222a3" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "ammunition" ("id" SERIAL NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "name" character varying NOT NULL, "description" character varying, "initialSpeed" integer NOT NULL, "factoryId" integer, "caliberId" integer, CONSTRAINT "UQ_0297726227547f8778b5d149d31" UNIQUE ("name", "caliberId", "factoryId"), CONSTRAINT "PK_f0b206270265705a6754eb92807" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "ammunition_stock" ("id" SERIAL NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "boxQuantity" integer NOT NULL, "boxPackaging" integer NOT NULL, "quantityOutOfBox" integer NOT NULL, "userSubId" character varying NOT NULL, "ammunitionId" integer, CONSTRAINT "PK_ffcd5104f51babd25641a22061a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "ammunition" ADD CONSTRAINT "FK_866bdda0d4d0cdacd2030b57aa4" FOREIGN KEY ("factoryId") REFERENCES "factory"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ammunition" ADD CONSTRAINT "FK_b917ed97f82507e37dd4aebf062" FOREIGN KEY ("caliberId") REFERENCES "caliber"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ammunition_stock" ADD CONSTRAINT "FK_95bd81e9668a6701e051a7be8e0" FOREIGN KEY ("ammunitionId") REFERENCES "ammunition"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "ammunition_stock" DROP CONSTRAINT "FK_95bd81e9668a6701e051a7be8e0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ammunition" DROP CONSTRAINT "FK_b917ed97f82507e37dd4aebf062"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ammunition" DROP CONSTRAINT "FK_866bdda0d4d0cdacd2030b57aa4"`,
    );
    await queryRunner.query(`DROP TABLE "ammunition_stock"`);
    await queryRunner.query(`DROP TABLE "ammunition"`);
    await queryRunner.query(`DROP TABLE "caliber"`);
    await queryRunner.query(`DROP TABLE "factory"`);
  }
}

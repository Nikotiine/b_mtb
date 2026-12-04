import { MigrationInterface, QueryRunner } from 'typeorm';

export class Version1796400415720 implements MigrationInterface {
  name = 'Version1796400415720';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "shooting_history" ("id" SERIAL NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "shootingAt" TIMESTAMP NOT NULL, "distance" integer NOT NULL, "range" character varying NOT NULL, "temperature" integer NOT NULL, "humidity" integer NOT NULL, "windSpeed" integer NOT NULL, "windDirection" character varying NOT NULL, "pressure" integer NOT NULL, "notes" character varying NOT NULL, "numberOfShots" integer NOT NULL, "userSetupId" integer, "ammunitionId" integer, CONSTRAINT "PK_4bc95cc92cd37294abcebfe111f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_setup" ("id" SERIAL NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "userSubId" character varying NOT NULL, "weaponId" integer, CONSTRAINT "PK_95b9b6d48fd5cc98ad393b5141c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "shooting_history" ADD CONSTRAINT "FK_6721e737ef5c8c8944c6dd7e170" FOREIGN KEY ("userSetupId") REFERENCES "user_setup"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "shooting_history" ADD CONSTRAINT "FK_bd40db2022edc6dbfdfefe2952a" FOREIGN KEY ("ammunitionId") REFERENCES "ammunition"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_setup" ADD CONSTRAINT "FK_2ac594e2696dd2edbf89d661796" FOREIGN KEY ("weaponId") REFERENCES "weapon"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_setup" DROP CONSTRAINT "FK_2ac594e2696dd2edbf89d661796"`,
    );
    await queryRunner.query(
      `ALTER TABLE "shooting_history" DROP CONSTRAINT "FK_bd40db2022edc6dbfdfefe2952a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "shooting_history" DROP CONSTRAINT "FK_6721e737ef5c8c8944c6dd7e170"`,
    );
    await queryRunner.query(`DROP TABLE "user_setup"`);
    await queryRunner.query(`DROP TABLE "shooting_history"`);
  }
}

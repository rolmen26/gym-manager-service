import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDisciplinesTable1780063900000 implements MigrationInterface {
  name = 'CreateDisciplinesTable1780063900000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."disciplines_status_enum" AS ENUM('active', 'inactive')`,
    );
    await queryRunner.query(
      `CREATE TABLE "disciplines" ("id" BIGSERIAL NOT NULL, "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "name" character varying(150) NOT NULL, "status" "public"."disciplines_status_enum" NOT NULL DEFAULT 'active', "ranks" text array NOT NULL DEFAULT '{}', CONSTRAINT "UQ_disciplines_uuid" UNIQUE ("uuid"), CONSTRAINT "UQ_disciplines_name" UNIQUE ("name"), CONSTRAINT "PK_disciplines" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "disciplines"`);
    await queryRunner.query(`DROP TYPE "public"."disciplines_status_enum"`);
  }
}

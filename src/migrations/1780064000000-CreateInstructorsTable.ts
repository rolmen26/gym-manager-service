import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateInstructorsTable1780064000000 implements MigrationInterface {
  name = 'CreateInstructorsTable1780064000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."instructors_status_enum" AS ENUM('active', 'inactive')`,
    );
    await queryRunner.query(
      `CREATE TABLE "instructors" ("id" BIGSERIAL NOT NULL, "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "name" character varying(150) NOT NULL, "specialty_uuids" uuid array NOT NULL DEFAULT '{}', "status" "public"."instructors_status_enum" NOT NULL DEFAULT 'active', "avatar_url" character varying, "gender" character varying(10), "phone" character varying(30), "birthday" date, "address" character varying(255), CONSTRAINT "UQ_instructors_uuid" UNIQUE ("uuid"), CONSTRAINT "PK_instructors" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "instructors"`);
    await queryRunner.query(`DROP TYPE "public"."instructors_status_enum"`);
  }
}

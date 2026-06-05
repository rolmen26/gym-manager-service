import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateScheduleTables1780064500000 implements MigrationInterface {
  name = 'CreateScheduleTables1780064500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."gym_classes_status_enum" AS ENUM('active', 'inactive')`,
    );
    await queryRunner.query(
      `CREATE TABLE "gym_classes" ("id" BIGSERIAL NOT NULL, "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "name" character varying(150) NOT NULL, "discipline_uuid" uuid NOT NULL, "discipline_name_snapshot" character varying(150) NOT NULL, "description" text, "instructor_uuid" uuid NOT NULL, "instructor_name_snapshot" character varying(150) NOT NULL, "capacity" integer NOT NULL, "duration_minutes" integer NOT NULL, "status" "public"."gym_classes_status_enum" NOT NULL DEFAULT 'active', CONSTRAINT "UQ_gym_classes_uuid" UNIQUE ("uuid"), CONSTRAINT "UQ_gym_classes_name" UNIQUE ("name"), CONSTRAINT "PK_gym_classes" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."class_sessions_status_enum" AS ENUM('scheduled', 'cancelled')`,
    );
    await queryRunner.query(
      `CREATE TABLE "class_sessions" ("id" BIGSERIAL NOT NULL, "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "class_uuid" uuid NOT NULL, "class_name_snapshot" character varying(150) NOT NULL, "instructor_name_snapshot" character varying(150) NOT NULL, "capacity_snapshot" integer NOT NULL, "starts_at" TIMESTAMP NOT NULL, "ends_at" TIMESTAMP NOT NULL, "status" "public"."class_sessions_status_enum" NOT NULL DEFAULT 'scheduled', CONSTRAINT "UQ_class_sessions_uuid" UNIQUE ("uuid"), CONSTRAINT "PK_class_sessions" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_class_sessions_class_uuid" ON "class_sessions" ("class_uuid") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_class_sessions_class_uuid"`,
    );
    await queryRunner.query(`DROP TABLE "class_sessions"`);
    await queryRunner.query(`DROP TYPE "public"."class_sessions_status_enum"`);
    await queryRunner.query(`DROP TABLE "gym_classes"`);
    await queryRunner.query(`DROP TYPE "public"."gym_classes_status_enum"`);
  }
}

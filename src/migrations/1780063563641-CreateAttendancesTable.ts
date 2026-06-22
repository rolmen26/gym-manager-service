import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAttendancesTable1780063563641 implements MigrationInterface {
  name = 'CreateAttendancesTable1780063563641';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."attendances_status_enum" AS ENUM('checked_in', 'checked_out')`,
    );
    await queryRunner.query(
      `CREATE TABLE "attendances" ("id" BIGSERIAL NOT NULL, "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "member_uuid" uuid NOT NULL, "check_in_at" TIMESTAMP NOT NULL, "check_out_at" TIMESTAMP, "duration_minutes" integer, "status" "public"."attendances_status_enum" NOT NULL DEFAULT 'checked_in', CONSTRAINT "UQ_6b7d68496c18932d48eb2d4b0de" UNIQUE ("uuid"), CONSTRAINT "PK_483ed97cd4cd43ab4a117516b69" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_24f6f5c0dd3fac509531cc678b" ON "attendances"  ("member_uuid") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_24f6f5c0dd3fac509531cc678b"`,
    );
    await queryRunner.query(`DROP TABLE "attendances"`);
    await queryRunner.query(`DROP TYPE "public"."attendances_status_enum"`);
  }
}

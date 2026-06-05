import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateBookingsTable1780065000000 implements MigrationInterface {
  name = 'CreateBookingsTable1780065000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."bookings_status_enum" AS ENUM('booked', 'cancelled')`,
    );
    await queryRunner.query(
      `CREATE TABLE "bookings" ("id" BIGSERIAL NOT NULL, "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "member_uuid" uuid NOT NULL, "session_uuid" uuid NOT NULL, "booked_at" TIMESTAMP NOT NULL, "status" "public"."bookings_status_enum" NOT NULL DEFAULT 'booked', CONSTRAINT "UQ_bookings_uuid" UNIQUE ("uuid"), CONSTRAINT "PK_bookings" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_bookings_member_uuid" ON "bookings" ("member_uuid") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_bookings_session_uuid" ON "bookings" ("session_uuid") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_bookings_session_uuid"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_bookings_member_uuid"`);
    await queryRunner.query(`DROP TABLE "bookings"`);
    await queryRunner.query(`DROP TYPE "public"."bookings_status_enum"`);
  }
}

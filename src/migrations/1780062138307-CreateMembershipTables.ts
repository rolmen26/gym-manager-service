import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMembershipTables1780062138307 implements MigrationInterface {
  name = 'CreateMembershipTables1780062138307';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."membership_plans_status_enum" AS ENUM('active', 'inactive')`,
    );
    await queryRunner.query(
      `CREATE TABLE "membership_plans" ("id" BIGSERIAL NOT NULL, "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "name" character varying(150) NOT NULL, "description" text, "price" numeric(12,2) NOT NULL, "duration_days" integer NOT NULL, "status" "public"."membership_plans_status_enum" NOT NULL DEFAULT 'active', CONSTRAINT "UQ_27427e50cb3fb1db4a2c55dad0a" UNIQUE ("uuid"), CONSTRAINT "UQ_9ffb17ec0acbcfcc0d60ddfcb16" UNIQUE ("name"), CONSTRAINT "PK_85ca9d6f4262a6bbff2a540c640" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."memberships_status_enum" AS ENUM('active', 'frozen', 'cancelled', 'expired')`,
    );
    await queryRunner.query(
      `CREATE TABLE "memberships" ("id" BIGSERIAL NOT NULL, "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "member_uuid" uuid NOT NULL, "plan_uuid" uuid NOT NULL, "plan_name_snapshot" character varying(150) NOT NULL, "price_snapshot" numeric(12,2) NOT NULL, "duration_days_snapshot" integer NOT NULL, "start_date" date NOT NULL, "end_date" date NOT NULL, "status" "public"."memberships_status_enum" NOT NULL DEFAULT 'active', CONSTRAINT "UQ_80aa6d0c2543e6f169fe0ca143f" UNIQUE ("uuid"), CONSTRAINT "PK_25d28bd932097a9e90495ede7b4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_70d12cd4a77f75d11e6c06771f" ON "memberships"  ("member_uuid") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_70d12cd4a77f75d11e6c06771f"`,
    );
    await queryRunner.query(`DROP TABLE "memberships"`);
    await queryRunner.query(`DROP TYPE "public"."memberships_status_enum"`);
    await queryRunner.query(`DROP TABLE "membership_plans"`);
    await queryRunner.query(
      `DROP TYPE "public"."membership_plans_status_enum"`,
    );
  }
}

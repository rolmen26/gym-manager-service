import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateRankTables1780066000000 implements MigrationInterface {
  name = 'CreateRankTables1780066000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "member_ranks" ("id" BIGSERIAL NOT NULL, "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "member_uuid" uuid NOT NULL, "discipline_uuid" uuid NOT NULL, "discipline_name_snapshot" character varying(150) NOT NULL, "rank" character varying(50) NOT NULL, "achieved_at" date NOT NULL, "notes" character varying(255), CONSTRAINT "UQ_member_ranks_uuid" UNIQUE ("uuid"), CONSTRAINT "PK_member_ranks" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_member_ranks_member_uuid" ON "member_ranks" ("member_uuid") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_member_ranks_discipline_uuid" ON "member_ranks" ("discipline_uuid") `,
    );

    await queryRunner.query(
      `CREATE TABLE "instructor_ranks" ("id" BIGSERIAL NOT NULL, "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "instructor_uuid" uuid NOT NULL, "discipline_uuid" uuid NOT NULL, "discipline_name_snapshot" character varying(150) NOT NULL, "rank" character varying(50) NOT NULL, "achieved_at" date NOT NULL, "notes" character varying(255), CONSTRAINT "UQ_instructor_ranks_uuid" UNIQUE ("uuid"), CONSTRAINT "PK_instructor_ranks" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_instructor_ranks_instructor_uuid" ON "instructor_ranks" ("instructor_uuid") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_instructor_ranks_discipline_uuid" ON "instructor_ranks" ("discipline_uuid") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_instructor_ranks_discipline_uuid"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_instructor_ranks_instructor_uuid"`,
    );
    await queryRunner.query(`DROP TABLE "instructor_ranks"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_member_ranks_discipline_uuid"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_member_ranks_member_uuid"`,
    );
    await queryRunner.query(`DROP TABLE "member_ranks"`);
  }
}

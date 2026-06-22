import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateContractTables1782154987487 implements MigrationInterface {
  name = 'CreateContractTables1782154987487';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."contracts_type_enum" AS ENUM('liability_waiver', 'membership_agreement', 'terms_and_conditions')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."contracts_status_enum" AS ENUM('active', 'terminated')`,
    );
    await queryRunner.query(
      `CREATE TABLE "contracts" ("id" BIGSERIAL NOT NULL, "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "member_uuid" uuid NOT NULL, "type" "public"."contracts_type_enum" NOT NULL, "status" "public"."contracts_status_enum" NOT NULL DEFAULT 'active', "content_snapshot" text NOT NULL, "signed_at" TIMESTAMP NOT NULL DEFAULT now(), "pdf_url" character varying(255), "ip_address" character varying(45), CONSTRAINT "UQ_d47764660e5f64763194e3c66f1" UNIQUE ("uuid"), CONSTRAINT "PK_2c7b8f3a7b1acdd49497d83d0fb" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "contracts"`);
    await queryRunner.query(`DROP TYPE "public"."contracts_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."contracts_type_enum"`);
  }
}

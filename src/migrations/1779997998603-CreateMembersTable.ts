import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMembersTable1779997998603 implements MigrationInterface {
  name = 'CreateMembersTable1779997998603';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."members_status_enum" AS ENUM('active', 'inactive', 'suspended')`,
    );
    await queryRunner.query(
      `CREATE TABLE "members" ("id" BIGSERIAL NOT NULL, "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "firstName" character varying(100) NOT NULL, "lastName" character varying(100) NOT NULL, "email" character varying NOT NULL, "status" "public"."members_status_enum" NOT NULL DEFAULT 'active', "avatar_url" character varying, "gender" character varying(10), "phone" character varying(30), "birthday" date, "address" character varying(255), "emergency_contacts" jsonb NOT NULL DEFAULT '[]', CONSTRAINT "UQ_fa2cce30c897dc4b49ff2fd3cdb" UNIQUE ("uuid"), CONSTRAINT "UQ_2714af51e3f7dd42cf66eeb08d6" UNIQUE ("email"), CONSTRAINT "PK_28b53062261b996d9c99fa12404" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "members"`);
    await queryRunner.query(`DROP TYPE "public"."members_status_enum"`);
  }
}

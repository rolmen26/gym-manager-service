import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';

export const ADMIN_EMAIL = 'admin@gymapp.com';
export const ADMIN_PASSWORD = 'secret123';

export async function truncateAll(dataSource: DataSource): Promise<void> {
  await dataSource.query(
    `TRUNCATE TABLE "payments", "invoices", "contracts", "member_ranks", "instructor_ranks", "bookings", "class_sessions", "gym_classes", "instructors", "disciplines", "attendances", "memberships", "membership_plans", "members", "users" RESTART IDENTITY CASCADE`,
  );
}

export async function seedAdmin(dataSource: DataSource): Promise<void> {
  const password = await bcrypt.hash(ADMIN_PASSWORD, 10);
  await dataSource.query(
    `INSERT INTO users (email, password, "firstName", "lastName", role)
     VALUES ($1, $2, $3, $4, $5)`,
    [ADMIN_EMAIL, password, 'Admin', 'User', 'admin'],
  );
}

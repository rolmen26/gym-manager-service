import { config } from 'dotenv';
import { join } from 'path';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../../src/config/typeorm.config';

export default async function globalSetup(): Promise<void> {
  config({ path: join(process.cwd(), '.env.test'), override: true });

  const testDatabase = process.env.DB_DATABASE;
  if (!testDatabase) {
    throw new Error('DB_DATABASE is not defined in .env.test');
  }

  const adminDataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: 'postgres',
  });
  await adminDataSource.initialize();
  const rows: unknown[] = await adminDataSource.query(
    `SELECT 1 FROM pg_database WHERE datname = $1`,
    [testDatabase],
  );
  if (rows.length === 0) {
    await adminDataSource.query(`CREATE DATABASE "${testDatabase}"`);
  }
  await adminDataSource.destroy();

  const dataSource = new DataSource(buildDataSourceOptions());
  await dataSource.initialize();
  await dataSource.runMigrations();
  await dataSource.destroy();
}

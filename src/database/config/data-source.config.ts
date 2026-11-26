import * as process from 'process';
import * as dotenv from 'dotenv';
import { DataSource, DataSourceOptions } from 'typeorm';
import { SeederOptions } from 'typeorm-extension';

dotenv.config();

const options: DataSourceOptions & SeederOptions = {
  type: 'postgres',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT ?? '5432'),
  username: process.env.APP_DB_USER,
  database: process.env.APP_DB_NAME,
  password: process.env.APP_DB_PASSWORD,
  entities: ['dist/**/*.entity.js'],
  migrations: ['dist/database/migrations/*.js'],
  migrationsRun: true,
  seeds: ['dist/database/seeds/**/*{.ts,.js}'],
  seedTracking: false,
  factories: ['dist/database/factories/**/*{.ts,.js}'],
};

export const dataSource = new DataSource(options);

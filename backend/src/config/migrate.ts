import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { env } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigrations() {
  if (!env.databaseUrl) {
    console.error('[NariSafe Migrate] DATABASE_URL is not configured in .env.');
    process.exit(1);
  }

  const migrationPath = path.resolve(__dirname, '../../../database/migrations/001_initial_schema.sql');
  const seedPath = path.resolve(__dirname, '../../../database/seeds/001_demo_seed.sql');

  const schemaSql = fs.readFileSync(migrationPath, 'utf-8');
  const seedSql = fs.readFileSync(seedPath, 'utf-8');

  const pool = new pg.Pool({ connectionString: env.databaseUrl });
  const client = await pool.connect();

  try {
    console.log('[NariSafe Migrate] Applying 001_initial_schema.sql...');
    await client.query('BEGIN');
    await client.query(schemaSql);
    await client.query('COMMIT');

    if (process.argv.includes('--seed')) {
      console.log('[NariSafe Migrate] Applying 001_demo_seed.sql...');
      await client.query('BEGIN');
      await client.query(seedSql);
      await client.query('COMMIT');
    }

    console.log('[NariSafe Migrate] Completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[NariSafe Migrate] Migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations();

import pg from 'pg';
import { readFileSync } from 'node:fs';
import 'dotenv/config';

const { DATABASE_URL, DB_CA_FILE } = process.env;
if (!DATABASE_URL) throw new Error('Set DATABASE_URL in server/.env');

// Supabase needs SSL. With its certificate (DB_CA_FILE) the server is also verified.
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(DATABASE_URL);
const ssl = local ? false : DB_CA_FILE ? { ca: readFileSync(DB_CA_FILE, 'utf8') } : { rejectUnauthorized: false };

export const pool = new pg.Pool({ connectionString: DATABASE_URL, ssl, max: 5 });
pool.on('error', (e) => console.error('Database connection lost:', e.message));
export const query = async (sql, values) => (await pool.query(sql, values)).rows;

// Creates any missing tables. Safe to run on every start.
await pool.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));

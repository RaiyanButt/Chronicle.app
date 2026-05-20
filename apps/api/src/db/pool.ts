import { Pool } from 'pg';

export const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 2_000,
});

db.on('error', (err: Error) => console.error('[db] unexpected client error', err));
export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
  const res = await db.query(text, params);
  return res.rows;
}
import { readFile } from 'node:fs/promises';
import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import { SEED_PRODUCTS } from './seed-products.js';

// The Neon driver talks to Postgres over WebSockets, which gives us a
// pg-compatible Pool with real (interactive) transactions.
neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('USER:PASSWORD')) {
  console.error(
    '\n✖ DATABASE_URL is not set.\n' +
      '  Copy .env.example to .env and paste your Neon connection string into it.\n'
  );
  process.exit(1);
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
pool.on('error', (err) => console.error('Postgres pool error:', err.message));

/** Create tables if needed and seed the catalog on first run. */
export async function initDb() {
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await pool.query(schema);

  const { rows } = await pool.query('SELECT count(*)::int AS n FROM products');
  if (rows[0].n > 0) return;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const [i, p] of SEED_PRODUCTS.entries()) {
      await client.query(
        `INSERT INTO products (id, name, category, description, price, rating, stock, emoji, color, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO NOTHING`,
        [p.id, p.name, p.category, p.description, p.price, p.rating, p.stock, p.emoji, p.color, i]
      );
    }
    await client.query('COMMIT');
    console.log(`Seeded ${SEED_PRODUCTS.length} products.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

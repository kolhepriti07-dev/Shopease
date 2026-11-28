import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { pool } from '../db.js';
import { calcTotals } from '../../shared/pricing.js';
import { requireAuth } from '../auth.js';

const router = Router();

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Every order route needs a signed-in user; orders belong to req.user.id.
router.use(requireAuth);

const SHIPPING_FIELDS = ['name', 'email', 'address', 'city', 'zip'];

function parseOrder(body) {
  const { items, shipping } = body ?? {};
  if (!Array.isArray(items) || items.length === 0) throw new HttpError(400, 'Cart is empty');
  if (items.length > 50) throw new HttpError(400, 'Too many items');

  // Merge duplicate lines, validate quantities.
  const qtyById = new Map();
  for (const item of items) {
    const qty = Number(item?.qty);
    if (typeof item?.id !== 'string' || !Number.isInteger(qty) || qty < 1 || qty > 99) {
      throw new HttpError(400, 'Invalid cart item');
    }
    qtyById.set(item.id, (qtyById.get(item.id) ?? 0) + qty);
  }

  if (!shipping || typeof shipping !== 'object') throw new HttpError(400, 'Shipping details are required');
  const cleanShipping = {};
  for (const f of SHIPPING_FIELDS) {
    const v = typeof shipping[f] === 'string' ? shipping[f].trim() : '';
    if (!v || v.length > 200) throw new HttpError(400, `Invalid shipping ${f}`);
    cleanShipping[f] = v;
  }
  if (!/^\S+@\S+\.\S+$/.test(cleanShipping.email)) throw new HttpError(400, 'Invalid email');

  // Sorted so concurrent orders lock product rows in the same order (no deadlocks).
  const lines = [...qtyById].sort(([a], [b]) => a.localeCompare(b));
  return { lines, shipping: cleanShipping };
}

router.post('/', async (req, res) => {
  const { lines, shipping } = parseOrder(req.body);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Prices come from the database, never from the client. Stock is
    // decremented atomically; the WHERE clause rejects overselling.
    const items = [];
    for (const [id, qty] of lines) {
      const { rows } = await client.query(
        `UPDATE products SET stock = stock - $2
         WHERE id = $1 AND stock >= $2
         RETURNING id, name, emoji, color, price::float8 AS price`,
        [id, qty]
      );
      if (!rows.length) {
        const found = await client.query('SELECT name, stock FROM products WHERE id = $1', [id]);
        if (!found.rows.length) throw new HttpError(400, `Unknown product: ${id}`);
        const { name, stock } = found.rows[0];
        throw new HttpError(
          409,
          stock === 0 ? `“${name}” is out of stock` : `Only ${stock} of “${name}” left in stock`
        );
      }
      items.push({ ...rows[0], qty });
    }

    const totals = calcTotals(items.reduce((s, i) => s + i.price * i.qty, 0));
    const orderId = 'ORD-' + randomBytes(5).toString('hex').toUpperCase();

    const { rows } = await client.query(
      `INSERT INTO orders (id, user_id, shipping, subtotal, shipping_cost, tax, total)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING status, created_at AS "createdAt"`,
      [orderId, req.user.id, shipping, totals.subtotal, totals.shipping, totals.tax, totals.total]
    );
    for (const i of items) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, name, emoji, color, price, qty)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [orderId, i.id, i.name, i.emoji, i.color, i.price, i.qty]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ id: orderId, ...rows[0], items, shipping, totals });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
});

router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT o.id, o.status, o.shipping, o.created_at AS "createdAt",
       json_build_object(
         'subtotal', o.subtotal::float8, 'shipping', o.shipping_cost::float8,
         'tax', o.tax::float8, 'total', o.total::float8
       ) AS totals,
       COALESCE(
         json_agg(json_build_object(
           'id', i.product_id, 'name', i.name, 'emoji', i.emoji, 'color', i.color,
           'price', i.price::float8, 'qty', i.qty
         ) ORDER BY i.name) FILTER (WHERE i.order_id IS NOT NULL),
         '[]'
       ) AS items
     FROM orders o
     LEFT JOIN order_items i ON i.order_id = o.id
     WHERE o.user_id = $1
     GROUP BY o.id
     ORDER BY o.created_at DESC
     LIMIT 100`,
    [req.user.id]
  );
  res.json(rows);
});

export default router;

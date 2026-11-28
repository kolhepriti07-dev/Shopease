import { Router } from 'express';
import { pool } from '../db.js';

const router = Router();

const PRODUCT_COLUMNS = `id, name, category, description, price::float8 AS price,
  rating::float8 AS rating, stock, emoji, color`;

router.get('/products', async (_req, res) => {
  const { rows } = await pool.query(`SELECT ${PRODUCT_COLUMNS} FROM products ORDER BY sort_order, id`);
  res.json(rows);
});

router.get('/products/:id', async (req, res) => {
  const { rows } = await pool.query(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = $1`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Product not found' });
  res.json(rows[0]);
});

router.get('/categories', async (_req, res) => {
  const { rows } = await pool.query(
    'SELECT category FROM products GROUP BY category ORDER BY min(sort_order)'
  );
  res.json(rows.map((r) => r.category));
});

export default router;

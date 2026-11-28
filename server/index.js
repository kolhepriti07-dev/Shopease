// Single entry point: serves the JSON API under /api and the React app for
// everything else. In development Vite runs inside this process (with hot
// reload); in production the pre-built files in dist/ are served statically.
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { toNodeHandler } from 'better-auth/node';
import { pool, initDb } from './db.js';
import { auth, migrateAuth } from './auth.js';
import productRoutes from './routes/products.js';
import orderRoutes from './routes/orders.js';

const isProd = process.argv.includes('--production') || process.env.NODE_ENV === 'production';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 3000;

const app = express();
const server = http.createServer(app);
app.disable('x-powered-by');
// Behind a hosting proxy (Render, Fly, ...) this gives the real client IP for
// rate limiting and the session list.
app.set('trust proxy', 1);

// ---- Auth ---- (must come before express.json: Better Auth reads the raw body)
app.all('/api/auth/{*any}', toNodeHandler(auth));

// ---- API ----
const api = express.Router();
api.use(express.json({ limit: '100kb' }));
// Liveness check for the host (Render polls this every few seconds). It does not
// touch the database, so Neon can still scale to zero when the shop is idle.
api.get('/health', (_req, res) => res.json({ ok: true }));
// TEMPORARY diagnostic (to be removed): shows the caller their own forwarding headers.
api.get('/debug/ip', (req, res) => {
  const pick = ['x-forwarded-for', 'true-client-ip', 'cf-connecting-ip', 'x-real-ip', 'x-forwarded-proto', 'cf-ray', 'via'];
  res.json({
    headers: Object.fromEntries(pick.map((h) => [h, req.headers[h] ?? null])),
    expressIp: req.ip,
    expressIps: req.ips,
    socket: req.socket.remoteAddress,
  });
});
// Manual check that the database is reachable.
api.get('/health/db', async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ ok: true, database: 'reachable' });
});
api.use(productRoutes);
api.use('/orders', orderRoutes);
api.use((_req, res) => res.status(404).json({ error: 'Not found' }));
// eslint-disable-next-line no-unused-vars
api.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong. Please try again.' : err.message });
});
app.use('/api', api);

// ---- Frontend ----
if (isProd) {
  const dist = path.join(root, 'dist');
  if (!existsSync(path.join(dist, 'index.html'))) {
    console.error('✖ dist/ not found. Run "npm run build" first.');
    process.exit(1);
  }
  app.use(express.static(dist));
  // Client-side routes (e.g. /product/p1) all get the SPA shell.
  app.use((req, res, next) => (req.method === 'GET' ? res.sendFile(path.join(dist, 'index.html')) : next()));
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({
    root,
    appType: 'spa',
    server: { middlewareMode: true, hmr: { server } },
  });
  app.use(vite.middlewares);
}

await migrateAuth(); // auth tables first: orders reference "user"
await initDb();
server.listen(port, () => {
  console.log(`ShopEase running at http://localhost:${port} (${isProd ? 'production' : 'development'})`);
});

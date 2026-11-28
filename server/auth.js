// Authentication and session management via Better Auth.
// Endpoints are served under /api/auth/* (sign-up, sign-in, sign-out,
// get-session, list-sessions, revoke-session, change-password, ...).
import { betterAuth } from 'better-auth';
import { getMigrations } from 'better-auth/db/migration';
import { fromNodeHeaders } from 'better-auth/node';
import { pool } from './db.js';

const secret = process.env.BETTER_AUTH_SECRET;
if (!secret || secret.length < 32) {
  console.error(
    '\n✖ BETTER_AUTH_SECRET is missing or shorter than 32 characters.\n' +
      '  Add a long random value to .env (see .env.example).\n'
  );
  process.exit(1);
}

// Public URL of the app. On Render, RENDER_EXTERNAL_URL (https://<name>.onrender.com)
// is provided automatically; set BETTER_AUTH_URL to override, e.g. for a custom domain.
const baseURL =
  process.env.BETTER_AUTH_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  `http://localhost:${process.env.PORT || 3000}`;

export const auth = betterAuth({
  appName: 'ShopEase',
  baseURL,
  secret,
  database: pool, // Neon's Pool is pg-compatible; Better Auth uses it through Kysely.
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true, // sign the user in right after sign-up
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // sessions last 7 days...
    updateAge: 60 * 60 * 24, // ...and are extended at most once a day while in use
    // No cookie cache: every request checks the session row, so a revoked
    // session stops working immediately.
  },
  // The client IP is used for rate limiting and the session list. On Render all
  // traffic passes through Cloudflare, which overwrites True-Client-IP with the
  // real client address (a value sent by the client is replaced). X-Forwarded-For
  // is NOT safe there: a client-supplied value is kept at the front of the chain.
  // On other hosts, set CLIENT_IP_HEADER to a header your proxy controls.
  advanced: {
    ipAddress: {
      ipAddressHeaders: [
        process.env.CLIENT_IP_HEADER || (process.env.RENDER ? 'true-client-ip' : 'x-forwarded-for'),
      ],
    },
  },
  // Better Auth's built-in rate limiter is on in production. Tighter limits on credential endpoints:
  rateLimit: {
    window: 60,
    max: 100,
    customRules: {
      '/sign-in/email': { window: 60, max: 10 },
      '/sign-up/email': { window: 60, max: 5 },
    },
  },
});

/** Create/upgrade Better Auth's tables (user, session, account, verification). */
export async function migrateAuth() {
  const { runMigrations } = await getMigrations(auth.options);
  await runMigrations();
}

export function getSession(req) {
  return auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
}

/** Express middleware: 401 unless the request carries a valid session cookie. */
export async function requireAuth(req, res, next) {
  const session = await getSession(req);
  if (!session) return res.status(401).json({ error: 'Please sign in to continue.' });
  req.user = session.user;
  req.session = session.session;
  next();
}

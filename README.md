# ShopEase

A simple eCommerce app: React + Vite frontend, Node.js + Express API, Neon serverless Postgres.

It is a **single app**. One Node process serves both the API (`/api/*`) and the React frontend, so there is one thing to start, build and deploy.

## Setup

Requires Node.js 22+.

1. Create a free database at https://neon.tech and copy its connection string
   (Neon console → your project → **Connect**).
2. Put it in `.env` (see `.env.example`), together with an auth secret:
   ```
   DATABASE_URL=postgresql://...neon.tech/neondb?sslmode=require
   BETTER_AUTH_SECRET=<long random string, 32+ chars>
   BETTER_AUTH_URL=http://localhost:3000
   ```
   Generate a secret with `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
3. Install and run:
   ```bash
   npm install
   npm run dev
   ```
4. Open http://localhost:3000

On first start the server creates Better Auth's tables (`user`, `session`, `account`, `verification`) and the app's tables (`server/schema.sql`), and seeds the product catalog (`server/seed-products.js`). All of this is idempotent.

## Authentication & sessions

Handled by [Better Auth](https://better-auth.com) (`server/auth.js`), mounted at `/api/auth/*`.

- Email + password sign-up and sign-in. Passwords are hashed and must be at least 8 characters.
- Sessions are stored in Postgres and identified by an HttpOnly cookie. They last 7 days and are extended (at most once a day) while in use.
- There is no cookie cache, so revoking a session takes effect on the next request.
- **Account page** (`/account`): edit your name, change your password (which signs out every other device), see all active sessions with device, IP and expiry, sign out a single device, or sign out all other devices.
- Rate limits on sign-in (10/min) and sign-up (5/min) apply in production.
- Browsing, cart and wishlist work without an account. Checkout, orders and account require sign-in, and a signed-out user is sent to `/login` and brought back afterwards.
- `requireAuth` in `server/auth.js` protects API routes. Use it on any new route that needs a user.

## Scripts

| Command         | What it does                                                        |
| --------------- | ------------------------------------------------------------------- |
| `npm run dev`   | Express + Vite in one process, with hot reload. Port 3000.          |
| `npm run build` | Builds the frontend into `dist/`.                                   |
| `npm start`     | Production mode: Express serves the API and the files in `dist/`.   |

Set `PORT` to change the port.

## Deploying

Any Node host (Render, Railway, Fly.io, a VM, …):

```
build command:  npm install && npm run build
start command:  npm start
env vars:       DATABASE_URL, BETTER_AUTH_SECRET,
                BETTER_AUTH_URL=https://your-domain (must match the public URL),
                PORT if the host requires it
```

Or as a single Docker image:

```bash
docker build -t shopease .
docker run -p 3000:3000 --env-file .env -e BETTER_AUTH_URL=https://your-domain shopease
```

## API

| Method | Path                 | Notes                                                    |
| ------ | -------------------- | -------------------------------------------------------- |
| GET    | `/api/health`        | Checks the database connection                           |
| GET    | `/api/products`      | All products                                             |
| GET    | `/api/products/:id`  | One product (404 if missing)                             |
| GET    | `/api/categories`    | Category names                                           |
| GET    | `/api/orders`        | Signed-in user's orders (401 if signed out)              |
| POST   | `/api/orders`        | `{ items: [{ id, qty }], shipping: {...} }` → new order (sign-in required) |
| *      | `/api/auth/*`        | Better Auth: `sign-up/email`, `sign-in/email`, `sign-out`, `get-session`, `list-sessions`, `revoke-session`, `revoke-other-sessions`, `change-password`, `update-user` |

When an order is placed, the server looks up prices itself (never trusting the client), calculates totals with `shared/pricing.js`, and decrements stock atomically inside a transaction. If an item doesn't have enough stock, it returns `409` and nothing is charged.

## What's stored where

- **Postgres (Neon):** users, password hashes, sessions, products and stock, orders (linked to `user_id`), order items.
- **Browser `localStorage`:** cart, wishlist, and the last shipping address for prefill. The address is cleared on sign-out.

Next step: move the cart and wishlist to the server per user, so they follow the user across devices.

## Project layout

```
server/
  index.js          Express app: API + frontend (Vite middleware in dev, dist/ in prod)
  db.js             Neon connection pool, schema setup, seeding
  auth.js           Better Auth config, migrations, requireAuth middleware
  schema.sql        Tables
  seed-products.js  Initial catalog
  routes/           products.js, orders.js
shared/
  pricing.js        Totals/tax/shipping, used by both browser and server
src/                React app
  api/              fetch wrappers for /api
  lib/authClient.js Better Auth React client (useSession, signIn, ...)
  pages/Auth.jsx    sign in / sign up;  pages/Account.jsx  profile, password, sessions
  context/          cart, wishlist, toasts
  components/, pages/, lib/
```

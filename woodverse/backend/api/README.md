# WoodVerse API

Node.js API for WoodVerse commerce, operations, AI proxying, and realtime events.

## Stack

- Node.js
- Express.js
- Socket.IO
- PostgreSQL via `pg`

## Local Setup

```bash
cd backend/api
npm install
npm run dev
```

The API listens on `http://localhost:4000`.

## Environment

- `PORT`: API port. Default: `4000`.
- `WEB_ORIGIN`: Comma-separated frontend origins. Default: `http://localhost:5173,http://localhost:5174`.
- `COOKIE_SAMESITE`: `strict` (default), `lax` or `none`. Use `none` when the frontend is on a different site from the API; it requires HTTPS.
- `API_RATE_LIMIT_MAX`: Requests per IP address every 15 minutes. Default: `1000`.
- `RATE_LIMIT_MAX`: Sign-in, sign-up and password reset attempts per IP address every 15 minutes. Default: `20`.
- `AI_SERVICE_URL`: FastAPI AI service URL. Default: `http://localhost:8000`.
- `DATABASE_URL`: PostgreSQL connection string, for example `postgresql://woodverse:woodverse@localhost:5432/woodverse`.
- `DB_SSL`: Set to `true` for managed PostgreSQL providers that require SSL.
- `DB_POOL_SIZE`: PostgreSQL connection pool size. Default: `5`.
- `DB_SSL_CA_FILE` or `DB_SSL_CA`: The database's CA certificate, as a file path or as text. Without one, the connection is encrypted but the server is not verified.

## PostgreSQL Setup

Create the database, apply the migrations, and create your admin account:

```bash
createdb woodverse
npm run migrate
ADMIN_EMAIL=you@example.com ADMIN_NAME="Your Name" npm run create-admin
```

The API also applies new migrations when it starts. In production it stops if one fails. For demo data, see `../../database/README.md`.

Without `DATABASE_URL`, the API runs in development with in-memory demo accounts and products.

## Source Structure

- `src/server.js` - Entry point, Express app, Socket.IO server
- `src/routes/` - Modular route handlers by resource
- `src/utils/` - Shared server utilities and helpers
- `src/data/` - In-memory fallback data
- `src/socket.js` - Socket.IO event handlers
- `src/db.js` - PostgreSQL connection and query helper

## HTTP Endpoints

- `GET /health`
- `GET /api/health`
- `GET /api/catalog`
- `GET /api/orders`
- `POST /api/orders`
- `POST /api/orders/evaluate-stock`
- `GET /api/db/health`
- `GET /api/users`, `POST /api/users`
- `GET /api/vendors`, `POST /api/vendors`
- `GET /api/products`, `POST /api/products`
- `GET /api/quotations`, `POST /api/quotations`
- `GET /api/messages`, `POST /api/messages`
- `POST /api/ai/chat`
- `POST /api/ai/stock-decision`
- `POST /api/notifications`

## Socket.IO Events

- `vendor:join`
- `vendor:message`
- `vendor:message:send`
- `notification:join`
- `notification:event`
- `notification:send`

## Practical Flow

Customer order items are evaluated by stock. In-stock items are reserved for delivery. Out-of-stock or over-quantity items are marked as manufacture required, vendor approval required, and production tracking required.

AI requests are proxied to the FastAPI service. If that service is offline, the Express API returns deterministic fallback answers so the React UI keeps working.

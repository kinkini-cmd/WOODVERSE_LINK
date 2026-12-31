import { createServer } from "node:http";
import jwt from "jsonwebtoken";

// Imported before any src module, because config.js reads the environment when it loads.
export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL || "";
if (TEST_DATABASE_URL) process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.JWT_SECRET = "test-jwt-secret";

export const ids = {
  customerA: "11111111-1111-4111-8111-111111111111",
  customerB: "22222222-2222-4222-8222-222222222222",
  vendorUser: "33333333-3333-4333-8333-333333333333",
  otherVendorUser: "33333333-3333-4333-8333-333333333334",
  vendor: "44444444-4444-4444-8444-444444444444",
  otherVendor: "44444444-4444-4444-8444-444444444445",
  supplier: "66666666-6666-4666-8666-666666666666",
  admin: "77777777-7777-4777-8777-777777777777",
  product: "88888888-8888-4888-8888-888888888888",
  draft: "99999999-9999-4999-8999-999999999999",
};

const roles = {
  customerA: "customer", customerB: "customer", vendorUser: "vendor",
  otherVendorUser: "vendor", supplier: "supplier", admin: "admin",
};

export const tokenFor = (who, extra = {}) =>
  jwt.sign({ id: ids[who], email: `${who}@example.com`, role: roles[who], fullName: who, ...extra }, "test-jwt-secret", { expiresIn: "10m" });

export async function seed(pool) {
  // DELETE, not TRUNCATE: for a few rows it is much faster, because TRUNCATE makes the
  // disk sync several files per table. Other tables are emptied by ON DELETE CASCADE.
  const tables = ["messages", "quotations", "customization_requests", "orders", "uploaded_files", "admin_audit_logs", "products", "vendors", "users"];
  await pool.query(tables.map((table) => `DELETE FROM ${table}`).join("; "));
  for (const [who, role] of Object.entries(roles)) {
    await pool.query("INSERT INTO users (id, email, full_name, role, status) VALUES ($1, $2, $3, $4, 'active')", [ids[who], `${who}@example.com`, who, role]);
  }
  await pool.query(
    `INSERT INTO vendors (id, user_id, business_name, verification_status) VALUES
      ($1, $2, 'Lanka Teak', 'approved'), ($3, $4, 'Other Woods', 'approved')`,
    [ids.vendor, ids.vendorUser, ids.otherVendor, ids.otherVendorUser]
  );
  await pool.query(
    `INSERT INTO products (id, vendor_id, name, price, stock_quantity, status) VALUES
      ($1, $3, 'Teak Table', 1000, 5, 'published'), ($2, $3, 'Secret Draft', 500, 5, 'draft')`,
    [ids.product, ids.draft, ids.vendor]
  );
}

/** Starts the real routers, with Socket.IO attached the way server.js does it. */
export async function startApp() {
  const express = (await import("express")).default;
  const cookieParser = (await import("cookie-parser")).default;
  const { Server } = await import("socket.io");
  const { registerRoutes } = await import("../src/routes/index.js");
  const { registerSocketHandlers } = await import("../src/socket.js");
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  const server = createServer(app);
  const io = new Server(server);
  registerRoutes(app, io);
  registerSocketHandlers(io);
  app.use((error, _request, response, _next) => {
    response.status(error.status || 500).json({ error: error.message });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${server.address().port}`;

  async function call(method, path, { as, token, body, form } = {}) {
    const auth = token || (as ? tokenFor(as) : null);
    const response = await fetch(url + path, {
      method,
      headers: { ...(auth ? { authorization: `Bearer ${auth}` } : {}), ...(body ? { "content-type": "application/json" } : {}) },
      body: form || (body ? JSON.stringify(body) : undefined),
    });
    const text = await response.text();
    let parsed = text;
    try { parsed = JSON.parse(text); } catch {}
    return { status: response.status, body: parsed, headers: response.headers };
  }

  return { url, io, call, close: () => new Promise((resolve) => io.close(resolve)) };
}

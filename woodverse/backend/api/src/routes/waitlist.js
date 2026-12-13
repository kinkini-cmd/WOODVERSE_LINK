import { Router } from "express";
import { databaseConfigured, getPool, query } from "../db.js";
import { authenticateToken, authorizeRoles } from "../middleware/auth.js";
import { asyncHandler } from "../utils/helpers.js";

export const waitlistRouter = Router();
const customerOnly = [authenticateToken, authorizeRoles("customer")];

waitlistRouter.get("/api/waitlist", ...customerOnly, asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const result = await query(
    `SELECT w.id, w.product_id, w.joined_at, w.notified_at,
            p.name, p.price, p.image_url, p.stock_quantity,
            v.business_name AS vendor_name
       FROM product_waitlist w
       JOIN products p ON p.id = w.product_id
       JOIN vendors v ON v.id = p.vendor_id
      WHERE w.customer_id = $1
      ORDER BY COALESCE(w.notified_at, w.joined_at) DESC`,
    [request.user.id]
  );
  response.json({ items: result.rows });
}));

waitlistRouter.get("/api/waitlist/:productId", ...customerOnly, asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const result = await query(
    "SELECT id, joined_at, notified_at FROM product_waitlist WHERE customer_id = $1 AND product_id = $2",
    [request.user.id, request.params.productId]
  );
  response.json({ subscription: result.rows[0] || null, active: Boolean(result.rows[0] && !result.rows[0].notified_at) });
}));

waitlistRouter.post("/api/waitlist", ...customerOnly, asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const productId = String(request.body?.productId || "");
  if (!productId) return response.status(400).json({ error: "A product is required." });

  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const product = await client.query(
      "SELECT id, stock_quantity FROM products WHERE id = $1 AND status = 'published' FOR UPDATE",
      [productId]
    );
    if (!product.rows[0]) {
      await client.query("ROLLBACK");
      return response.status(404).json({ error: "Product not found." });
    }
    if (Number(product.rows[0].stock_quantity) > 0) {
      await client.query("ROLLBACK");
      return response.status(409).json({ error: "This product is available now." });
    }

    const inserted = await client.query(
      `INSERT INTO product_waitlist (customer_id, product_id)
       VALUES ($1, $2)
       ON CONFLICT (customer_id, product_id) DO UPDATE
         SET joined_at = NOW(), notified_at = NULL
         WHERE product_waitlist.notified_at IS NOT NULL
       RETURNING id, product_id, joined_at, notified_at`,
      [request.user.id, productId]
    );
    if (inserted.rows[0]) {
      await client.query("COMMIT");
      return response.status(201).json({ subscription: inserted.rows[0], alreadySubscribed: false });
    }

    const existing = await client.query(
      "SELECT id, product_id, joined_at, notified_at FROM product_waitlist WHERE customer_id = $1 AND product_id = $2",
      [request.user.id, productId]
    );
    await client.query("COMMIT");
    return response.json({ subscription: existing.rows[0], alreadySubscribed: true });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}));

waitlistRouter.delete("/api/waitlist/:productId", ...customerOnly, asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  await query("DELETE FROM product_waitlist WHERE customer_id = $1 AND product_id = $2", [request.user.id, request.params.productId]);
  response.status(204).send();
}));

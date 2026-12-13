import { Router } from "express";
import { databaseConfigured, getPool, query } from "../db.js";
import { authenticateToken, authorizeRoles } from "../middleware/auth.js";
import { asyncHandler } from "../utils/helpers.js";
import { createUploadMiddleware } from "../middleware/upload.js";

export const productsRouter = Router();

productsRouter.post("/api/products", authenticateToken, authorizeRoles("vendor", "admin"), asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const { vendorId, name, description, category, material, price = 0, stockQuantity = 0, imageUrl } = request.body;
  if (!vendorId || !name) return response.status(400).json({ error: "vendorId and name are required." });

  if (request.user.role !== "admin") {
    const vendorResult = await query("SELECT id, user_id FROM vendors WHERE id = $1", [vendorId]);
    const vendor = vendorResult.rows[0];
    if (!vendor || vendor.user_id !== request.user.id) {
      return response.status(403).json({ error: "You can only create products for your own vendor account." });
    }
  }

  const result = await query("INSERT INTO products (vendor_id, name, description, category, material, price, stock_quantity, image_url) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *", [vendorId, name, description || null, category || null, material || null, price, stockQuantity, imageUrl || null]);
  response.status(201).json({ product: result.rows[0] });
}));

productsRouter.get("/api/products", asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const page = Math.max(1, parseInt(request.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(request.query.limit) || 20));
  const offset = (page - 1) * limit;
  const countResult = await query("SELECT COUNT(*) FROM products p JOIN vendors v ON v.id = p.vendor_id");
  const total = parseInt(countResult.rows[0].count, 10);
  const result = await query(
    "SELECT p.*, v.business_name AS vendor_name FROM products p JOIN vendors v ON v.id = p.vendor_id ORDER BY p.created_at DESC LIMIT $1 OFFSET $2",
    [limit, offset]
  );
  response.json({ data: result.rows, meta: { total, page, limit, pages: Math.ceil(total / limit) } });
}));

productsRouter.get("/api/vendor/products", authenticateToken, authorizeRoles("vendor", "admin"), asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const values = [];
  const where = request.user.role === "admin" ? "" : "WHERE p.vendor_id = (SELECT id FROM vendors WHERE user_id = $1)";
  if (request.user.role !== "admin") values.push(request.user.id);
  const result = await query(
    `SELECT p.*, v.business_name AS vendor_name
       FROM products p
       JOIN vendors v ON v.id = p.vendor_id
       ${where}
      ORDER BY p.created_at DESC`,
    values
  );
  response.json({ products: result.rows });
}));

productsRouter.patch("/api/products/:id", authenticateToken, authorizeRoles("vendor", "admin"), asyncHandler(async (req, res) => {
  if (!databaseConfigured) return res.status(503).json({ error: "PostgreSQL is not configured." });
  const prodResult = await query("SELECT * FROM products WHERE id = $1", [req.params.id]);
  const product = prodResult.rows[0];
  if (!product) return res.status(404).json({ error: "Product not found." });
  if (req.user.role !== "admin") {
    const vendorResult = await query("SELECT id FROM vendors WHERE user_id = $1", [req.user.id]);
    const vendorId = vendorResult.rows[0]?.id;
    if (!vendorId || String(product.vendor_id) !== String(vendorId)) {
      return res.status(403).json({ error: "You can only update your own products." });
    }
  }
  const { name, description, price, stockQuantity, images } = req.body;
  if (stockQuantity !== undefined && (!Number.isInteger(Number(stockQuantity)) || Number(stockQuantity) < 0)) {
    return res.status(400).json({ error: "Stock quantity must be a non-negative whole number." });
  }
  const fields = [];
  const values = [];
  if (name !== undefined) { fields.push("name = $" + (values.length + 1)); values.push(name); }
  if (description !== undefined) { fields.push("description = $" + (values.length + 1)); values.push(description); }
  if (price !== undefined) { fields.push("price = $" + (values.length + 1)); values.push(price); }
  if (stockQuantity !== undefined) { fields.push("stock_quantity = $" + (values.length + 1)); values.push(stockQuantity); }
  if (!fields.length) return res.status(400).json({ error: "No fields to update." });
  fields.push("updated_at = NOW()");
  const pool = getPool();
  const client = await pool.connect();
  let restockNotifications = [];
  let updatedProduct;
  try {
    await client.query("BEGIN");
    const currentResult = await client.query("SELECT id, name, stock_quantity FROM products WHERE id = $1 FOR UPDATE", [req.params.id]);
    const currentProduct = currentResult.rows[0];
    if (!currentProduct) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Product not found." });
    }
    values.push(req.params.id);
    const result = await client.query("UPDATE products SET " + fields.join(", ") + " WHERE id = $" + values.length + " RETURNING *", values);
    updatedProduct = result.rows[0];

    const becameAvailable = stockQuantity !== undefined && Number(currentProduct.stock_quantity) === 0 && Number(stockQuantity) > 0;
    if (becameAvailable) {
      const notifications = await client.query(
        `WITH recipients AS (
           UPDATE product_waitlist
              SET notified_at = NOW()
            WHERE product_id = $1 AND notified_at IS NULL
          RETURNING customer_id
         )
         INSERT INTO user_notifications (user_id, category, title, message, href)
         SELECT customer_id,
                'product_restock',
                'Back in stock',
                $2 || ' is available again. Visit the product page to order it.',
                '/products/' || $1::text
           FROM recipients
         RETURNING user_id, id, title, message, href, created_at`,
        [req.params.id, currentProduct.name]
      );
      restockNotifications = notifications.rows;
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }

  for (const notification of restockNotifications) {
    req.io?.to(`customer:${notification.user_id}:notifications`).emit("notification:event", {
      id: notification.id,
      category: "product_restock",
      title: notification.title,
      message: notification.message,
      href: notification.href,
      created_at: notification.created_at,
    });
  }
  return res.json({ product: updatedProduct, restockNotificationsSent: restockNotifications.length });
}));

productsRouter.delete("/api/products/:id", authenticateToken, authorizeRoles("vendor", "admin"), asyncHandler(async (req, res) => {
  if (!databaseConfigured) return res.status(503).json({ error: "PostgreSQL is not configured." });
  const prodResult = await query("SELECT * FROM products WHERE id = $1", [req.params.id]);
  const product = prodResult.rows[0];
  if (!product) return res.status(404).json({ error: "Product not found." });
  if (req.user.role !== "admin") {
    const vendorResult = await query("SELECT id FROM vendors WHERE user_id = $1", [req.user.id]);
    const vendorId = vendorResult.rows[0]?.id;
    if (!vendorId || String(product.vendor_id) !== String(vendorId)) {
      return res.status(403).json({ error: "You can only delete your own products." });
    }
  }
  await query("DELETE FROM products WHERE id = $1", [req.params.id]);
  return res.status(204).send();
}));

productsRouter.get("/api/products/:id/images", authenticateToken, authorizeRoles("vendor", "admin"), asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const { id } = request.params;

  if (request.user.role !== "admin") {
    const vendorResult = await query("SELECT id FROM vendors WHERE user_id = $1", [request.user.id]);
    const vendor = vendorResult.rows[0];
    if (!vendor) return response.status(403).json({ error: "Vendor profile not found." });

    const productResult = await query("SELECT vendor_id FROM products WHERE id = $1", [id]);
    const product = productResult.rows[0];
    if (!product || String(product.vendor_id) !== String(vendor.id)) {
      return response.status(403).json({ error: "You can only view images for your own products." });
    }
  }

  const page = Math.max(1, parseInt(request.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(request.query.limit) || 20));
  const offset = (page - 1) * limit;

  const countResult = await query("SELECT COUNT(*) FROM uploaded_files WHERE entity_type = 'product' AND entity_id = $1", [id]);
  const total = parseInt(countResult.rows[0].count, 10);

  const result = await query(
    "SELECT * FROM uploaded_files WHERE entity_type = 'product' AND entity_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3",
    [id, limit, offset]
  );

  const images = result.rows.map((row) => ({
    id: row.id,
    originalName: row.original_name,
    storedName: row.stored_name,
    mimeType: row.mime_type,
    size: row.size_bytes,
    url: `/api/uploads/product/${row.stored_name}`,
    createdAt: row.created_at,
  }));

  response.json({ images, meta: { total, page, limit, pages: Math.ceil(total / limit) } });
}));

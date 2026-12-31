import { Router } from "express";
import { databaseConfigured, query, withTransaction } from "../db.js";
import { authenticateToken, authorizeRoles, optionalAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/helpers.js";
import { createRestockNotifications, emitRestockNotifications } from "../modules/restock.js";
import { recordAudit } from "../utils/audit.js";
import ProductDAO from "../dao/ProductDAO.js";

export const productsRouter = Router();

const PRODUCT_STATUSES = ["draft", "pending_review", "published", "archived"];

/**
 * Checks a requested status change. Vendors submit products for review; only an admin
 * can publish. Returns an error message, or null when the change is allowed.
 */
function statusError(user, status, currentStatus) {
  if (!PRODUCT_STATUSES.includes(status)) return `Status must be one of: ${PRODUCT_STATUSES.join(", ")}.`;
  if (status === "published" && currentStatus !== "published" && user.role !== "admin") {
    return "Only an admin can publish a product. Submit it for review instead.";
  }
  return null;
}

function amountError({ price, stockQuantity }) {
  if (price !== undefined && (price === null || price === "" || !Number.isFinite(Number(price)) || Number(price) < 0)) {
    return "Price must be zero or more.";
  }
  if (stockQuantity !== undefined && (!Number.isInteger(Number(stockQuantity)) || Number(stockQuantity) < 0)) {
    return "Stock quantity must be a non-negative whole number.";
  }
  return null;
}

productsRouter.post("/api/products", authenticateToken, authorizeRoles("vendor", "admin"), asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const { name, description, category, material, price = 0, stockQuantity = 0, imageUrl, status = "draft" } = request.body;
  let { vendorId } = request.body;

  if (request.user.role !== "admin") {
    const vendorResult = await query("SELECT id FROM vendors WHERE user_id = $1", [request.user.id]);
    const ownVendorId = vendorResult.rows[0]?.id;
    if (!ownVendorId || (vendorId && String(vendorId) !== String(ownVendorId))) {
      return response.status(403).json({ error: "You can only create products for your own vendor account." });
    }
    vendorId = ownVendorId;
  }
  if (!vendorId || !String(name || "").trim()) return response.status(400).json({ error: "vendorId and name are required." });
  const invalid = amountError({ price, stockQuantity }) || (PRODUCT_STATUSES.includes(status) ? null : statusError(request.user, status));
  if (invalid) return response.status(400).json({ error: invalid });
  const notAllowed = statusError(request.user, status);
  if (notAllowed) return response.status(403).json({ error: notAllowed });

  const product = await ProductDAO.create({ vendorId, name: String(name).trim(), description, category, material, price, stockQuantity, imageUrl, status });
  await recordAudit(request.user, { action: "product.create", targetType: "product", targetId: product.id, detail: `Created product ${product.name}.` });
  response.status(201).json({ product });
}));

// Shoppers see published products only. Admins see every status so they can review them.
// Vendors use /api/vendor/products for their own drafts.
productsRouter.get("/api/products", optionalAuth, asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const page = Math.max(1, parseInt(request.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(request.query.limit) || 20));
  const offset = (page - 1) * limit;
  const where = request.user?.role === "admin" ? "" : "WHERE p.status = 'published'";
  const countResult = await query(`SELECT COUNT(*) FROM products p ${where}`);
  const total = parseInt(countResult.rows[0].count, 10);
  const result = await query(
    `SELECT p.*, v.business_name AS vendor_name FROM products p JOIN vendors v ON v.id = p.vendor_id ${where} ORDER BY p.created_at DESC LIMIT $1 OFFSET $2`,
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
  const { status } = req.body;
  const invalid = amountError(req.body);
  if (invalid) return res.status(400).json({ error: invalid });
  if (req.body.name !== undefined && !String(req.body.name).trim()) return res.status(400).json({ error: "Name cannot be empty." });
  if (status !== undefined) {
    const problem = statusError(req.user, status, product.status);
    if (problem) return res.status(PRODUCT_STATUSES.includes(status) ? 403 : 400).json({ error: problem });
  }

  // Column names come from this fixed list, never from the request.
  const columns = {
    name: "name", description: "description", category: "category", material: "material",
    price: "price", stockQuantity: "stock_quantity", imageUrl: "image_url", status: "status",
  };
  const fields = [];
  const values = [];
  for (const [key, column] of Object.entries(columns)) {
    if (req.body[key] === undefined) continue;
    values.push(req.body[key]);
    fields.push(`${column} = $${values.length}`);
  }
  if (!fields.length) return res.status(400).json({ error: "No fields to update." });
  fields.push("updated_at = NOW()");
  values.push(req.params.id);

  const { updated, notifications } = await withTransaction(async (client) => {
    const current = (await client.query("SELECT name, stock_quantity FROM products WHERE id = $1 FOR UPDATE", [req.params.id])).rows[0];
    if (!current) return { updated: null, notifications: [] };
    const result = await client.query(`UPDATE products SET ${fields.join(", ")} WHERE id = $${values.length} RETURNING *`, values);
    const row = result.rows[0];
    const becameAvailable = Number(current.stock_quantity) === 0 && Number(row.stock_quantity) > 0;
    return { updated: row, notifications: becameAvailable ? await createRestockNotifications(client, row.id, row.name) : [] };
  });
  if (!updated) return res.status(404).json({ error: "Product not found." });

  emitRestockNotifications(req.io, notifications);
  const detail = status !== undefined && status !== product.status
    ? `Changed ${updated.name} from ${product.status} to ${updated.status}.`
    : `Updated product ${updated.name}.`;
  await recordAudit(req.user, { action: "product.update", targetType: "product", targetId: updated.id, detail });
  return res.json({ product: updated, restockNotificationsSent: notifications.length });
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

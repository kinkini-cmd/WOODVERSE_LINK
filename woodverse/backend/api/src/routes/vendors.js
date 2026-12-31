import { Router } from "express";
import bcrypt from "bcryptjs";
import { databaseConfigured, getPool, query } from "../db.js";
import { authenticateToken, authorizeRoles } from "../middleware/auth.js";
import { asyncHandler } from "../utils/helpers.js";
import { recordAudit } from "../utils/audit.js";
import { disconnectUser } from "../socket.js";

export const vendorsRouter = Router();

// Admin-created vendor accounts are created in one transaction so a failed
// profile insert cannot leave behind an unusable user account.
vendorsRouter.post("/api/admin/vendors", authenticateToken, authorizeRoles("admin"), asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const fullName = String(request.body.fullName || "").trim();
  const email = String(request.body.email || "").trim().toLowerCase();
  const businessName = String(request.body.businessName || "").trim();
  const password = String(request.body.password || "");
  if (!fullName || !email || !businessName || password.length < 8) {
    return response.status(400).json({ error: "Full name, email, business name, and a password of at least 8 characters are required." });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const userResult = await client.query(
      "INSERT INTO users (email, full_name, role, password_hash, status) VALUES ($1, $2, 'vendor', $3, 'pending_approval') RETURNING id, email, full_name, status",
      [email, fullName, passwordHash]
    );
    const user = userResult.rows[0];
    const vendorResult = await client.query(
      "INSERT INTO vendors (user_id, business_name, verification_status) VALUES ($1, $2, 'pending') RETURNING id, user_id, business_name, verification_status, created_at",
      [user.id, businessName]
    );
    await client.query("COMMIT");
    await recordAudit(request.user, { action: "vendor.create", targetType: "vendor", targetId: vendorResult.rows[0].id, detail: `Created vendor ${businessName}.` });
    return response.status(201).json({ vendor: { ...vendorResult.rows[0], email: user.email, full_name: user.full_name, account_status: user.status } });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error.code === "23505") return response.status(409).json({ error: "An account with this email already exists." });
    throw error;
  } finally {
    client.release();
  }
}));

vendorsRouter.patch("/api/admin/vendors/:id/status", authenticateToken, authorizeRoles("admin"), asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const status = String(request.body.status || "");
  const verificationStatus = { Verified: "approved", Pending: "pending", Review: "review" }[status];
  if (!verificationStatus && status !== "Suspended") {
    return response.status(400).json({ error: "Status must be Verified, Pending, Review, or Suspended." });
  }

  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const current = await client.query("SELECT user_id, verification_status FROM vendors WHERE id = $1 FOR UPDATE", [request.params.id]);
    if (!current.rows.length) {
      await client.query("ROLLBACK");
      return response.status(404).json({ error: "Vendor not found." });
    }
    const vendor = current.rows[0];
    const nextVerification = verificationStatus || vendor.verification_status;
    const accountStatus = status === "Suspended" ? "suspended" : status === "Verified" ? "active" : "pending_approval";
    const updated = await client.query(
      "UPDATE vendors SET verification_status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, user_id, business_name, verification_status, created_at",
      [nextVerification, request.params.id]
    );
    const user = await client.query("UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING email, full_name, status", [accountStatus, vendor.user_id]);
    await client.query("COMMIT");
    if (accountStatus !== "active") disconnectUser(request.io, vendor.user_id);
    await recordAudit(request.user, { action: "vendor.status", targetType: "vendor", targetId: request.params.id, detail: `Set vendor ${updated.rows[0].business_name} to ${status}.` });
    return response.json({ vendor: { ...updated.rows[0], ...user.rows[0], account_status: user.rows[0]?.status } });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}));

vendorsRouter.post("/api/vendors", authenticateToken, authorizeRoles("vendor", "admin"), asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const { userId, businessName, registrationNumber, description, documents = [] } = request.body;
  const effectiveUserId = request.user.role === "admin" ? userId : request.user.id;

  if (!effectiveUserId || !businessName) {
    return response.status(400).json({ error: "userId and businessName are required." });
  }

  if (request.user.role !== "admin") {
    if (userId && String(userId) !== String(request.user.id)) {
      return response.status(403).json({ error: "You can only create a vendor profile for your own account." });
    }

    const vendorResult = await query("SELECT id, user_id FROM vendors WHERE user_id = $1", [request.user.id]);
    const existing = vendorResult.rows[0];
    if (existing) {
      return response.status(403).json({ error: "A vendor profile already exists for this account." });
    }
  } else {
    const userResult = await query("SELECT id FROM users WHERE id = $1", [effectiveUserId]);
    if (userResult.rows.length === 0) {
      return response.status(404).json({ error: "User not found." });
    }
  }

  const result = await query(
    "INSERT INTO vendors (user_id, business_name, registration_number, description, documents) VALUES ($1, $2, $3, $4, $5) RETURNING *",
    [effectiveUserId, businessName, registrationNumber || null, description || null, JSON.stringify(documents)]
  );
  response.status(201).json({ vendor: result.rows[0] });
}));

// Admin only: rows include emails, registration numbers, account status and sales totals.
vendorsRouter.get("/api/vendors", authenticateToken, authorizeRoles("admin"), asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const page = Math.max(1, parseInt(request.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(request.query.limit) || 20));
  const offset = (page - 1) * limit;
  const countResult = await query("SELECT COUNT(*) FROM vendors v JOIN users u ON u.id = v.user_id");
  const total = parseInt(countResult.rows[0].count, 10);
  const result = await query(
    `SELECT v.*, u.email, u.full_name, u.status AS account_status,
       COALESCE(order_totals.order_count, 0)::int AS order_count,
       COALESCE(order_totals.total_value, 0)::numeric AS total_value
     FROM vendors v
     JOIN users u ON u.id = v.user_id
     LEFT JOIN LATERAL (
       SELECT COUNT(*) AS order_count, SUM(o.total_amount) AS total_value
       FROM orders o WHERE o.vendor_id = v.id
     ) order_totals ON TRUE
     ORDER BY v.created_at DESC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  response.json({ data: result.rows, meta: { total, page, limit, pages: Math.ceil(total / limit) } });
}));

// Totals for the vendor dashboard, counted in the database rather than from a page of rows.
vendorsRouter.get("/api/vendor/summary", authenticateToken, authorizeRoles("vendor"), asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const result = await query(
    `SELECT
       (SELECT COALESCE(SUM(total_amount), 0)::float8 FROM orders WHERE vendor_id = v.id AND status <> 'cancelled') AS sales,
       (SELECT COUNT(*)::int FROM orders WHERE vendor_id = v.id AND status IN ('vendor_approval', 'processing')) AS "newOrders",
       (SELECT COUNT(*)::int FROM orders WHERE vendor_id = v.id AND status = 'manufacturing') AS "activeWorks",
       (SELECT COUNT(*)::int FROM products WHERE vendor_id = v.id AND status = 'published') AS "publishedProducts",
       (SELECT COUNT(*)::int FROM products WHERE vendor_id = v.id AND status <> 'archived' AND stock_quantity <= 10) AS "lowStock",
       (SELECT COUNT(*)::int FROM quotations WHERE vendor_id = v.id AND status IN ('draft', 'sent')) AS "openQuotations"
     FROM vendors v WHERE v.user_id = $1`,
    [request.user.id]
  );
  if (!result.rows[0]) return response.status(404).json({ error: "Vendor profile not found." });
  response.json({ summary: result.rows[0] });
}));

vendorsRouter.get("/api/vendors/me/documents", authenticateToken, authorizeRoles("vendor", "admin"), asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });

  const vendorResult = await query("SELECT id FROM vendors WHERE user_id = $1", [request.user.id]);
  const vendor = vendorResult.rows[0];
  if (!vendor) {
    return response.json({ documents: [], meta: { total: 0, page: 1, limit: 20, pages: 0 } });
  }

  const page = Math.max(1, parseInt(request.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(request.query.limit) || 20));
  const offset = (page - 1) * limit;

  const countResult = await query("SELECT COUNT(*) FROM uploaded_files WHERE entity_type = 'vendor' AND entity_id = $1", [vendor.id]);
  const total = parseInt(countResult.rows[0].count, 10);

  const result = await query(
    "SELECT * FROM uploaded_files WHERE entity_type = 'vendor' AND entity_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3",
    [vendor.id, limit, offset]
  );

  const documents = result.rows.map((row) => ({
    id: row.id,
    originalName: row.original_name,
    storedName: row.stored_name,
    mimeType: row.mime_type,
    size: row.size_bytes,
    url: `/api/uploads/vendor/${row.stored_name}`,
    createdAt: row.created_at,
  }));

  response.json({ documents, meta: { total, page, limit, pages: Math.ceil(total / limit) } });
}));

vendorsRouter.get("/api/vendors/:id/documents", authenticateToken, authorizeRoles("vendor", "admin"), asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const { id } = request.params;

  if (request.user.role !== "admin") {
    const vendorResult = await query("SELECT id FROM vendors WHERE user_id = $1", [request.user.id]);
    const vendor = vendorResult.rows[0];
    if (!vendor || String(vendor.id) !== String(id)) {
      return response.status(403).json({ error: "You can only view documents for your own vendor account." });
    }
  }

  const page = Math.max(1, parseInt(request.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(request.query.limit) || 20));
  const offset = (page - 1) * limit;

  const countResult = await query("SELECT COUNT(*) FROM uploaded_files WHERE entity_type = 'vendor' AND entity_id = $1", [id]);
  const total = parseInt(countResult.rows[0].count, 10);

  const result = await query(
    "SELECT * FROM uploaded_files WHERE entity_type = 'vendor' AND entity_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3",
    [id, limit, offset]
  );

  const documents = result.rows.map((row) => ({
    id: row.id,
    originalName: row.original_name,
    storedName: row.stored_name,
    mimeType: row.mime_type,
    size: row.size_bytes,
    url: `/api/uploads/vendor/${row.stored_name}`,
    createdAt: row.created_at,
  }));

  response.json({ documents, meta: { total, page, limit, pages: Math.ceil(total / limit) } });
}));

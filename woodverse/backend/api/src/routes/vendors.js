import { Router } from "express";
import { databaseConfigured, query } from "../db.js";
import { authenticateToken, authorizeRoles } from "../middleware/auth.js";
import { asyncHandler } from "../utils/helpers.js";

export const vendorsRouter = Router();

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

vendorsRouter.get("/api/vendors", authenticateToken, asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const page = Math.max(1, parseInt(request.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(request.query.limit) || 20));
  const offset = (page - 1) * limit;
  const countResult = await query("SELECT COUNT(*) FROM vendors v JOIN users u ON u.id = v.user_id");
  const total = parseInt(countResult.rows[0].count, 10);
  const result = await query(
    "SELECT v.*, u.email, u.full_name FROM vendors v JOIN users u ON u.id = v.user_id ORDER BY v.created_at DESC LIMIT $1 OFFSET $2",
    [limit, offset]
  );
  response.json({ data: result.rows, meta: { total, page, limit, pages: Math.ceil(total / limit) } });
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

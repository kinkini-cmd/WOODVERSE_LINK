import { Router } from "express";
import { databaseConfigured, query } from "../db.js";
import { authenticateToken, isAdmin } from "../middleware/auth.js";
import { asyncHandler } from "../utils/helpers.js";

export const adminRouter = Router();

adminRouter.use("/api/admin", authenticateToken, isAdmin);

// #2 Real aggregated KPIs from PostgreSQL
adminRouter.get("/api/admin/metrics", asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });

  const [ordersRes, usersRes, vendorsRes, productsRes] = await Promise.all([
    query("SELECT COUNT(*)::int AS total_orders, COALESCE(SUM(total_amount), 0)::numeric AS total_revenue FROM orders"),
    query("SELECT role, COUNT(*)::int AS count FROM users GROUP BY role"),
    query("SELECT verification_status, COUNT(*)::int AS count FROM vendors GROUP BY verification_status"),
    query("SELECT COUNT(*)::int AS total_products FROM products"),
  ]);

  const roleCounts = Object.fromEntries(usersRes.rows.map((r) => [r.role, r.count]));
  const vendorCounts = Object.fromEntries(vendorsRes.rows.map((r) => [r.verification_status, r.count]));

  response.json({
    totalRevenue: Number(ordersRes.rows[0]?.total_revenue || 0),
    totalOrders: ordersRes.rows[0]?.total_orders || 0,
    totalProducts: productsRes.rows[0]?.total_products || 0,
    customers: roleCounts.customer || 0,
    suppliers: roleCounts.supplier || 0,
    activeVendors: vendorCounts.approved || 0,
    pendingApprovals: (vendorCounts.pending || 0) + (vendorCounts.review || 0),
  });
}));

// #3 Real dependency health probes (PostgreSQL + AI Service)
adminRouter.get("/api/admin/system-health", asyncHandler(async (request, response) => {
  const aiServiceUrl = process.env.AI_SERVICE_URL || "http://localhost:8000";
  const aiApiKey = process.env.AI_SERVICE_API_KEY || "";

  let dbHealth = { label: "PostgreSQL Database", status: "Not Configured", value: 0, latencyMs: null };
  if (databaseConfigured) {
    const start = Date.now();
    try {
      await query("SELECT 1");
      const latencyMs = Date.now() - start;
      dbHealth = { label: "PostgreSQL Database", status: "Optimal", value: 100, latencyMs };
    } catch {
      dbHealth = { label: "PostgreSQL Database", status: "Degraded", value: 30, latencyMs: Date.now() - start };
    }
  }

  let aiHealth = { label: "AI NLU Service", status: "Unreachable", value: 0, latencyMs: null };
  const aiStart = Date.now();
  try {
    const res = await fetch(`${aiServiceUrl}/health`, {
      headers: aiApiKey ? { "x-api-key": aiApiKey } : {},
      signal: AbortSignal.timeout(3000),
    });
    const latencyMs = Date.now() - aiStart;
    if (res.ok) {
      aiHealth = { label: "AI NLU Service", status: "Optimal", value: 100, latencyMs };
    } else if (res.status === 403 || res.status === 503) {
      aiHealth = { label: "AI NLU Service", status: "Auth/Config", value: 70, latencyMs };
    } else {
      aiHealth = { label: "AI NLU Service", status: "Degraded", value: 40, latencyMs };
    }
  } catch {
    aiHealth = { label: "AI NLU Service", status: "Offline", value: 0, latencyMs: Date.now() - aiStart };
  }

  response.json({
    api: { label: "Express API", status: "Active", value: 100 },
    database: dbHealth,
    aiService: aiHealth,
  });
}));

// #4 Persistent Audit Logs
adminRouter.get("/api/admin/audit-logs", asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const result = await query(
    "SELECT id, actor_name, action, target_type, target_id, detail, created_at FROM admin_audit_logs ORDER BY created_at DESC LIMIT 50"
  );
  response.json({ data: result.rows });
}));

adminRouter.post("/api/admin/audit-logs", asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const { action = "admin.action", targetType = null, targetId = null, detail } = request.body;
  if (!detail) return response.status(400).json({ error: "detail is required." });
  const result = await query(
    "INSERT INTO admin_audit_logs (actor_id, actor_name, action, target_type, target_id, detail) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, actor_name, action, target_type, target_id, detail, created_at",
    [request.user.id, request.user.full_name || "Admin", action, targetType, targetId, detail]
  );
  response.status(201).json({ entry: result.rows[0] });
}));

// #4 Persistent Admin Notifications (+ Socket.IO broadcast)
adminRouter.get("/api/admin/notifications", asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const result = await query(
    "SELECT id, audience, priority, title, message, created_at FROM admin_notifications ORDER BY created_at DESC LIMIT 50"
  );
  response.json({ data: result.rows });
}));

adminRouter.post("/api/admin/notifications", asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const { audience = "All", priority = "Normal", title, message } = request.body;
  if (!title || !message) return response.status(400).json({ error: "title and message are required." });

  const result = await query(
    "INSERT INTO admin_notifications (audience, priority, title, message, created_by) VALUES ($1, $2, $3, $4, $5) RETURNING id, audience, priority, title, message, created_at",
    [audience, priority, title, message, request.user.id]
  );
  const notification = result.rows[0];
  if (request.io) {
    request.io.to("woodverse-notifications").emit("notification:event", notification);
  }
  response.status(201).json({ notification });
}));

// #4 Support Tickets
adminRouter.get("/api/admin/support-tickets", asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const result = await query(
    "SELECT id, subject, status, created_at FROM admin_support_tickets ORDER BY created_at DESC LIMIT 50"
  );
  response.json({ data: result.rows });
}));

adminRouter.post("/api/admin/support-tickets", asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const subject = request.body?.subject?.trim() || "Admin dashboard support request";
  const result = await query(
    "INSERT INTO admin_support_tickets (created_by, subject) VALUES ($1, $2) RETURNING id, subject, status, created_at",
    [request.user.id, subject]
  );
  response.status(201).json({ ticket: result.rows[0] });
}));

// #5 Platform Settings
adminRouter.get("/api/admin/settings", asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const result = await query("SELECT value_json, updated_at FROM platform_settings WHERE key = 'global'");
  response.json({ settings: result.rows[0]?.value_json || null, updatedAt: result.rows[0]?.updated_at || null });
}));

adminRouter.put("/api/admin/settings", asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const { settings } = request.body;
  if (!settings || typeof settings !== "object") return response.status(400).json({ error: "settings object is required." });
  const result = await query(
    `INSERT INTO platform_settings (key, value_json, updated_by, updated_at)
     VALUES ('global', $1::jsonb, $2, NOW())
     ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json, updated_by = EXCLUDED.updated_by, updated_at = NOW()
     RETURNING value_json, updated_at`,
    [JSON.stringify(settings), request.user.id]
  );
  response.json({ settings: result.rows[0].value_json, updatedAt: result.rows[0].updated_at });
}));

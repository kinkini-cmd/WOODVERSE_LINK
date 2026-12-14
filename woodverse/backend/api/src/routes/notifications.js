import { Router } from "express";
import { databaseConfigured, query } from "../db.js";
import { asyncHandler, currentTime } from "../utils/helpers.js";
import { authenticateToken, authorizeRoles, isAdmin } from "../middleware/auth.js";

export const notificationsRouter = Router();

notificationsRouter.get("/api/notifications/me", authenticateToken, authorizeRoles("customer"), asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const result = await query(
    `SELECT id, category, title, message, href, read_at, created_at
       FROM user_notifications
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT 50`,
    [request.user.id]
  );
  response.json({ notifications: result.rows, unreadCount: result.rows.filter((item) => !item.read_at).length });
}));

notificationsRouter.patch("/api/notifications/me/:id/read", authenticateToken, authorizeRoles("customer"), asyncHandler(async (request, response) => {
  if (!databaseConfigured) return response.status(503).json({ error: "PostgreSQL is not configured." });
  const result = await query(
    "UPDATE user_notifications SET read_at = COALESCE(read_at, NOW()) WHERE id = $1 AND user_id = $2 RETURNING id, read_at",
    [request.params.id, request.user.id]
  );
  if (!result.rows[0]) return response.status(404).json({ error: "Notification not found." });
  response.json({ notification: result.rows[0] });
}));

notificationsRouter.post("/api/notifications", authenticateToken, isAdmin, (request, response, next) => {
  const notification = {
    id: `notice-${Date.now()}`,
    audience: request.body.audience || "Vendor",
    source: request.body.source || "WoodVerse API",
    title: request.body.title || "WoodVerse notification",
    message: request.body.message || "A WoodVerse event was created.",
    time: currentTime(),
  };
  if (request.io) {
    const room = "woodverse-notifications";
    request.io.to(room).emit("notification:event", notification);
  }
  response.status(201).json(notification);
});

import { query } from "../db.js";

/**
 * Records an admin action. Called by the server after the action succeeds, so an entry
 * always reflects a real change and names the signed-in admin. A failure to log is
 * reported but does not undo or fail the action.
 */
export async function recordAudit(actor, { action, targetType = null, targetId = null, detail }) {
  if (actor?.role !== "admin") return;
  try {
    await query(
      "INSERT INTO admin_audit_logs (actor_id, actor_name, action, target_type, target_id, detail) VALUES ($1, $2, $3, $4, $5, $6)",
      [actor.id, actor.fullName || actor.email || "Admin", action, targetType, targetId, detail]
    );
  } catch (error) {
    console.error("[audit] could not record", action, error.message);
  }
}

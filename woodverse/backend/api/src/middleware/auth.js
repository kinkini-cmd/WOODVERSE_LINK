import { databaseConfigured, query } from "../db.js";
import { verifyToken } from "../utils/auth.js";
import { authorizeRoles, isAdmin } from "./rbac.js";

export { authorizeRoles, isAdmin };

export const ACCESS_COOKIE = "woodverse_token";

/** Returns why an account may not use the platform, or null when it is active. */
export function accountBlocked(user) {
  if (user.status === "suspended") return "Account is suspended.";
  if (user.status === "pending_approval") return "Your account is still waiting for admin approval.";
  return null;
}

/**
 * Turns a token into the current user, or an error message.
 *
 * A token stays valid for days, so the role and status inside it can be out of date.
 * The database is read each time so that suspending an account, or changing its role,
 * takes effect immediately. HTTP routes and Socket.IO share this check.
 */
export async function resolveSession(token) {
  const decoded = token ? verifyToken(token) : null;
  // Tokens minted for one purpose, such as a password reset, are not login sessions.
  if (!decoded || decoded.purpose) return { error: "Invalid or expired token." };
  if (!databaseConfigured) return { user: decoded };

  const result = await query("SELECT id, email, full_name, role, status FROM users WHERE id = $1", [decoded.id]);
  const row = result.rows[0];
  if (!row) return { error: "User not found." };
  const blocked = accountBlocked(row);
  if (blocked) return { error: blocked };
  return { user: { id: row.id, email: row.email, role: row.role, fullName: row.full_name, status: row.status } };
}

function readToken(request) {
  // Prefer the HttpOnly cookie; fall back to a Bearer header for non-browser callers.
  const cookie = request.cookies?.[ACCESS_COOKIE];
  if (cookie) return cookie;
  const header = request.headers.authorization;
  return header?.startsWith("Bearer ") ? header.slice(7) : null;
}

export async function authenticateToken(request, response, next) {
  const token = readToken(request);
  if (!token) return response.status(401).json({ error: "Missing or invalid authorization token." });
  try {
    const { user, error } = await resolveSession(token);
    // 401, not 403: the browser drops its saved session on a 401.
    if (error) return response.status(401).json({ error });
    request.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

/** For public routes that show more to signed-in users. A bad token counts as signed out. */
export async function optionalAuth(request, response, next) {
  const token = readToken(request);
  if (!token) return next();
  try {
    const { user } = await resolveSession(token);
    if (user) request.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

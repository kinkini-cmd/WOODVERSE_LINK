import { Router } from "express";
import { databaseConfigured, query, withTransaction } from "../db.js";
import bcrypt from "bcryptjs";
import config from "../config.js";
import { signToken, signRefreshToken, verifyRefreshToken } from "../utils/auth.js";
import { ACCESS_COOKIE, accountBlocked, authenticateToken } from "../middleware/auth.js";
import { devAccounts, devPassword } from "../data/memory.js";

export const authRouter = Router();

// Without a database the portals would be unreachable, because every one of them is
// gated on a role that only a real login can supply. So login falls back to the seeded
// accounts in data/memory.js, the same way the catalog route serves memory products.
//
// This is a development convenience only. In production a missing DATABASE_URL must
// still fail loudly rather than hand out a token for a well known password.
const devAccountsEnabled = !databaseConfigured && process.env.NODE_ENV !== "production";

// Logged once at boot so the credentials do not have to be guessed or read out of the
// source when a developer needs to get into a portal.
export const devCredentials = devAccounts.map((user) => ({ email: user.email, password: devPassword }));

// Public self-registration. "admin" is deliberately not accepted: an admin account can
// only be created by another admin through POST /api/users.
const SELF_REGISTER_ROLES = new Set(["customer", "vendor", "supplier"]);

// Cookie names and options used across all auth endpoints.
const COOKIE_OPTS = {
  httpOnly: true,
  secure: config.NODE_ENV === "production" || config.COOKIE_SAMESITE === "none",
  sameSite: config.COOKIE_SAMESITE,
};
const REFRESH_COOKIE = "woodverse_refresh";

authRouter.post("/api/auth/register", async (request, response) => {
  if (!databaseConfigured) {
    return response.status(503).json({
      error: "PostgreSQL is not configured.",
    });
  }

  const { email, fullName, password, role = "customer", businessName, documents = [] } = request.body;

  const normalizedEmail = String(email || "").trim().toLowerCase();
  const normalizedName = String(fullName || "").trim();
  const rawPassword = String(password || "");
  const requestedRole = String(role || "customer").trim().toLowerCase();

  if (!SELF_REGISTER_ROLES.has(requestedRole)) {
    return response.status(400).json({
      error: `role must be one of: ${[...SELF_REGISTER_ROLES].join(", ")}.`,
    });
  }

  if (!normalizedEmail || !normalizedName || !rawPassword) {
    return response.status(400).json({
      error: "Email, full name, and password are required.",
    });
  }

  if (rawPassword.length < 8) {
    return response.status(400).json({
      error: "Password must be at least 8 characters.",
    });
  }

  try {
    const existingUser = await query(
      "SELECT id FROM users WHERE email = $1",
      [normalizedEmail]
    );

    if (existingUser.rows.length > 0) {
      return response.status(409).json({
        error: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(rawPassword, 12);
    // Vendor and supplier accounts stay pending until an admin approves them, so a
    // freshly registered business account cannot immediately act as one.
    const isCustomer = requestedRole === "customer";
    const status = isCustomer ? "active" : "pending_approval";

    // One transaction, so a failed vendor profile cannot leave an unusable account behind.
    const user = await withTransaction(async (client) => {
      const result = await client.query(
        `INSERT INTO users
          (email, full_name, role, password_hash, status)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, email, full_name, role, status, created_at`,
        [normalizedEmail, normalizedName, requestedRole, passwordHash, status]
      );
      const created = result.rows[0];
      if (requestedRole === "vendor") {
        // These are only the file names chosen at sign-up. The files themselves are
        // uploaded through /api/uploads/vendor once the account is active.
        await client.query(
          `INSERT INTO vendors (user_id, business_name, documents, verification_status)
           VALUES ($1, $2, $3, 'pending')`,
          [created.id, String(businessName || `${normalizedName}'s business`).slice(0, 200), JSON.stringify(Array.isArray(documents) ? documents : [])]
        );
      }
      return created;
    });

    const publicUser = {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      status: user.status,
    };

    // An account waiting for approval gets no session. It signs in once approved.
    const pendingMessage = accountBlocked(user);
    if (pendingMessage) return response.status(201).json({ user: publicUser, message: pendingMessage });

    const token = signToken({ id: user.id, email: user.email, role: user.role, fullName: user.full_name });
    const refreshToken = signRefreshToken(user.id);
    response.cookie(ACCESS_COOKIE, token, { ...COOKIE_OPTS, maxAge: 7 * 24 * 60 * 60 * 1000 });
    response.cookie(REFRESH_COOKIE, refreshToken, { ...COOKIE_OPTS, maxAge: 24 * 60 * 60 * 1000 });

    return response.status(201).json({ token, user: publicUser });
  } catch (error) {
    if (error.code === "23505") {
      return response.status(409).json({
        error: "An account with this email already exists.",
      });
    }

    console.error(error);
    return response.status(500).json({
      error: "Internal server error",
    });
  }
});


authRouter.post("/api/auth/login", async (request, response) => {
  if (!databaseConfigured && !devAccountsEnabled) {
    return response.status(503).json({ error: "PostgreSQL is not configured." });
  }
  const { email, password, rememberMe } = request.body;
  if (!email || !password) return response.status(400).json({ error: "Email and password are required." });

  try {
    // FIX SEC-002: trim email before lookup to match the registration path
    const normalizedEmail = String(email).trim().toLowerCase();

    const user = databaseConfigured
      ? (await query("SELECT id, email, full_name, role, password_hash, status FROM users WHERE email = $1", [normalizedEmail])).rows[0]
      : devAccounts.find((candidate) => candidate.email === normalizedEmail);

    if (!user || !user.password_hash) {
      return response.status(401).json({ error: "Invalid email or password." });
    }
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return response.status(401).json({ error: "Invalid email or password." });
    }
    const blocked = accountBlocked(user);
    if (blocked) {
      return response.status(403).json({ error: blocked });
    }

    const token = signToken({ id: user.id, email: user.email, role: user.role, fullName: user.full_name });
    const remember = Boolean(rememberMe);
    const refreshToken = signRefreshToken(user.id, remember);

    response.cookie(ACCESS_COOKIE, token, { ...COOKIE_OPTS, maxAge: 7 * 24 * 60 * 60 * 1000 });
    response.cookie(REFRESH_COOKIE, refreshToken, { ...COOKIE_OPTS, maxAge: remember ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000 });

    response.json({
      token,
      user: { id: user.id, email: user.email, fullName: user.full_name, role: user.role, status: user.status },
      source: databaseConfigured ? "postgresql" : "memory",
    });
  } catch (error) {
    console.error(error);
    response.status(500).json({ error: "Internal server error" });
  }
});

// FIX BUG-002: Re-fetch the full user record so the new access token carries the
// correct role, email and fullName — not just the bare id stored in the refresh token.
authRouter.post("/api/auth/refresh", async (request, response) => {
  const refreshToken = request.cookies?.[REFRESH_COOKIE];
  if (!refreshToken) return response.status(401).json({ error: "No refresh token." });

  const decoded = verifyRefreshToken(refreshToken);
  if (!decoded) {
    response.clearCookie(ACCESS_COOKIE, COOKIE_OPTS);
    response.clearCookie(REFRESH_COOKIE, COOKIE_OPTS);
    return response.status(401).json({ error: "Refresh token invalid or expired." });
  }

  try {
    let user;
    if (databaseConfigured) {
      const result = await query(
        "SELECT id, email, full_name, role, status FROM users WHERE id = $1",
        [decoded.id]
      );
      user = result.rows[0];
      if (!user) {
        response.clearCookie(ACCESS_COOKIE, COOKIE_OPTS);
        response.clearCookie(REFRESH_COOKIE, COOKIE_OPTS);
        return response.status(401).json({ error: "User no longer exists." });
      }
      const blocked = accountBlocked(user);
      if (blocked) {
        response.clearCookie(ACCESS_COOKIE, COOKIE_OPTS);
        response.clearCookie(REFRESH_COOKIE, COOKIE_OPTS);
        return response.status(403).json({ error: blocked });
      }
    } else {
      // Dev / no-database mode: look up from in-memory seed accounts.
      const devUser = devAccounts.find((a) => a.id === decoded.id);
      if (!devUser) {
        response.clearCookie(ACCESS_COOKIE, COOKIE_OPTS);
        response.clearCookie(REFRESH_COOKIE, COOKIE_OPTS);
        return response.status(401).json({ error: "User no longer exists." });
      }
      user = devUser;
    }

    const newToken = signToken({
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.full_name,
    });
    response.cookie(ACCESS_COOKIE, newToken, { ...COOKIE_OPTS, maxAge: 7 * 24 * 60 * 60 * 1000 });
    return response.json({ ok: true });
  } catch (error) {
    console.error(error);
    return response.status(500).json({ error: "Internal server error" });
  }
});

authRouter.post("/api/auth/logout", (request, response) => {
  response.clearCookie(ACCESS_COOKIE, COOKIE_OPTS);
  response.clearCookie(REFRESH_COOKIE, COOKIE_OPTS);
  response.json({ ok: true });
});

// authenticateToken has already re-read the account, so request.user is current.
authRouter.get("/api/auth/me", authenticateToken, (request, response) => {
  const { id, email, role, fullName, status } = request.user;
  response.json({ user: { id, email, role, fullName, status } });
});

// Reset emails need an email provider, which is not set up yet. Say so plainly rather
// than claim that a message was sent.
authRouter.post("/api/auth/forgot-password", (request, response) => {
  response.status(501).json({
    error: "Password reset by email is not available yet. Please contact support.",
    code: "PASSWORD_RESET_UNAVAILABLE",
  });
});

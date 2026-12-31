import config from "../config.js";

const allowed = new Set(config.CORS_ORIGINS);

/**
 * Whether a browser on this origin may act on the API.
 * Requests with no Origin header come from servers and tools, not from another website.
 */
export function isTrustedOrigin(origin, host) {
  if (!origin || allowed.has(origin)) return true;
  if (config.NODE_ENV === "development") return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Stops other websites from using a visitor's login cookie to change data. */
export function requireTrustedOrigin(request, response, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return next();
  if (isTrustedOrigin(request.headers.origin, request.headers.host)) return next();
  return response.status(403).json({ error: "This website is not allowed to use the API." });
}

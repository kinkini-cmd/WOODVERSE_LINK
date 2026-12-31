import http from "node:http";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import path from "node:path";
import { fileURLToPath } from "node:url";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import { Server } from "socket.io";
import config from "./config.js";
import { initializeDatabase, getPool } from "./db.js";
import { registerRoutes } from "./routes/index.js";
import { registerSocketHandlers } from "./socket.js";
import { devCredentials } from "./routes/auth.js";
import { isTrustedOrigin, requireTrustedOrigin } from "./utils/origins.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const port = config.PORT;
const configuredOrigins = config.CORS_ORIGINS;

const app = express();
app.use(helmet());
app.use(cors({ origin: configuredOrigins, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.set("trust proxy", 1);

app.use("/api", requireTrustedOrigin);

// Only endpoints that take a password guess, create an account or send email are strict.
// Session checks run on every page load and must not use up the sign-in allowance.
app.use(
  ["/api/auth/login", "/api/auth/register", "/api/auth/forgot-password"],
  rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    max: config.RATE_LIMIT_MAX,
    message: { error: "Too many authentication attempts. Try again later." },
  })
);
app.use(
  "/api",
  rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    max: config.API_RATE_LIMIT_MAX,
    skip: (request) => request.path === "/health",
    message: { error: "Too many requests. Try again in a few minutes." },
  })
);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: configuredOrigins,
    methods: ["GET", "POST"],
    credentials: true,
  },
  // CORS does not cover WebSocket connections, so the origin is checked here as well.
  allowRequest: (request, callback) => {
    callback(null, isTrustedOrigin(request.headers.origin, request.headers.host));
  },
});

registerRoutes(app, io);
registerSocketHandlers(io);

// Global Express error handler — must be 4-argument to be recognized as error middleware
app.use((err, req, res, next) => {
  console.error("[error]", err);
  const databaseErrors = {
    "23505": { status: 409, code: "CONFLICT", message: "A record with these values already exists." },
    "23503": { status: 400, code: "INVALID_REFERENCE", message: "A referenced record does not exist." },
    "22P02": { status: 400, code: "INVALID_VALUE", message: "A supplied value is invalid." },
    "23514": { status: 400, code: "INVALID_VALUE", message: "A supplied value is invalid." },
  };
  const databaseError = databaseErrors[err.code];
  const status = databaseError?.status || err.statusCode || err.status || 500;
  const message = databaseError?.message || (status >= 500 ? "Internal server error" : err.message);
  const code = databaseError?.code || (status < 500 ? err.code : undefined);
  res.status(status).json({ error: message, ...(code ? { code } : {}) });
});

const frontendDistPath = path.join(__dirname, "..", "..", "..", "frontend", "dist");
if (process.env.NODE_ENV === "production") {
  app.use(express.static(frontendDistPath));
  app.get("*", (request, response) => {
    if (request.path.startsWith("/api")) {
      return response.status(404).json({ error: "Not found" });
    }
    response.sendFile(path.join(frontendDistPath, "index.html"));
  });
}

process.on("unhandledRejection", (reason) => console.error("[unhandledRejection]", reason));
process.on("uncaughtException", (err) => {
  console.error("[uncaughtException]", err);
  process.exit(1);
});

function shutdown(signal) {
  console.log("Received " + signal + ", shutting down...");
  setTimeout(() => {
    console.error("Graceful shutdown timed out, forcing exit");
    process.exit(1);
  }, 10000).unref();
  // Closing Socket.IO also closes the HTTP server it is attached to.
  io.close(async () => {
    await getPool()?.end().catch(() => {});
    console.log("Graceful shutdown complete");
    process.exit(0);
  });
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

let databaseState = "not_configured";
try {
  const result = await initializeDatabase();
  if (result.initialized) databaseState = "ready";
} catch (error) {
  console.error(`[db] ${error.message}`);
  // Serving with a missing or half-updated schema would fail in less obvious ways.
  if (config.NODE_ENV === "production") process.exit(1);
  databaseState = "error";
}

server.listen(port, "0.0.0.0", () => {
  console.log(`WoodVerse Express API and Socket.IO server running on http://localhost:${port}`);
  console.log(`PostgreSQL database: ${databaseState}`);
  if (databaseState === "not_configured" && config.NODE_ENV !== "production") {
    console.log("No database, so login falls back to seeded in-memory accounts:");
    for (const account of devCredentials) console.log(`  ${account.email} / ${account.password}`);
  }
});

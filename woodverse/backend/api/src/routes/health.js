import { Router } from "express";
import { databaseStatus, query } from "../db.js";

export const healthRouter = Router();

// Always 200 while the process is serving, so a short database outage does not make the
// host restart the API. The database field reports the real state.
healthRouter.get(["/health", "/api/health"], async (request, response) => {
  response.json({
    ok: true,
    service: "woodverse-api",
    framework: "express",
    realtime: "socket.io",
    database: await databaseStatus(),
  });
});

healthRouter.get("/api/db/health", async (request, response) => {
  const status = await databaseStatus();
  if (status === "not_configured") {
    return response.status(503).json({ ok: false, database: status, message: "Set DATABASE_URL to connect PostgreSQL." });
  }
  if (status !== "ready") return response.status(503).json({ ok: false, database: status });
  const result = await query("SELECT NOW() AS server_time");
  return response.json({ ok: true, database: "postgresql", serverTime: result.rows[0].server_time });
});

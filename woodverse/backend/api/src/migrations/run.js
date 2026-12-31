#!/usr/bin/env node
// Uses the same connection settings and runner as the API, so SSL behaves the same way.
import { databaseConfigured, getPool, runMigrations } from "../db.js";

if (!databaseConfigured) {
  console.error("[migrate] Set DATABASE_URL first.");
  process.exit(1);
}

try {
  const applied = await runMigrations();
  console.log(applied.length ? `[migrate] Applied: ${applied.join(", ")}` : "[migrate] Already up to date.");
} catch (error) {
  console.error("[migrate]", error.message);
  process.exitCode = 1;
} finally {
  await getPool().end();
}

import { readdir, readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import dns from "node:dns";
import { fileURLToPath } from "node:url";
import { Pool } from "pg";
import config from "./config.js";

dns.setDefaultResultOrder("ipv4first");

export const databaseConfigured = Boolean(config.DATABASE_URL);

function sslOptions() {
  if (!config.DB_SSL) return undefined;
  const ca = config.DB_SSL_CA || (config.DB_SSL_CA_FILE ? readFileSync(config.DB_SSL_CA_FILE, "utf8") : undefined);
  if (ca) return { ca, rejectUnauthorized: true };
  if (config.DB_SSL_VERIFY) return { rejectUnauthorized: true };
  console.warn("[db] The connection is encrypted, but the server certificate is not checked. Set DB_SSL_CA or DB_SSL_CA_FILE to verify it.");
  return { rejectUnauthorized: false };
}

function connectionString() {
  if (!config.SUPABASE_POOLER_HOST) return config.DATABASE_URL;
  const url = new URL(config.DATABASE_URL);
  url.hostname = config.SUPABASE_POOLER_HOST;
  url.port = "6543";
  return url.toString();
}

const pool = databaseConfigured
  ? new Pool({
      connectionString: connectionString(),
      max: config.DB_POOL_SIZE,
      ssl: sslOptions(),
      connectionTimeoutMillis: 8000,
      idleTimeoutMillis: 30000,
    })
  : null;

// An idle connection dropped by the server raises this. Without a listener it would crash
// the process; the pool simply opens a new connection for the next query.
pool?.on("error", (error) => console.error("[db] idle connection lost:", error.message));

export function getPool() {
  return pool;
}

export async function query(text, values = []) {
  if (!pool) throw new Error("DATABASE_URL is not configured");
  return pool.query(text, values);
}

/** Runs fn inside one transaction and rolls back if it throws. */
export async function withTransaction(fn) {
  if (!pool) throw new Error("DATABASE_URL is not configured");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/** Applies any migrations that have not run yet. Throws if one fails. */
export async function runMigrations(migrationsDir = new URL("./migrations/", import.meta.url)) {
  // Two servers starting together take turns, and the second one finds nothing left to do.
  const lock = "SELECT pg_advisory_xact_lock(hashtext('woodverse_migrations'))";
  await withTransaction(async (client) => {
    await client.query(lock);
    await client.query(
      "CREATE TABLE IF NOT EXISTS _migrations (id SERIAL PRIMARY KEY, name TEXT NOT NULL UNIQUE, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())"
    );
  });
  const files = (await readdir(fileURLToPath(migrationsDir))).filter((file) => file.endsWith(".sql")).sort();
  const applied = [];
  for (const file of files) {
    const sql = await readFile(fileURLToPath(new URL(file, migrationsDir)), "utf8");
    try {
      await withTransaction(async (client) => {
        await client.query(lock);
        const done = await client.query("SELECT 1 FROM _migrations WHERE name = $1", [file]);
        if (done.rows.length) return;
        await client.query(sql);
        await client.query("INSERT INTO _migrations (name) VALUES ($1)", [file]);
        applied.push(file);
      });
    } catch (error) {
      throw new Error(`Migration ${file} failed: ${error.message}`, { cause: error });
    }
  }
  return applied;
}

let migrated = false;

/** "not_configured", "error" (unreachable, or migrations incomplete) or "ready". */
export async function databaseStatus() {
  if (!databaseConfigured) return "not_configured";
  if (!migrated) return "error";
  let timer;
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("timed out")), 2000);
    });
    await Promise.race([query("SELECT 1"), timeout]);
    return "ready";
  } catch {
    return "error";
  } finally {
    clearTimeout(timer);
  }
}

export async function initializeDatabase() {
  if (!databaseConfigured) return { configured: false, initialized: false };
  try {
    for (const file of await runMigrations()) console.log("[db] Migration applied:", file);
  } catch (error) {
    if (/\.supabase\.co(:|\/|$)/.test(config.DATABASE_URL) && !config.SUPABASE_POOLER_HOST) {
      console.error("[db] Direct Supabase addresses often need IPv6. Use the pooler URL from Settings > Database > Connection Pooling.");
    }
    throw error;
  }
  migrated = true;
  return { configured: true, initialized: true };
}

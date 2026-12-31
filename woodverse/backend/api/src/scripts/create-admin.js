#!/usr/bin/env node
/**
 * Creates the first admin account. Admins cannot register through the website.
 *
 *   ADMIN_EMAIL=you@example.com ADMIN_NAME="Your Name" npm run create-admin
 *
 * The password is asked for, so it does not end up in your shell history. For an
 * unattended setup, pass it as ADMIN_PASSWORD instead.
 */
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import bcrypt from "bcryptjs";
import { databaseConfigured, getPool, query, runMigrations } from "../db.js";

async function askPassword() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  if (!process.stdin.isTTY) throw new Error("Set ADMIN_PASSWORD, or run this in a terminal.");
  process.stdout.write("Password (at least 12 characters, not shown): ");
  const hidden = new Writable({ write: (_chunk, _encoding, done) => done() });
  const reader = createInterface({ input: process.stdin, output: hidden, terminal: true });
  const password = await reader.question("");
  reader.close();
  process.stdout.write("\n");
  return password;
}

async function main() {
  if (!databaseConfigured) throw new Error("Set DATABASE_URL first.");
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const fullName = String(process.env.ADMIN_NAME || "").trim();
  if (!/^\S+@\S+\.\S+$/.test(email) || !fullName) throw new Error("Set ADMIN_EMAIL and ADMIN_NAME.");
  const password = await askPassword();
  if (password.length < 12) throw new Error("The password needs at least 12 characters.");

  await runMigrations();
  const result = await query(
    `INSERT INTO users (email, full_name, role, password_hash, status)
     VALUES ($1, $2, 'admin', $3, 'active')
     ON CONFLICT (email) DO NOTHING
     RETURNING id`,
    [email, fullName, await bcrypt.hash(password, 12)]
  );
  if (!result.rows[0]) throw new Error(`An account for ${email} already exists. It was not changed.`);
  console.log(`Admin ${email} created.`);
}

try {
  await main();
} catch (error) {
  console.error("[create-admin]", error.message);
  process.exitCode = 1;
} finally {
  await getPool()?.end();
}

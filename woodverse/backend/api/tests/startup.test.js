import { spawn } from "node:child_process";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import pg from "pg";
import { TEST_DATABASE_URL } from "./helpers.js";

const apiRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRATCH = "woodverse_startup_test";
const scratchUrl = () => {
  const url = new URL(TEST_DATABASE_URL);
  url.pathname = `/${SCRATCH}`;
  return url.toString();
};
let admin;

async function resetScratch() {
  await admin.query(`DROP DATABASE IF EXISTS ${SCRATCH} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${SCRATCH}`);
}

/** Runs a script and resolves when it exits, or when its output matches `until`. */
function run(script, env, until) {
  const child = spawn(process.execPath, [path.join(apiRoot, script)], {
    cwd: tmpdir(), // Away from any local .env file.
    env: { PATH: process.env.PATH, JWT_SECRET: "test", ...env },
  });
  return new Promise((resolve) => {
    let output = "";
    const onData = (chunk) => {
      output += chunk;
      if (until?.test(output)) resolve({ child, output });
    };
    child.stdout.on("data", onData);
    child.stderr.on("data", onData);
    child.on("exit", (code) => resolve({ child, output, code }));
  });
}

beforeAll(async () => {
  if (!TEST_DATABASE_URL) throw new Error("TEST_DATABASE_URL must be set to run integration tests.");
  admin = new pg.Client({ connectionString: TEST_DATABASE_URL });
  await admin.connect();
  await resetScratch();
});
afterAll(async () => {
  await admin?.query(`DROP DATABASE IF EXISTS ${SCRATCH} WITH (FORCE)`);
  await admin?.end();
});

describe("server startup", () => {
  it("runs without a database, limits origins, and does not count session checks as sign-ins", async () => {
    const PORT = "4391";
    const { child, output } = await run("src/server.js", { PORT, NODE_ENV: "test", WEB_ORIGIN: "https://shop.example/", COOKIE_SAMESITE: "none" }, /admin@woodverse/);
    try {
      expect(output).toContain("not_configured");
      const base = `http://127.0.0.1:${PORT}`;
      expect((await (await fetch(`${base}/api/health`)).json()).database).toBe("not_configured");

      const login = (origin) => fetch(`${base}/api/auth/login`, {
        method: "POST", headers: { "content-type": "application/json", origin },
        body: JSON.stringify({ email: "customer@woodverse.example", password: "WoodVerse@123" }),
      });
      const allowed = await login("https://shop.example");
      expect(allowed.status).toBe(200);
      expect(allowed.headers.get("access-control-allow-origin")).toBe("https://shop.example");
      expect(allowed.headers.get("set-cookie")).toMatch(/Secure; SameSite=None/);
      expect((await login("https://evil.example")).status).toBe(403);

      const checks = await Promise.all(Array.from({ length: 40 }, () => fetch(`${base}/api/auth/me`)));
      expect(checks.every((response) => response.status === 401)).toBe(true);
      expect((await login("https://shop.example")).status).toBe(200);

      const polling = (origin) => fetch(`${base}/socket.io/?EIO=4&transport=polling`, { headers: { origin } });
      expect((await polling("https://shop.example")).status).toBe(200);
      expect((await polling("https://evil.example")).status).toBe(403);
    } finally {
      child.kill("SIGTERM");
    }
  });

  it("migrates an empty database, then an existing one, and creates one admin", async () => {
    await resetScratch();
    const env = { DATABASE_URL: scratchUrl() };
    const [first, second] = await Promise.all([run("src/migrations/run.js", env), run("src/migrations/run.js", env)]);
    expect([first.code, second.code], first.output + second.output).toEqual([0, 0]);
    expect((await run("src/migrations/run.js", env)).output).toContain("Already up to date");

    const person = { ...env, ADMIN_EMAIL: "Boss@Example.com", ADMIN_NAME: "Boss", ADMIN_PASSWORD: "a-long-password" };
    expect((await run("src/scripts/create-admin.js", { ...person, ADMIN_PASSWORD: "short" })).code).toBe(1);
    expect((await run("src/scripts/create-admin.js", person)).output).toContain("boss@example.com created");
    const again = await run("src/scripts/create-admin.js", person);
    expect(again.code).toBe(1);
    expect(again.output).toContain("already exists");
  });

  it("stops in production, and reports an error in development, when a migration fails", async () => {
    await resetScratch();
    // A copy of the API with one broken migration. Packages resolve through a link to the real ones.
    const copy = await mkdtemp(path.join(tmpdir(), "woodverse-api-"));
    try {
      await cp(path.join(apiRoot, "src"), path.join(copy, "src"), { recursive: true });
      await cp(path.join(apiRoot, "package.json"), path.join(copy, "package.json"));
      await writeFile(path.join(copy, "src/migrations/999_broken.sql"), "CREATE TABLE half_done (id INT); SELECT nonsense;");
      const hooks = path.join(copy, "resolve.mjs");
      const parent = JSON.stringify(pathToFileURL(path.join(apiRoot, "src/server.js")).href);
      await writeFile(hooks, `import { registerHooks } from "node:module";
registerHooks({ resolve(specifier, context, next) {
  return /^[./]|^node:|^file:/.test(specifier) || !context.parentURL?.includes("woodverse-api-") ? next(specifier, context) : next(specifier, { ...context, parentURL: ${parent} });
} });`);
      const env = { DATABASE_URL: scratchUrl(), PORT: "4392", NODE_OPTIONS: `--import ${pathToFileURL(hooks).href}` };
      const script = path.relative(apiRoot, path.join(copy, "src/server.js"));

      const production = await run(script, { ...env, NODE_ENV: "production" });
      expect(production.code, production.output).toBe(1);
      expect(production.output).toContain("999_broken.sql failed");

      const development = await run(script, { ...env, NODE_ENV: "development" }, /PostgreSQL database: error/);
      try {
        expect((await (await fetch("http://127.0.0.1:4392/api/health")).json()).database).toBe("error");
        expect((await fetch("http://127.0.0.1:4392/api/db/health")).status).toBe(503);
      } finally {
        development.child.kill("SIGTERM");
      }
    } finally {
      await rm(copy, { recursive: true, force: true });
    }
  });
});

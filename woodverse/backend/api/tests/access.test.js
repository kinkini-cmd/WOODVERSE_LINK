import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import pg from "pg";
import { TEST_DATABASE_URL, ids, seed, startApp, tokenFor } from "./helpers.js";

const pool = new pg.Pool({ connectionString: TEST_DATABASE_URL });
let app;

beforeAll(async () => {
  if (!TEST_DATABASE_URL) throw new Error("TEST_DATABASE_URL must be set to run integration tests.");
  app = await startApp();
});
beforeEach(() => seed(pool));
afterAll(async () => {
  await app?.close();
  await pool.end();
});

describe("who can read an order", () => {
  it.each([
    ["customerA", 200], ["vendorUser", 200], ["admin", 200],
    ["customerB", 403], ["otherVendorUser", 403], ["supplier", 403],
  ])("%s gets %i", async (who, status) => {
    const placed = await app.call("POST", "/api/orders", {
      as: "customerA", body: { items: [{ id: ids.product, quantity: 1 }], shippingAddress: { line1: "Private Road" } },
    });
    const response = await app.call("GET", `/api/orders/${placed.body.orderId}`, { as: who });
    expect(response.status).toBe(status);
    if (status !== 200) expect(JSON.stringify(response.body)).not.toContain("Private Road");
  });
});

describe("account status", () => {
  it.each(["suspended", "pending_approval"])("a %s account is refused even with a valid token", async (status) => {
    expect((await app.call("GET", "/api/auth/me", { as: "vendorUser" })).status).toBe(200);
    await pool.query("UPDATE users SET status = $1 WHERE id = $2", [status, ids.vendorUser]);
    for (const path of ["/api/auth/me", "/api/orders", "/api/vendor/products"]) {
      expect((await app.call("GET", path, { as: "vendorUser" })).status).toBe(401);
    }
  });

  it("uses the role in the database, not the one in the token", async () => {
    const token = tokenFor("customerA", { role: "admin" });
    expect((await app.call("GET", "/api/users", { token })).status).toBe(403);
  });

  it("does not accept a single-purpose token as a login", async () => {
    const token = tokenFor("customerA", { purpose: "password_reset" });
    expect((await app.call("GET", "/api/auth/me", { token })).status).toBe(401);
  });

  it("gives no session to a new vendor until an admin approves them", async () => {
    const response = await app.call("POST", "/api/auth/register", {
      body: { email: "new@example.com", fullName: "New Vendor", password: "password123", role: "vendor" },
    });
    expect(response.status).toBe(201);
    expect(response.body.token).toBeUndefined();
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.body.user.status).toBe("pending_approval");
  });
});

describe("private lists", () => {
  it("only admins can list vendors", async () => {
    expect((await app.call("GET", "/api/vendors", { as: "admin" })).status).toBe(200);
    for (const who of ["customerA", "vendorUser", "supplier"]) {
      expect((await app.call("GET", "/api/vendors", { as: who })).status).toBe(403);
    }
  });

  it("only admins see unpublished products", async () => {
    const names = async (options) => (await app.call("GET", "/api/products", options)).body.data.map((row) => row.name);
    expect(await names()).toEqual(["Teak Table"]);
    expect(await names({ as: "otherVendorUser" })).toEqual(["Teak Table"]);
    expect(await names({ as: "admin" })).toContain("Secret Draft");
  });
});

describe("uploaded documents", () => {
  it("opens for its owner and admins, and nobody else", async () => {
    const form = new FormData();
    form.append("file", new Blob(["%PDF-1.4 test"], { type: "application/pdf" }), "licence.pdf");
    const uploaded = await app.call("POST", "/api/uploads/vendor", { as: "vendorUser", form });
    expect(uploaded.status).toBe(201);
    const { url, id } = uploaded.body.file;
    try {
      expect((await app.call("GET", url)).status).toBe(401);
      expect((await app.call("GET", url, { as: "otherVendorUser" })).status).toBe(403);
      expect((await app.call("GET", url, { as: "customerA" })).status).toBe(403);
      expect((await app.call("GET", url, { as: "admin" })).status).toBe(200);
      const own = await app.call("GET", url, { as: "vendorUser" });
      expect(own.status).toBe(200);
      expect(own.body).toContain("%PDF");
      expect((await app.call("GET", "/api/uploads/vendor/me", { as: "vendorUser" })).status).toBe(200);
    } finally {
      expect((await app.call("DELETE", `/api/uploads/vendor/${id}`, { as: "vendorUser" })).status).toBe(200);
    }
  });
});

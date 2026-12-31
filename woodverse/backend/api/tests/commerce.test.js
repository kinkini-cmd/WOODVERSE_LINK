import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import pg from "pg";
import { TEST_DATABASE_URL, ids, seed, startApp } from "./helpers.js";

const pool = new pg.Pool({ connectionString: TEST_DATABASE_URL });
let app;
const stock = async () => (await pool.query("SELECT stock_quantity FROM products WHERE id = $1", [ids.product])).rows[0].stock_quantity;
const orderCount = async () => (await pool.query("SELECT COUNT(*)::int AS n FROM orders")).rows[0].n;
const order = (quantity, extra = {}, as = "customerA") =>
  app.call("POST", "/api/orders", { as, body: { items: [{ id: ids.product, quantity }], ...extra } });
const move = (orderId, status, as = "admin") => app.call("PATCH", `/api/orders/${orderId}/status`, { as, body: { status } });

beforeAll(async () => {
  if (!TEST_DATABASE_URL) throw new Error("TEST_DATABASE_URL must be set to run integration tests.");
  app = await startApp();
});
beforeEach(() => seed(pool));
afterAll(async () => {
  await app?.close();
  await pool.end();
});

describe("publishing a product", () => {
  it("goes from a vendor, through an admin, to the shop", async () => {
    const created = await app.call("POST", "/api/products", {
      as: "vendorUser", body: { name: "Oak Shelf", price: 900, stockQuantity: 2, status: "pending_review" },
    });
    expect(created.status).toBe(201);
    expect(created.body.product.vendor_id).toBe(ids.vendor);
    const path = `/api/products/${created.body.product.id}`;

    expect((await app.call("PATCH", path, { as: "vendorUser", body: { status: "published" } })).status).toBe(403);
    expect((await app.call("PATCH", path, { as: "otherVendorUser", body: { status: "archived" } })).status).toBe(403);
    expect((await app.call("PATCH", path, { as: "admin", body: { status: "nonsense" } })).status).toBe(400);
    expect((await app.call("PATCH", path, { as: "admin", body: { status: "published" } })).status).toBe(200);

    const catalog = await app.call("GET", "/api/catalog");
    expect(catalog.body.products.map((row) => row.name)).toContain("Oak Shelf");
    // Editing a published product must not require publishing rights again.
    expect((await app.call("PATCH", path, { as: "vendorUser", body: { price: 950, status: "published" } })).status).toBe(200);
  });

  it("does not let a vendor create a product as published, or for someone else", async () => {
    const body = { name: "Oak Shelf", price: 1 };
    expect((await app.call("POST", "/api/products", { as: "vendorUser", body: { ...body, status: "published" } })).status).toBe(403);
    expect((await app.call("POST", "/api/products", { as: "vendorUser", body: { ...body, vendorId: ids.otherVendor } })).status).toBe(403);
    expect((await app.call("POST", "/api/products", { as: "vendorUser", body: { ...body, price: -1 } })).status).toBe(400);
  });
});

describe("stock", () => {
  it("is taken by an order and saved with its price and vendor", async () => {
    const placed = await order(2);
    expect(placed.status).toBe(201);
    expect(await stock()).toBe(3);
    const saved = (await pool.query("SELECT fulfillment_plan FROM orders WHERE id = $1", [placed.body.orderId])).rows[0].fulfillment_plan;
    expect(saved[0]).toMatchObject({ name: "Teak Table", vendor: "Lanka Teak", unitPrice: 1000, lineTotal: 2000, stockReserved: true });
  });

  it("is never sold twice when people order at the same moment", async () => {
    await pool.query("UPDATE products SET stock_quantity = 1 WHERE id = $1", [ids.product]);
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) => order(1, {}, i % 2 ? "customerA" : "customerB")));
    expect(results.every((result) => result.status === 201)).toBe(true);
    expect(results.filter((result) => result.body.status === "processing")).toHaveLength(1);
    expect(results.filter((result) => result.body.status === "vendor_approval")).toHaveLength(7);
    expect(await stock()).toBe(0);
  });

  it("comes back once when an order is cancelled, even if two admins click together", async () => {
    const placed = await order(2);
    const results = await Promise.all([move(placed.body.orderId, "cancelled"), move(placed.body.orderId, "cancelled")]);
    expect(results.map((result) => result.status).sort()).toEqual([200, 400]);
    expect(await stock()).toBe(5);
  });

  it("does not come back for made-to-order or already shipped goods", async () => {
    const custom = await order(50);
    expect(custom.body.status).toBe("vendor_approval");
    expect(await stock()).toBe(5);
    await move(custom.body.orderId, "cancelled");
    expect(await stock()).toBe(5);

    const shipped = await order(1);
    await move(shipped.body.orderId, "ready_for_delivery");
    await move(shipped.body.orderId, "shipped");
    expect((await move(shipped.body.orderId, "cancelled")).status).toBe(200);
    expect(await stock()).toBe(4);
  });

  it("tells waiting customers when a cancelled order frees the last items", async () => {
    const placed = await order(5);
    expect(await stock()).toBe(0);
    expect((await app.call("POST", "/api/waitlist", { as: "customerB", body: { productId: ids.product } })).status).toBe(201);
    await move(placed.body.orderId, "cancelled");
    const inbox = await app.call("GET", "/api/notifications/me", { as: "customerB" });
    expect(inbox.body.notifications[0].title).toBe("Back in stock");
  });

  it("does not allow a vendor to cancel", async () => {
    const placed = await order(1);
    expect((await move(placed.body.orderId, "Cancelled", "vendorUser")).status).toBe(403);
  });
});

describe("repeated requests", () => {
  it("creates one order for one key, including simultaneous copies", async () => {
    const results = await Promise.all(Array.from({ length: 4 }, () => order(1, { idempotencyKey: "checkout-0001" })));
    expect(results.map((result) => result.status).sort()).toEqual([200, 200, 200, 201]);
    expect(new Set(results.map((result) => result.body.orderId)).size).toBe(1);
    expect(new Set(results.map((result) => result.body.pricing.total)).size).toBe(1);
    expect(await orderCount()).toBe(1);
    expect(await stock()).toBe(4);
  });

  it("keeps keys separate for each customer and rejects malformed ones", async () => {
    await order(1, { idempotencyKey: "checkout-0001" });
    const other = await order(1, { idempotencyKey: "checkout-0001" }, "customerB");
    expect(other.status).toBe(201);
    expect((await order(1, { idempotencyKey: "x" })).status).toBe(400);
    expect(await orderCount()).toBe(2);
  });

  it("still reports success when only the notification fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const to = vi.spyOn(app.io, "to").mockImplementation(() => { throw new Error("socket down"); });
    const placed = await order(1);
    to.mockRestore();
    log.mockRestore();
    expect(placed.status).toBe(201);
    expect(await orderCount()).toBe(1);
  });
});

describe("reports", () => {
  it("leave cancelled orders out of the totals", async () => {
    const kept = await order(1);
    const cancelled = await order(1);
    await move(cancelled.body.orderId, "cancelled");
    const metrics = await app.call("GET", "/api/admin/metrics", { as: "admin" });
    expect(metrics.body.totalRevenue).toBe(kept.body.pricing.total);
    const { body } = await app.call("GET", "/api/vendor/summary", { as: "vendorUser" });
    expect(body.summary).toEqual({ sales: kept.body.pricing.total, newOrders: 1, activeWorks: 0, publishedProducts: 1, lowStock: 2, openQuotations: 0 });
  });

  it("cap the size of an order list", async () => {
    expect((await app.call("GET", "/api/orders?limit=100000", { as: "vendorUser" })).body.meta.limit).toBe(100);
  });

  it("record admin actions under the admin's own name", async () => {
    await app.call("PATCH", `/api/users/${ids.customerB}/status`, { as: "admin", body: { status: "suspended" } });
    const { body } = await app.call("GET", "/api/admin/audit-logs", { as: "admin" });
    expect(body.data[0]).toMatchObject({ actor_name: "admin", action: "user.status", target_id: ids.customerB });
    expect((await app.call("POST", "/api/admin/audit-logs", { as: "admin", body: { detail: "forged" } })).status).toBe(404);
  });
});

describe("quotations", () => {
  const quote = async (status, validUntil) => (await pool.query(
    "INSERT INTO quotations (customer_id, vendor_id, amount, status, valid_until) VALUES ($1, $2, 10, $3, $4) RETURNING id",
    [ids.customerA, ids.vendor, status, validUntil]
  )).rows[0].id;
  const accept = (id) => app.call("PATCH", `/api/quotations/${id}`, { as: "customerA", body: { status: "accepted" } });

  it("can be accepted once, and only while open and in date", async () => {
    const open = await quote("sent", null);
    expect((await accept(open)).status).toBe(200);
    expect((await accept(open)).status).toBe(409);
    expect((await accept(await quote("declined", null))).status).toBe(409);
    expect((await accept(await quote("sent", "2020-01-01"))).status).toBe(409);
  });
});

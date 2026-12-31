import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import pg from "pg";
import { io as connect } from "socket.io-client";
import { TEST_DATABASE_URL, ids, seed, startApp, tokenFor } from "./helpers.js";

const pool = new pg.Pool({ connectionString: TEST_DATABASE_URL });
let app;
let sockets = [];

// Signs in the way a browser does: with the HttpOnly cookie in the handshake.
async function signIn(who) {
  const socket = connect(app.url, {
    transports: ["websocket"], reconnection: false, forceNew: true,
    extraHeaders: who ? { cookie: `theme=dark; woodverse_token=${tokenFor(who)}` } : {},
  });
  sockets.push(socket);
  socket.received = [];
  socket.on("vendor:message", (message) => socket.received.push(message));
  socket.on("notification:event", (message) => socket.received.push(message));
  await new Promise((resolve, reject) => {
    socket.once("connect", resolve);
    socket.once("connect_error", reject);
  });
  return socket;
}
const send = (socket, payload) => socket.timeout(5000).emitWithAck("vendor:message:send", payload);
// A round trip on each socket: anything the server sent earlier has arrived by then.
const settle = (...list) => Promise.all(list.map((socket) => send(socket, { text: "" })));

beforeAll(async () => {
  if (!TEST_DATABASE_URL) throw new Error("TEST_DATABASE_URL must be set to run integration tests.");
  app = await startApp();
});
beforeEach(() => seed(pool));
afterEach(() => {
  sockets.forEach((socket) => socket.disconnect());
  sockets = [];
});
afterAll(async () => {
  await app?.close();
  await pool.end();
});

describe("live connections", () => {
  it("accept the login cookie and refuse visitors and suspended accounts", async () => {
    expect((await signIn("vendorUser")).connected).toBe(true);
    await expect(signIn(null)).rejects.toThrow("Invalid or expired token.");
    await pool.query("UPDATE users SET status = 'suspended' WHERE id = $1", [ids.supplier]);
    await expect(signIn("supplier")).rejects.toThrow("Account is suspended.");
  });

  it("end as soon as an account is suspended", async () => {
    const socket = await signIn("supplier");
    const closed = new Promise((resolve) => socket.once("disconnect", resolve));
    await app.call("PATCH", `/api/users/${ids.supplier}/status`, { as: "admin", body: { status: "suspended" } });
    await closed;
  });
});

describe("trade messages", () => {
  it("reach only the vendor they are addressed to, and are saved", async () => {
    const [supplier, vendor, other] = await Promise.all(["supplier", "vendorUser", "otherVendorUser"].map(signIn));
    expect(await send(supplier, { vendor: "Lanka Teak", text: "Price list attached" })).toMatchObject({ ok: true });
    await settle(vendor, other);
    expect(vendor.received).toMatchObject([{ sender: "supplier", senderId: ids.supplier, text: "Price list attached" }]);
    expect(other.received).toEqual([]);
    const saved = await pool.query("SELECT recipient_id, body FROM messages");
    expect(saved.rows).toEqual([{ recipient_id: ids.vendorUser, body: "Price list attached" }]);
  });

  it("are refused for unknown or ambiguous contacts, and for customers", async () => {
    const supplier = await signIn("supplier");
    expect((await send(supplier, { vendor: "Nobody", text: "hi" })).error).toMatch(/not sent/);
    await pool.query("UPDATE vendors SET business_name = 'Lanka Teak'");
    expect((await send(supplier, { vendor: "Lanka Teak", text: "hi" })).error).toMatch(/not sent/);
    expect((await send(await signIn("customerA"), { vendor: "Lanka Teak", text: "hi" })).error).toMatch(/Only vendor and supplier/);
    expect((await pool.query("SELECT 1 FROM messages")).rows).toEqual([]);
  });
});

describe("admin notifications", () => {
  it("reach the chosen audience only", async () => {
    const [vendor, supplier] = await Promise.all(["vendorUser", "supplier"].map(signIn));
    const response = await app.call("POST", "/api/admin/notifications", { as: "admin", body: { audience: "Vendor", title: "Hello", message: "Vendors" } });
    expect(response.status).toBe(201);
    await settle(vendor, supplier);
    expect(vendor.received).toMatchObject([{ title: "Hello" }]);
    expect(supplier.received).toEqual([]);
  });
});

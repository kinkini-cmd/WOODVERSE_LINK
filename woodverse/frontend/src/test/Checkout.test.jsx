import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { clearAuth, storeAuth } from "../utils";
import { PaymentPage } from "../pages/customer";

const IN_STOCK_PRODUCT = {
  id: "88888888-8888-4888-8888-888888888888",
  databaseId: "88888888-8888-4888-8888-888888888888",
  name: "Royal Majesty Set",
  vendor: "Lanka Teak Estates",
  price: 245000,
  stock: "In Stock",
  stockType: "in",
};

function signInCustomer() {
  const encode = (value) => btoa(JSON.stringify(value)).replace(/=+$/, "");
  const token = [
    encode({ alg: "HS256" }),
    encode({ id: "11111111-1111-4111-8111-111111111111", role: "customer", exp: Math.floor(Date.now() / 1000) + 3600 }),
    "signature",
  ].join(".");
  storeAuth({ token, user: { id: "11111111-1111-4111-8111-111111111111", role: "customer" } });
}

function renderPayment(props = {}) {
  return render(
    <BrowserRouter>
      <PaymentPage cart={[IN_STOCK_PRODUCT]} catalogItems={[IN_STOCK_PRODUCT]} {...props} />
    </BrowserRouter>
  );
}

describe("PaymentPage checkout", () => {
  let setCart;

  beforeEach(() => {
    clearAuth();
    signInCustomer();
    setCart = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends only product ids and quantities, never a total or customer id", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      JSON.stringify({
        order: { id: "aaaaaaaa-1111-4111-8111-111111111111", total_amount: 256000 },
        requiresVendorApproval: false,
        pricing: { subtotal: 245000, delivery: 7500, assurance: 3500, total: 256000 },
      }),
      { status: 201, headers: { "content-type": "application/json" } }
    )));

    renderPayment({ setCart });

    fireEvent.click(screen.getByRole("button", { name: "Place Order" }));

    await waitFor(() => expect(setCart).toHaveBeenCalledWith([]));
    const [, options] = vi.mocked(fetch).mock.calls[0];
    const body = JSON.parse(options.body);

    expect(body.items).toEqual([{ id: IN_STOCK_PRODUCT.databaseId, quantity: 1 }]);
    // These are the fields that used to let the browser dictate the order.
    expect(body.totalAmount).toBeUndefined();
    expect(body.customerId).toBeUndefined();
    expect(body.customer).toBeUndefined();
    expect(body.items[0].price).toBeUndefined();
  });

  it("repeats the same order key when a failed attempt is retried", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    renderPayment({ setCart });

    fireEvent.click(screen.getByRole("button", { name: "Place Order" }));
    await screen.findByRole("alert");
    fireEvent.click(await screen.findByRole("button", { name: "Place Order" }));
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));

    const [first, second] = vi.mocked(fetch).mock.calls.map(([, options]) => JSON.parse(options.body).idempotencyKey);
    expect(first).toMatch(/^[\w-]{8,100}$/);
    expect(second).toBe(first);
  });

  it("does not ask for card details or claim a payment", () => {
    renderPayment({ setCart });
    expect(screen.getByText("You will not be charged now.")).toBeInTheDocument();
    expect(screen.queryByLabelText(/card number/i)).not.toBeInTheDocument();
  });

  it("offers the shop instead of payment methods when the cart is empty", () => {
    renderPayment({ cart: [], setCart });
    expect(screen.getByRole("button", { name: "Browse Products" })).toBeInTheDocument();
    expect(screen.queryByText("Online payment is not available yet.")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Place Order" })).not.toBeInTheDocument();
  });

  it("shows the order id the server returned", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      JSON.stringify({
        order: { id: "aaaaaaaa-1111-4111-8111-111111111111", total_amount: 256000 },
        requiresVendorApproval: false,
        pricing: { subtotal: 245000, delivery: 7500, assurance: 3500, total: 256000 },
      }),
      { status: 201, headers: { "content-type": "application/json" } }
    )));

    renderPayment({ setCart });
    fireEvent.click(screen.getByRole("button", { name: "Place Order" }));

    await waitFor(() => {
      expect(screen.getByText(/aaaaaaaa-1111-4111-8111-111111111111 placed/)).toBeInTheDocument();
    });
  });

  it("handles the orderId response contract without dereferencing an order object", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      JSON.stringify({
        orderId: "bbbbbbbb-2222-4222-8222-222222222222",
        status: "processing",
        requiresVendorApproval: false,
        pricing: { subtotal: 245000, delivery: 7500, assurance: 3500, total: 256000 },
      }),
      { status: 201, headers: { "content-type": "application/json" } }
    )));

    renderPayment({ setCart });
    fireEvent.click(screen.getByRole("button", { name: "Place Order" }));

    await waitFor(() => {
      expect(screen.getByText(/bbbbbbbb-2222-4222-8222-222222222222 placed/)).toBeInTheDocument();
    });
    expect(setCart).toHaveBeenCalledWith([]);
  });

  it("surfaces an API failure instead of claiming success", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      JSON.stringify({ error: "PostgreSQL is not configured, so orders cannot be placed." }),
      { status: 503, headers: { "content-type": "application/json" } }
    )));

    renderPayment({ setCart });
    fireEvent.click(screen.getByRole("button", { name: "Place Order" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong on our side");
      expect(screen.queryByText(/PostgreSQL/)).not.toBeInTheDocument();
    });
    // No success notice, and the cart is not emptied.
    expect(document.querySelector(".border-emerald-200")).toBeNull();
    expect(setCart).not.toHaveBeenCalled();
  });

  it("does not invent a total for an empty cart", () => {
    renderPayment({ setCart, cart: [], catalogItems: [] });
    // The old code showed LKR 357,500 for an empty cart via a `|| 357500` fallback.
    // Now nothing is payable, so no amount is shown at all.
    expect(screen.queryByText(/LKR/)).not.toBeInTheDocument();
  });

  it("clears the cart only after the server confirms the order", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      JSON.stringify({
        order: { id: "aaaaaaaa-1111-4111-8111-111111111111", total_amount: 256000 },
        requiresVendorApproval: false,
        pricing: { subtotal: 245000, delivery: 7500, assurance: 3500, total: 256000 },
      }),
      { status: 201, headers: { "content-type": "application/json" } }
    )));

    renderPayment({ setCart });
    fireEvent.click(screen.getByRole("button", { name: "Place Order" }));

    await waitFor(() => expect(setCart).toHaveBeenCalledWith([]));
  });

  it("does not write a fabricated order into localStorage", async () => {
    localStorage.removeItem("woodverse-vendor-orders");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(
      JSON.stringify({
        order: { id: "aaaaaaaa-1111-4111-8111-111111111111", total_amount: 256000 },
        requiresVendorApproval: false,
        pricing: { subtotal: 245000, delivery: 7500, assurance: 3500, total: 256000 },
      }),
      { status: 201, headers: { "content-type": "application/json" } }
    )));

    renderPayment({ setCart });
    fireEvent.click(screen.getByRole("button", { name: "Place Order" }));

    await waitFor(() => expect(setCart).toHaveBeenCalled());
    // The vendor order list is loaded from GET /api/orders now, not from this key.
    expect(localStorage.getItem("woodverse-vendor-orders")).toBeNull();
  });
});

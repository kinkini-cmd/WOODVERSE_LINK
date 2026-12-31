import { useState } from "react";
import { CheckCircle2, Info } from "lucide-react";
import { getCheckoutKey, clearCheckoutKey } from "../../lib/checkoutKey";
import { apiRequest, formatPrice, navigate } from "../../utils";
import { Footer } from "../../components/LayoutParts";
import { CheckoutHero, EmptyCart, OrderSummary, Panel } from "./CartPage";

export function PaymentPage({ cart = [], setCart }) {
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [isPlacing, setIsPlacing] = useState(false);
  const orderItems = cart;
  const subtotal = orderItems.reduce((sum, item) => sum + Number(item.price || 0) * (item.quantity || 1), 0);
  const [confirmed, setConfirmed] = useState(null);

  const placeOrder = async () => {
    setError("");
    setNotice("");
    setIsPlacing(true);
    try {
      const savedAddress = (() => {
        try {
          return JSON.parse(localStorage.getItem("woodverse-shipping-address") || "null");
        } catch {
          return null;
        }
      })();
      const payload = {
        items: orderItems.map((item) => ({ id: item.databaseId || item.id, quantity: item.quantity || 1 })),
      };
      // Sent again if the customer retries, so a lost reply cannot create a second order.
      payload.idempotencyKey = getCheckoutKey(payload.items);
      if (savedAddress) {
        payload.shippingAddress = savedAddress;
      }
      const result = await apiRequest("/api/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      clearCheckoutKey();
      setConfirmed(result);
      setCart?.([]);
      const createdOrder = result.order || null;
      const orderReference = result.orderId || createdOrder?.reference || createdOrder?.id;
      setNotice(result.requiresVendorApproval
        ? `Order ${orderReference || "confirmed"} placed. It is waiting for vendor approval before production tracking.`
        : `Order ${orderReference || "confirmed"} placed. Stock is available, so the vendor can fulfill it without manufacturing.`);
    } catch (requestError) {
      setError(requestError.message || "We could not place your order. Please try again.");
    } finally {
      setIsPlacing(false);
    }
  };

  if (confirmed) {
    return (
      <>
        <CheckoutHero title="Order placed" subtitle="Thank you. You can follow this order from your account." active="Payment" back="/shop" />
        <section className="page-shell pb-16">
          <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <CheckCircle2 className="mx-auto h-12 w-12 text-forest dark:text-emerald-200" />
            <p role="status" className="mt-4 break-words font-semibold">{notice}</p>
            {confirmed.pricing && <p className="mt-3 text-muted">Order total: {formatPrice(confirmed.pricing.total)}. No payment has been taken.</p>}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button onClick={() => navigate("/profile")} className="min-h-11 rounded-lg bg-forest px-6 font-extrabold text-white transition-colors hover:bg-forest/90">View my orders</button>
              <button onClick={() => navigate("/shop")} className="min-h-11 rounded-lg border border-forest px-6 font-extrabold text-forest transition-colors hover:bg-forest/5 dark:border-emerald-300 dark:text-emerald-200">Continue shopping</button>
            </div>
          </div>
        </section>
        <Footer />
      </>
    );
  }

  if (orderItems.length === 0) {
    return (
      <>
        <CheckoutHero title="Payment" subtitle="There is nothing to pay for yet." active="Payment" back="/shop" />
        <EmptyCart />
        <Footer />
      </>
    );
  }

  return (
    <>
      <CheckoutHero title="Payment" subtitle="Check your total and place your order." active="Payment" back="/delivery" />
      <section className="page-shell grid grid-cols-[minmax(0,1fr)_minmax(320px,380px)] gap-8 pb-16 max-lg:grid-cols-1">
        <div className="grid gap-6">
          <Panel title="Payment" subtitle="Online payment is not available yet.">
            <div className="flex items-start gap-3 rounded-xl border border-forest/30 bg-forest/5 p-4 dark:border-emerald-200/30 dark:bg-forest/20">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-forest dark:text-emerald-200" aria-hidden="true" />
              <p className="min-w-0 leading-relaxed">
                <strong>You will not be charged now.</strong> Placing the order sends it to the vendor and shows you the total to be paid. We never ask for card details on this page.
              </p>
            </div>
          </Panel>
        </div>

        <OrderSummary
          subtotal={subtotal}
          cta={isPlacing ? "Placing order..." : "Place Order"}
          onAction={placeOrder}
          error={error}
          disabled={isPlacing}
        />
      </section>
    </>
  );
}
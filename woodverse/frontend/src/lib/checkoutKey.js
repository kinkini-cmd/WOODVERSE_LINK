const STORAGE_KEY = "woodverse-checkout-key";

/**
 * One key per cart. Repeating a request with the same key makes the server return the
 * order it already created, so retrying after a lost connection is safe. Changing the
 * cart gives a new key, because it is a different order.
 */
export function getCheckoutKey(items) {
  const cart = JSON.stringify(items);
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
    if (saved?.cart === cart) return saved.key;
  } catch {}
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const key = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ cart, key }));
  } catch {}
  return key;
}

export function clearCheckoutKey() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}

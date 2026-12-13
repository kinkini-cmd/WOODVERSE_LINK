import { adminHeaderSections, adminNavItems } from "../seed.js";
import { appendStoredList } from "../../../lib/storage";
import {
  customerNotificationStorageKey,
  supplierNotificationStorageKey,
  vendorNotificationStorageKey,
} from "../storageKeys.js";

export const adminSectionPaths = [
  ...adminNavItems.map(([, label, href]) => [label, href]),
  ...adminHeaderSections.map(([label, href]) => [label, href]),
];

export function adminSectionForPath(pathname) {
  return adminSectionPaths.find(([, href]) => href === pathname)?.[0] || "Dashboard";
}

export const adminSectionBlurbs = {
  Customers: "Review customer accounts, verification state, and messaging.",
  Vendors: "Approve, suspend, and message vendor storefronts.",
  Suppliers: "Approve, suspend, and message timber suppliers.",
  Products: "Moderate catalog listings across every vendor.",
  Orders: "Track order status, fulfilment, and exceptions.",
  Categories: "Organise the storefront catalog tree.",
  Payments: "Review settlement, refunds, and payout status.",
  "System Settings": "Platform configuration and integration health.",
  "Admin Profile": "Your admin identity, security, and preferences.",
};

export function mapApiVendor(vendor) {
  const status = vendor.account_status === "suspended"
    ? "Suspended"
    : vendor.verification_status === "approved"
      ? "Verified"
      : vendor.verification_status === "review"
        ? "Review"
        : "Pending";
  const joined = vendor.created_at ? new Date(vendor.created_at).toLocaleDateString("en-LK") : "—";
  const totalValue = Number(vendor.total_value || 0);
  return {
    id: vendor.id,
    name: vendor.business_name || vendor.full_name || "Vendor",
    email: vendor.email || "",
    location: vendor.location || "—",
    status,
    orders: Number(vendor.order_count || 0),
    value: `LKR ${new Intl.NumberFormat("en-LK").format(totalValue)}`,
    joined,
  };
}

export function mapApiUser(user) {
  const status = user.status === "suspended"
    ? "Suspended"
    : user.status === "active"
      ? "Active"
      : "Pending";
  return {
    id: user.id,
    name: user.full_name || user.email || "User",
    email: user.email || "",
    location: "—",
    status,
    orders: 0,
    value: "LKR 0",
    joined: user.created_at ? new Date(user.created_at).toLocaleDateString("en-LK") : "—",
  };
}

export function mapApiProduct(product) {
  const statusMap = {
    published: "Published",
    pending: "Pending",
    rejected: "Rejected",
    draft: "Draft",
  };
  return {
    id: product.id,
    name: product.name || "Product",
    vendor: product.vendor_name || "Vendor",
    category: product.category || "Furniture",
    price: `LKR ${new Intl.NumberFormat("en-LK").format(Number(product.price || 0))}`,
    stock: Number(product.stock_quantity ?? 0),
    status: statusMap[product.status] || "Published",
    featured: Boolean(product.featured),
    sales: Number(product.sales || 0),
    submitted: product.created_at ? new Date(product.created_at).toLocaleDateString("en-LK") : "—",
  };
}

export function downloadJsonFile(filename, data) {
  try {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

export function dispatchRoleNotification(audience, id, title, message, priority = "Normal") {
  const notification = {
    id,
    audience,
    type: "Admin",
    source: "WoodVerse Admin",
    title,
    message,
    detail: message,
    priority,
    time: "Just now",
    createdAt: new Date().toISOString(),
  };
  if (audience === "Customer") appendStoredList(customerNotificationStorageKey, notification);
  if (audience === "Vendor") appendStoredList(vendorNotificationStorageKey, { ...notification, audience: "Admin" });
  if (audience === "Supplier") appendStoredList(supplierNotificationStorageKey, notification);
}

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

// Demo rows have ids such as "PRD-1024"; rows from the database have a UUID.
export function isDatabaseId(id) {
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(id));
}

const orderStatusLabels = {
  vendor_approval: "Vendor Approval",
  processing: "Processing",
  manufacturing: "Manufacturing",
  ready_for_delivery: "Ready for Delivery",
  shipped: "Shipped",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function mapApiOrder(row) {
  const lines = Array.isArray(row.fulfillment_plan) ? row.fulfillment_plan : [];
  const status = orderStatusLabels[row.status] || row.status;
  return {
    id: `ORD-${String(row.id).slice(0, 8).toUpperCase()}`,
    databaseId: row.id,
    customer: row.customer_name || "Customer",
    vendor: row.vendor_name || "Vendor",
    product: lines.length > 1 ? `${lines[0].name} + ${lines.length - 1} more` : lines[0]?.name || "Order",
    amount: `LKR ${new Intl.NumberFormat("en-LK").format(Number(row.total_amount || 0))}`,
    payment: "Not Collected",
    fulfillment: status,
    status,
    statusCode: row.status,
    date: row.created_at ? new Date(row.created_at).toLocaleDateString("en-LK") : "Today",
    priority: "Normal",
  };
}

export function mapApiProduct(product) {
  const statusMap = {
    published: "Published",
    pending_review: "Pending Review",
    archived: "Archived",
    draft: "Draft",
  };
  return {
    id: product.id,
    name: product.name || "Product",
    vendor: product.vendor_name || "Vendor",
    category: product.category || "Furniture",
    price: `LKR ${new Intl.NumberFormat("en-LK").format(Number(product.price || 0))}`,
    stock: Number(product.stock_quantity ?? 0),
    status: statusMap[product.status] || "Draft",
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

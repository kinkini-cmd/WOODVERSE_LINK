import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Grid2X2,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Store,
  Truck,
  Users,
  WalletCards,
} from "lucide-react";
import { sampleDate } from "../../lib/sampleDates.js";

// The third entry is the URL slug for the section, so every admin page is a real
// address that can be linked to, bookmarked, and reached with the back button.
export const adminNavItems = [
  [LayoutDashboard, "Dashboard", "/admin"],
  [Users, "Customers", "/admin/customers"],
  [Store, "Vendors", "/admin/vendors"],
  [Truck, "Suppliers", "/admin/suppliers"],
  [Package, "Products", "/admin/products"],
  [ShoppingCart, "Orders", "/admin/orders"],
  [Grid2X2, "Categories", "/admin/categories"],
  [WalletCards, "Payments", "/admin/payments"],
  [Settings, "System Settings", "/admin/settings"],
];

// Sections reachable from the console header rather than the sidebar. These are
// [label, href] pairs because they are opened by dedicated header controls.
export const adminHeaderSections = [
  ["System Settings", "/admin/settings"],
  ["Admin Profile", "/admin/profile"],
];

// Each card reads its value from the /api/admin/metrics response by key.
export const metricCards = [
  { icon: Users, key: "customers", label: "Total Customers" },
  { icon: Store, key: "activeVendors", label: "Active Vendors" },
  { icon: Truck, key: "suppliers", label: "Total Suppliers" },
  { icon: Boxes, key: "totalProducts", label: "Total Products" },
  { icon: ShoppingCart, key: "totalOrders", label: "Total Orders" },
  { icon: WalletCards, key: "totalRevenue", label: "Total Sales", currency: true },
];

export const approvalSeed = [
  { id: "APR-1048", initials: "DW", name: "Demo Woodworks", email: "vendor1@woodverse.example", type: "Vendor", requested: sampleDate(-1, { time: "10:45 AM" }), status: "Pending" },
  { id: "APR-1047", initials: "DL", name: "Demo Loggers Ltd", email: "supplier1@woodverse.example", type: "Supplier", requested: sampleDate(-2, { time: "04:20 PM" }), status: "Review" },
  { id: "APR-1046", initials: "DF", name: "Demo Furnishings", email: "vendor2@woodverse.example", type: "Vendor", requested: sampleDate(-2, { time: "11:10 AM" }), status: "Pending" },
];

export const customerSeed = [
  { id: "CUS-2450", name: "Demo Customer", email: "customer1@woodverse.example", location: "Colombo", status: "Active", orders: 8, value: "LKR 645,000", joined: "Jul 12, 2026" },
  { id: "CUS-2449", name: "Demo Customer 2", email: "customer2@woodverse.example", location: "Galle", status: "Active", orders: 5, value: "LKR 312,000", joined: "Jul 10, 2026" },
  { id: "CUS-2448", name: "Demo Customer 3", email: "customer3@woodverse.example", location: "Kandy", status: "Watch", orders: 3, value: "LKR 185,000", joined: "Jul 08, 2026" },
];

export const vendorSeed = [
  { id: "VEN-0184", name: "Demo Woodworks", email: "vendor@woodverse.example", location: "Moratuwa", status: "Verified", orders: 42, value: "LKR 2.8M", joined: "Jun 02, 2026" },
  { id: "VEN-0183", name: "Demo Furnishings", email: "vendor2@woodverse.example", location: "Nugegoda", status: "Pending", orders: 12, value: "LKR 740,000", joined: "Jul 21, 2026" },
  { id: "VEN-0182", name: "Demo Woodworks 2", email: "vendor3@woodverse.example", location: "Ratmalana", status: "Review", orders: 0, value: "LKR 0", joined: "Jul 24, 2026" },
];

export const supplierSeed = [
  { id: "SUP-0042", name: "Demo Timber Co.", email: "supplier@woodverse.example", location: "Kegalle", status: "Verified", orders: 18, value: "LKR 1.4M", joined: "May 18, 2026" },
  { id: "SUP-0041", name: "Demo Loggers Ltd", email: "supplier1@woodverse.example", location: "Matara", status: "Review", orders: 9, value: "LKR 820,000", joined: "Jul 19, 2026" },
  { id: "SUP-0040", name: "Demo Hardwood Mills", email: "supply@woodverse.example", location: "Kurunegala", status: "Verified", orders: 15, value: "LKR 1.1M", joined: "Apr 27, 2026" },
];

export const productSeed = [
  { id: "PRD-1240", name: "Walnut Task Table", vendor: "Demo Woodworks", category: "Office Furniture", price: "LKR 145,000", stock: 18, status: "Published", featured: true, sales: 32, submitted: "Jul 22, 2026" },
  { id: "PRD-1239", name: "Teak Dining Table", vendor: "Demo Furnishings", category: "Dining Room", price: "LKR 285,000", stock: 6, status: "Pending Review", featured: false, sales: 0, submitted: "Jul 25, 2026" },
  { id: "PRD-1238", name: "Mahogany Coffee Table", vendor: "Demo Woodworks 2", category: "Living Room", price: "LKR 89,000", stock: 0, status: "Stock Hold", featured: false, sales: 14, submitted: "Jul 18, 2026" },
  { id: "PRD-1237", name: "Carved Gift Box", vendor: "Demo Woodworks", category: "Wooden Gifts", price: "LKR 18,500", stock: 42, status: "Published", featured: true, sales: 58, submitted: "Jul 12, 2026" },
];

export const orderSeed = [
  { id: "ORD-5524", customer: "Demo Customer", vendor: "Demo Woodworks", product: "Walnut Task Table", amount: "LKR 145,000", payment: "Paid", fulfillment: "Customer Delivery", status: "Completed", date: "Jul 30, 2026", priority: "Normal" },
  { id: "ORD-5523", customer: "Demo Customer 2", vendor: "Demo Furnishings", product: "Teak Dining Table", amount: "LKR 285,000", payment: "Authorized", fulfillment: "Production", status: "Processing", date: "Jul 29, 2026", priority: "High" },
  { id: "ORD-5522", customer: "Demo Customer 3", vendor: "Demo Woodworks 2", product: "Mahogany Coffee Table", amount: "LKR 89,000", payment: "Pending", fulfillment: "Vendor Approval", status: "Vendor Approval", date: "Jul 28, 2026", priority: "High" },
  { id: "ORD-5521", customer: "Demo Customer 4", vendor: "Demo Woodworks", product: "Carved Gift Box", amount: "LKR 18,500", payment: "Refund Requested", fulfillment: "Customer Delivery", status: "Refund Review", date: "Jul 27, 2026", priority: "Urgent" },
];

export const categorySeed = [
  { id: "CAT-001", name: "Office Furniture", parent: "Furniture", status: "Visible", featured: true, order: 1, products: 128, vendors: 24, commission: "8%" },
  { id: "CAT-002", name: "Dining Room", parent: "Furniture", status: "Visible", featured: true, order: 2, products: 96, vendors: 18, commission: "8%" },
  { id: "CAT-003", name: "Living Room", parent: "Furniture", status: "Visible", featured: false, order: 3, products: 142, vendors: 31, commission: "9%" },
  { id: "CAT-004", name: "Wooden Gifts", parent: "Marketplace", status: "Visible", featured: true, order: 4, products: 84, vendors: 16, commission: "7%" },
  { id: "CAT-005", name: "Raw Timber", parent: "Materials", status: "Hidden", featured: false, order: 5, products: 42, vendors: 9, commission: "5%" },
];

export const paymentSeed = [
  { id: "PAY-8824", orderId: "ORD-5524", customer: "Demo Customer", vendor: "Demo Woodworks", amount: "LKR 145,000", method: "Card", status: "Settled", payout: "Released", date: "Jul 30, 2026", risk: "Low" },
  { id: "PAY-8823", orderId: "ORD-5523", customer: "Demo Customer 2", vendor: "Demo Furnishings", amount: "LKR 285,000", method: "Bank Transfer", status: "Authorized", payout: "Hold", date: "Jul 29, 2026", risk: "Medium" },
  { id: "PAY-8822", orderId: "ORD-5522", customer: "Demo Customer 3", vendor: "Demo Woodworks 2", amount: "LKR 89,000", method: "Card", status: "Pending", payout: "Not Ready", date: "Jul 28, 2026", risk: "Low" },
  { id: "PAY-8821", orderId: "ORD-5521", customer: "Demo Customer 4", vendor: "Demo Woodworks", amount: "LKR 18,500", method: "Card", status: "Refund Requested", payout: "Blocked", date: "Jul 27, 2026", risk: "High" },
];

export const systemSettingsSeed = {
  platformName: "WoodVerse ERP",
  supportEmail: "admin@woodverse.example",
  defaultCurrency: "LKR",
  timezone: "Asia/Colombo",
  maintenanceMode: false,
  customerRegistration: true,
  vendorRegistration: true,
  supplierRegistration: true,
  autoApproveProducts: false,
  requireVendorVerification: true,
  requireSupplierVerification: true,
  paymentGateway: "Active",
  inventorySync: "Optimal",
  logisticsApi: "Delay",
  refundReviewThreshold: "50000",
  sessionTimeout: "30",
};

export const adminProfileSeed = {
  name: "Demo Admin",
  role: "Platform Administrator",
  email: "admin@woodverse.example",
  phone: "+94 77 000 0000",
  department: "Enterprise Operations",
  location: "Colombo, Sri Lanka",
  accessLevel: "Super Admin",
  timezone: "Asia/Colombo",
  language: "English",
  twoFactor: true,
  loginAlerts: true,
  approvalNotifications: true,
  payoutNotifications: true,
  weeklyDigest: true,
  lastLogin: "Today, 1:30 PM",
};

export const activitySeed = [
  { icon: Users, title: "New Vendor Registration: Demo Woodworks 2", detail: "Verification pending documents.", time: "12 mins ago", tone: "text-forest" },
  { icon: CheckCircle2, title: "Product Approved: Teak Dining Table", detail: "Published to Marketplace by Vendor #1092.", time: "45 mins ago", tone: "text-[#2f7d56]" },
  { icon: ShoppingCart, title: "Order #ORD-5524 Completed", detail: "LKR 45,000 processed for delivery.", time: "2 hours ago", tone: "text-brand-700" },
  { icon: AlertTriangle, title: "High Refund Request", detail: "Vendor 'Luxury Lofts' flagged for quality issues.", time: "5 hours ago", tone: "text-red-700" },
];

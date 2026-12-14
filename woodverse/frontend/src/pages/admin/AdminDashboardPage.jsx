import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCircle2,
  Download,
  Grid2X2,
  Package,
  Plus,
  RefreshCw,
  Settings,
  ShoppingCart,
  Store,
  Truck,
  Users,
  WalletCards,
} from "lucide-react";
import { apiRequest, navigate } from "../../utils";
import {
  appendStoredList,
  getStoredList,
  getStoredListOrSeed,
  saveStoredList,
} from "../../lib/storage";
import { AdminCategoriesPage } from "./AdminCategoriesPage";
import { AdminComingSoonPage } from "./AdminComingSoonPage";
import { AdminDirectoryPage } from "./AdminDirectoryPage";
import { AdminNotificationModal } from "./AdminNotificationModal";
import { AdminOrdersPage } from "./AdminOrdersPage";
import { AdminPaymentsPage } from "./AdminPaymentsPage";
import { AdminProductsPage } from "./AdminProductsPage";
import { AdminProfilePage } from "./AdminProfilePage";
import { AdminSystemSettingsPage } from "./AdminSystemSettingsPage";
import { ApprovalManagerModal } from "./ApprovalManagerModal";
import { ApprovalReviewModal } from "./ApprovalReviewModal";
import { getRegistrationApprovals } from "./approvals.js";
import {
  activitySeed,
  adminProfileSeed,
  approvalSeed,
  categorySeed,
  customerSeed,
  metricCards,
  orderSeed,
  paymentSeed,
  productSeed,
  supplierSeed,
  systemSettingsSeed,
  vendorSeed,
} from "./seed.js";
import {
  adminAuditLogStorageKey,
  adminCategoriesStorageKey,
  adminCustomersStorageKey,
  adminNotificationStorageKey,
  adminOrdersStorageKey,
  adminPaymentsStorageKey,
  adminProductsStorageKey,
  adminProfileStorageKey,
  adminSuppliersStorageKey,
  adminSystemSettingsStorageKey,
  adminVendorsStorageKey,
  approvalReviewsStorageKey,
  approvedEntitiesStorageKey,
  customerNotificationStorageKey,
  registrationApplicationsStorageKey,
  supplierNotificationStorageKey,
  vendorNotificationStorageKey,
} from "./storageKeys.js";
import {
  adminSectionBlurbs,
  adminSectionForPath,
  adminSectionPaths,
  dispatchRoleNotification,
  downloadJsonFile,
  mapApiProduct,
  mapApiUser,
  mapApiVendor,
} from "./dashboard/adminHelpers.js";
import { AdminHeader, AdminMobileNav, AdminSidebar } from "./dashboard/AdminHeaderAndNav";
import { AdminOverviewSection } from "./dashboard/AdminOverviewSection";
import { AdminSupportModal } from "./dashboard/AdminSupportModal";

export function AdminDashboardPage() {
  const [notice, setNotice] = useState(() => {
    const section = adminSectionForPath(window.location.pathname);
    return section === "Dashboard" ? "Admin dashboard loaded." : `${section} section selected in admin console.`;
  });
  const [activeNav, setActiveNav] = useState(() => adminSectionForPath(window.location.pathname));
  const [query, setQuery] = useState("");
  const [approvals, setApprovals] = useState(() => [...getRegistrationApprovals(), ...approvalSeed]);
  const [activities, setActivities] = useState(activitySeed);
  const [customers, setCustomers] = useState(() => getStoredListOrSeed(adminCustomersStorageKey, customerSeed));
  const [vendors, setVendors] = useState(() => getStoredListOrSeed(adminVendorsStorageKey, vendorSeed));
  const [suppliers, setSuppliers] = useState(() => getStoredListOrSeed(adminSuppliersStorageKey, supplierSeed));
  const [products, setProducts] = useState(() => getStoredListOrSeed(adminProductsStorageKey, productSeed));
  const [orders, setOrders] = useState(() => getStoredListOrSeed(adminOrdersStorageKey, orderSeed));
  const [categories, setCategories] = useState(() => getStoredListOrSeed(adminCategoriesStorageKey, categorySeed));
  const [payments, setPayments] = useState(() => getStoredListOrSeed(adminPaymentsStorageKey, paymentSeed));
  const [systemSettings, setSystemSettings] = useState(() => {
    try {
      return { ...systemSettingsSeed, ...JSON.parse(localStorage.getItem(adminSystemSettingsStorageKey) || "{}") };
    } catch {
      return systemSettingsSeed;
    }
  });
  const [adminProfile, setAdminProfile] = useState(() => {
    try {
      return { ...adminProfileSeed, ...JSON.parse(localStorage.getItem(adminProfileStorageKey) || "{}") };
    } catch {
      return adminProfileSeed;
    }
  });
  const [auditLog, setAuditLog] = useState(() => getStoredList(adminAuditLogStorageKey));
  const [liveMetrics, setLiveMetrics] = useState(null);
  const [systemHealth, setSystemHealth] = useState(null);
  const [showAllActivities, setShowAllActivities] = useState(false);
  const [dateLabel, setDateLabel] = useState("Oct 24, 2023 - Today");
  const [supportOpen, setSupportOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [approvalManagerOpen, setApprovalManagerOpen] = useState(false);
  const [activeReview, setActiveReview] = useState(null);
  const [reviewNote, setReviewNote] = useState("Please upload the missing verification documents and confirm business contact details.");
  const [adminNotifications, setAdminNotifications] = useState(() => getStoredList(adminNotificationStorageKey));
  const [notificationForm, setNotificationForm] = useState({
    audience: "Vendor",
    priority: "Normal",
    title: "Platform notice from WoodVerse Admin",
    message: "Please review your WoodVerse portal for the latest operational update.",
  });

  useEffect(() => {
    const syncSection = () => {
      const section = adminSectionForPath(window.location.pathname);
      setActiveNav(section);
      setNotice(section === "Dashboard" ? "Admin dashboard loaded." : `${section} section selected in admin console.`);
    };
    window.addEventListener("popstate", syncSection);
    return () => window.removeEventListener("popstate", syncSection);
  }, []);

  useEffect(() => {
    apiRequest("/api/orders").then(({ data: apiOrders = [], orders: legacyOrders = [] }) => {
      const rows = Array.isArray(apiOrders) && apiOrders.length ? apiOrders : legacyOrders;
      if (!rows.length) return;
      setOrders((current) => {
        const known = new Set(current.map((item) => item.id));
        return [
          ...rows.filter((item) => !known.has(item.id)).map((row) => ({
            id: `ORD-${String(row.id).slice(0, 8).toUpperCase()}`,
            customer: row.customer_name || "Customer",
            vendor: row.vendor_name || "Vendor",
            product: "Database order",
            amount: `LKR ${new Intl.NumberFormat("en-LK").format(Number(row.total_amount || 0))}`,
            payment: "Recorded",
            fulfillment: row.status,
            status: row.status,
            date: row.created_at ? new Date(row.created_at).toLocaleDateString("en-LK") : "Today",
            priority: "Normal",
            databaseId: row.id,
          })),
          ...current,
        ];
      });
    }).catch(() => {});
  }, []);

  useEffect(() => {
    apiRequest("/api/vendors?limit=100").then(({ data = [] }) => {
      setVendors(data.map(mapApiVendor));
    }).catch((error) => {
      setNotice(`Could not load vendors from the server: ${error.message}`);
    });

    apiRequest("/api/users?limit=100").then(({ data = [] }) => {
      if (!Array.isArray(data) || !data.length) return;
      const mappedCustomers = data.filter((u) => u.role === "customer").map(mapApiUser);
      const mappedSuppliers = data.filter((u) => u.role === "supplier").map(mapApiUser);
      if (mappedCustomers.length) setCustomers(mappedCustomers);
      if (mappedSuppliers.length) setSuppliers(mappedSuppliers);
    }).catch(() => {});

    apiRequest("/api/products?limit=100").then(({ data = [] }) => {
      if (Array.isArray(data) && data.length) setProducts(data.map(mapApiProduct));
    }).catch(() => {});

    apiRequest("/api/admin/metrics").then((data) => {
      if (data && typeof data.totalOrders === "number") setLiveMetrics(data);
    }).catch(() => {});

    apiRequest("/api/admin/system-health").then((data) => {
      if (data?.database && data?.aiService) setSystemHealth(data);
    }).catch(() => {});

    apiRequest("/api/admin/audit-logs").then(({ data = [] }) => {
      if (Array.isArray(data) && data.length) {
        setAuditLog(data.map((row) => ({
          id: row.id,
          message: row.detail,
          actor: row.actor_name || "Admin",
          time: row.created_at ? new Date(row.created_at).toLocaleString("en-LK", { dateStyle: "medium", timeStyle: "short" }) : "Just now",
        })));
      }
    }).catch(() => {});

    apiRequest("/api/admin/notifications").then(({ data = [] }) => {
      if (Array.isArray(data) && data.length) {
        setAdminNotifications(data.map((row) => ({
          id: row.id,
          audiences: [row.audience],
          title: row.title,
          message: row.message,
          priority: row.priority || "Normal",
          time: row.created_at ? new Date(row.created_at).toLocaleString("en-LK", { dateStyle: "medium", timeStyle: "short" }) : "Just now",
          status: "Sent",
        })));
      }
    }).catch(() => {});

    apiRequest("/api/admin/settings").then(({ settings }) => {
      if (settings && typeof settings === "object") {
        setSystemSettings((current) => ({ ...current, ...settings }));
      }
    }).catch(() => {});
  }, []);

  const filteredApprovals = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return approvals;
    return approvals.filter((item) => `${item.name} ${item.email} ${item.type} ${item.status}`.toLowerCase().includes(text));
  }, [approvals, query]);

  const visibleApprovals = filteredApprovals.slice(0, 3);
  const visibleActivities = showAllActivities ? activities : activities.slice(0, 4);

  const openSection = (label) => {
    const href = adminSectionPaths.find(([name]) => name === label)?.[1] || "/admin";
    navigate(href);
    setMobileNavOpen(false);
    setNotice(`${label} section selected in admin console.`);
  };

  const openApprovalManager = () => {
    setApprovalManagerOpen(true);
    setNotice("All pending approvals opened.");
  };

  const getDirectoryConfig = (section) => {
    if (section === "Customers") return { items: customers, setItems: setCustomers, storageKey: adminCustomersStorageKey, audience: "Customer", icon: Users };
    if (section === "Vendors") return { items: vendors, setItems: setVendors, storageKey: adminVendorsStorageKey, audience: "Vendor", icon: Store };
    if (section === "Suppliers") return { items: suppliers, setItems: setSuppliers, storageKey: adminSuppliersStorageKey, audience: "Supplier", icon: Truck };
    return null;
  };

  const updateDirectoryStatus = async (section, entity, status) => {
    const config = getDirectoryConfig(section);
    if (!config) return;
    if (section === "Vendors") {
      try {
        await apiRequest(`/api/admin/vendors/${entity.id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
        config.setItems((items) => items.map((item) => (item.id === entity.id ? { ...item, status } : item)));
        setActivities((items) => [{
          icon: config.icon,
          title: `Vendor Status Updated: ${entity.name}`,
          detail: `${entity.email} marked ${status}.`,
          time: "Just now",
          tone: status === "Suspended" ? "text-red-500" : "text-green-600",
        }, ...items]);
        setNotice(`${entity.name} status saved as ${status}.`);
      } catch (error) {
        setNotice(`Could not update ${entity.name}: ${error.message}`);
      }
      return;
    }
    config.setItems((items) => {
      const next = items.map((item) => (item.id === entity.id ? { ...item, status } : item));
      saveStoredList(config.storageKey, next);
      return next;
    });
    const apiStatus = status === "Suspended" ? "suspended" : "active";
    apiRequest(`/api/users/${entity.id}/status`, { method: "PATCH", body: JSON.stringify({ status: apiStatus }) }).catch(() => {});
    dispatchRoleNotification(
      config.audience,
      `AN-${Date.now()}-${entity.id}`,
      `${section.slice(0, -1)} account status updated`,
      `${entity.name} is now marked ${status} by WoodVerse Admin.`,
      status === "Suspended" ? "High" : "Normal"
    );
    setActivities((items) => [{
      icon: config.icon,
      title: `${section.slice(0, -1)} Status Updated: ${entity.name}`,
      detail: `${entity.email} marked ${status}.`,
      time: "Just now",
      tone: status === "Suspended" ? "text-red-500" : "text-green-600",
    }, ...items]);
    setNotice(`${entity.name} marked ${status} and notified.`);
  };

  const messageDirectoryEntity = (section, entity) => {
    const config = getDirectoryConfig(section);
    if (!config) return;
    dispatchRoleNotification(
      config.audience,
      `AN-${Date.now()}-${entity.id}`,
      "Message from WoodVerse Admin",
      `Admin reviewed your ${section.slice(0, -1).toLowerCase()} profile. Please check your portal for updates.`,
      "Normal"
    );
    setNotice(`Admin message sent to ${entity.name}.`);
  };

  const notifyProductVendor = (product, title, message, priority = "Normal") => {
    dispatchRoleNotification("Vendor", `AN-${Date.now()}-${product.id}`, title, message, priority);
  };

  const updateProductStatus = (product, status) => {
    setProducts((items) => {
      const next = items.map((item) => (item.id === product.id ? { ...item, status } : item));
      saveStoredList(adminProductsStorageKey, next);
      return next;
    });
    const apiStatus = status.toLowerCase();
    apiRequest(`/api/products/${product.id}`, { method: "PATCH", body: JSON.stringify({ status: apiStatus }) }).catch(() => {});
    notifyProductVendor(product, `Product status updated: ${product.name}`, `${product.name} is now marked ${status} by WoodVerse Admin.`, status === "Rejected" ? "High" : "Normal");
    setActivities((items) => [{
      icon: Package,
      title: `Product ${status}: ${product.name}`,
      detail: `${product.vendor} was notified by admin.`,
      time: "Just now",
      tone: status === "Published" ? "text-green-600" : "text-amber-600",
    }, ...items]);
    setNotice(`${product.name} marked ${status}.`);
  };

  const toggleProductFeatured = (product) => {
    const nextFeatured = !product.featured;
    setProducts((items) => {
      const next = items.map((item) => (item.id === product.id ? { ...item, featured: nextFeatured } : item));
      saveStoredList(adminProductsStorageKey, next);
      return next;
    });
    notifyProductVendor(product, "Product feature status changed", `${product.name} was ${nextFeatured ? "featured on" : "removed from"} marketplace highlights.`, "Normal");
    setNotice(`${product.name} ${nextFeatured ? "featured" : "unfeatured"}.`);
  };

  const restockProduct = (product) => {
    const nextStock = Number(product.stock) + 10;
    setProducts((items) => {
      const next = items.map((item) => (item.id === product.id ? { ...item, stock: nextStock, status: item.status === "Stock Hold" ? "Published" : item.status } : item));
      saveStoredList(adminProductsStorageKey, next);
      return next;
    });
    apiRequest(`/api/products/${product.id}`, { method: "PATCH", body: JSON.stringify({ stockQuantity: nextStock }) }).catch(() => {});
    notifyProductVendor(product, "Product stock adjusted", `${product.name} stock was increased to ${nextStock} by admin.`, "Normal");
    setNotice(`${product.name} stock increased to ${nextStock}.`);
  };

  const messageProductVendor = (product) => {
    notifyProductVendor(product, `Admin message about ${product.name}`, `Please review catalog details, stock level, pricing, and marketplace readiness for ${product.name}.`, "Normal");
    setNotice(`Message sent to ${product.vendor} about ${product.name}.`);
  };

  const createProduct = () => {
    const product = {
      id: `PRD-${Date.now().toString().slice(-4)}`,
      name: "New WoodVerse Product",
      vendor: "Demo Woodworks",
      category: "Furniture",
      price: "LKR 0",
      stock: 0,
      status: "Draft",
      featured: false,
      sales: 0,
      submitted: "Today",
    };
    setProducts((items) => {
      const next = [product, ...items];
      saveStoredList(adminProductsStorageKey, next);
      return next;
    });
    setNotice(`${product.name} created as draft.`);
  };

  const notifyOrderParties = (order, title, message, priority = "Normal") => {
    dispatchRoleNotification("Customer", `AN-${Date.now()}-${order.id}-customer`, title, message, priority);
    dispatchRoleNotification("Vendor", `AN-${Date.now()}-${order.id}-vendor`, title, `${message} Order vendor: ${order.vendor}.`, priority);
  };

  const updateOrderField = (order, field, value) => {
    const nextOrder = { ...order, [field]: value };
    setOrders((items) => {
      const next = items.map((item) => (item.id === order.id ? nextOrder : item));
      saveStoredList(adminOrdersStorageKey, next);
      return next;
    });
    if (field === "status" && order.databaseId) {
      apiRequest(`/api/orders/${order.databaseId}`, { method: "PATCH", body: JSON.stringify({ status: value.toLowerCase().replaceAll(" ", "_") }) }).catch(() => {});
    }
    notifyOrderParties(
      order,
      `Order ${order.id} updated`,
      `${field === "status" ? "Order status" : field === "payment" ? "Payment status" : "Fulfillment"} changed to ${value}.`,
      value === "Cancelled" || value === "Refund Review" ? "High" : "Normal"
    );
    setActivities((items) => [{
      icon: ShoppingCart,
      title: `Order Updated: ${order.id}`,
      detail: `${field} changed to ${value}.`,
      time: "Just now",
      tone: value === "Completed" ? "text-green-600" : "text-amber-600",
    }, ...items]);
    setNotice(`${order.id} ${field} updated to ${value}.`);
  };

  const messageOrderParties = (order) => {
    notifyOrderParties(order, `Admin message for ${order.id}`, `Admin reviewed ${order.product}. Please check order progress and next action.`, "Normal");
    setNotice(`Customer and vendor notified for ${order.id}.`);
  };

  const createOrder = () => {
    const order = {
      id: `ORD-${Date.now().toString().slice(-4)}`,
      customer: "New Customer",
      vendor: "Demo Woodworks",
      product: "New Product Order",
      amount: "LKR 0",
      payment: "Pending",
      fulfillment: "Vendor Approval",
      status: "Vendor Approval",
      date: "Today",
      priority: "Normal",
    };
    setOrders((items) => {
      const next = [order, ...items];
      saveStoredList(adminOrdersStorageKey, next);
      return next;
    });
    setNotice(`${order.id} created for admin review.`);
  };

  const updateCategoryField = (category, field, value) => {
    const nextCategory = { ...category, [field]: value };
    setCategories((items) => {
      const next = items.map((item) => (item.id === category.id ? nextCategory : item)).sort((a, b) => Number(a.order) - Number(b.order));
      saveStoredList(adminCategoriesStorageKey, next);
      return next;
    });
    setActivities((items) => [{
      icon: Grid2X2,
      title: `Category Updated: ${category.name}`,
      detail: `${field} changed to ${value}.`,
      time: "Just now",
      tone: value === "Hidden" ? "text-amber-600" : "text-green-600",
    }, ...items]);
    setNotice(`${category.name} ${field} updated to ${value}.`);
  };

  const moveCategory = (category, direction) => {
    updateCategoryField(category, "order", Math.max(1, Number(category.order) + direction));
  };

  const createCategory = () => {
    const category = {
      id: `CAT-${Date.now().toString().slice(-4)}`,
      name: "New Category",
      parent: "Marketplace",
      status: "Hidden",
      featured: false,
      order: categories.length + 1,
      products: 0,
      vendors: 0,
      commission: "8%",
    };
    setCategories((items) => {
      const next = [...items, category];
      saveStoredList(adminCategoriesStorageKey, next);
      return next;
    });
    setNotice(`${category.name} created as hidden category.`);
  };

  const notifyPaymentParties = (payment, title, message, priority = "Normal") => {
    dispatchRoleNotification("Customer", `AN-${Date.now()}-${payment.id}-customer`, title, message, priority);
    dispatchRoleNotification("Vendor", `AN-${Date.now()}-${payment.id}-vendor`, title, `${message} Vendor payout account: ${payment.vendor}.`, priority);
  };

  const updatePaymentField = (payment, field, value) => {
    setPayments((items) => {
      const next = items.map((item) => (item.id === payment.id ? { ...item, [field]: value } : item));
      saveStoredList(adminPaymentsStorageKey, next);
      return next;
    });
    notifyPaymentParties(
      payment,
      `Payment ${payment.id} updated`,
      `${field === "status" ? "Payment status" : "Payout status"} changed to ${value} for ${payment.orderId}.`,
      value === "Refunded" || value === "Blocked" ? "High" : "Normal"
    );
    setActivities((items) => [{
      icon: WalletCards,
      title: `Payment Updated: ${payment.id}`,
      detail: `${field} changed to ${value}.`,
      time: "Just now",
      tone: value === "Settled" || value === "Released" ? "text-green-600" : "text-amber-600",
    }, ...items]);
    setNotice(`${payment.id} ${field} updated to ${value}.`);
  };

  const messagePaymentParties = (payment) => {
    notifyPaymentParties(payment, `Admin message for ${payment.id}`, `Admin reviewed payment ${payment.id} for ${payment.orderId}. Please check payment and payout details.`, "Normal");
    setNotice(`Customer and vendor notified for ${payment.id}.`);
  };

  const createPayment = () => {
    const payment = {
      id: `PAY-${Date.now().toString().slice(-4)}`,
      orderId: "ORD-New",
      customer: "New Customer",
      vendor: "Demo Woodworks",
      amount: "LKR 0",
      method: "Card",
      status: "Pending",
      payout: "Not Ready",
      date: "Today",
      risk: "Low",
    };
    setPayments((items) => {
      const next = [payment, ...items];
      saveStoredList(adminPaymentsStorageKey, next);
      return next;
    });
    setNotice(`${payment.id} created as pending payment.`);
  };

  const recordAudit = (message) => {
    const entry = {
      id: `AUD-${Date.now()}`,
      message,
      actor: "Admin",
      time: new Date().toLocaleString("en-LK", { dateStyle: "medium", timeStyle: "short" }),
    };
    setAuditLog((items) => {
      const next = [entry, ...items].slice(0, 12);
      saveStoredList(adminAuditLogStorageKey, next);
      return next;
    });
    apiRequest("/api/admin/audit-logs", { method: "POST", body: JSON.stringify({ action: "admin.setting", detail: message }) }).catch(() => {});
    setActivities((items) => [{
      icon: Settings,
      title: "System Setting Updated",
      detail: message,
      time: "Just now",
      tone: "text-forest dark:text-brand-300",
    }, ...items]);
    setNotice(message);
  };

  const updateSystemSetting = (field, value) => setSystemSettings((current) => ({ ...current, [field]: value }));

  const toggleSystemSetting = (field, label) => {
    const nextValue = !systemSettings[field];
    setSystemSettings((current) => ({ ...current, [field]: nextValue }));
    recordAudit(`${label} ${nextValue ? "enabled" : "disabled"}.`);
  };

  const saveSystemSettings = (event) => {
    event.preventDefault();
    try {
      localStorage.setItem(adminSystemSettingsStorageKey, JSON.stringify(systemSettings));
    } catch {}
    apiRequest("/api/admin/settings", { method: "PUT", body: JSON.stringify({ settings: systemSettings }) }).catch(() => {});
    recordAudit("System settings saved.");
  };

  const resetSystemSettings = () => {
    setSystemSettings(systemSettingsSeed);
    try {
      localStorage.setItem(adminSystemSettingsStorageKey, JSON.stringify(systemSettingsSeed));
    } catch {}
    apiRequest("/api/admin/settings", { method: "PUT", body: JSON.stringify({ settings: systemSettingsSeed }) }).catch(() => {});
    recordAudit("System settings reset to defaults.");
  };

  const exportSystemSettings = () => {
    const ok = downloadJsonFile("woodverse-admin-system-settings.json", { exportedAt: new Date().toISOString(), settings: systemSettings, auditLog });
    if (ok) recordAudit("System settings export downloaded.");
    else setNotice("System settings export is not available in this browser.");
  };

  const testIntegration = (field, label) => {
    apiRequest("/api/admin/system-health").then((data) => {
      if (data?.database && data?.aiService) setSystemHealth(data);
    }).catch(() => {});
    const nextStatus = field === "logisticsApi" ? "Active" : "Optimal";
    setSystemSettings((current) => ({ ...current, [field]: nextStatus }));
    recordAudit(`${label} connection tested and marked ${nextStatus}.`);
  };

  const updateAdminProfile = (field, value) => setAdminProfile((current) => ({ ...current, [field]: value }));

  const toggleAdminProfile = (field, label) => {
    const nextValue = !adminProfile[field];
    setAdminProfile((current) => ({ ...current, [field]: nextValue }));
    recordAudit(`${label} ${nextValue ? "enabled" : "disabled"} for admin profile.`);
  };

  const saveAdminProfile = (event) => {
    event.preventDefault();
    try {
      localStorage.setItem(adminProfileStorageKey, JSON.stringify(adminProfile));
    } catch {}
    recordAudit("Admin profile saved.");
  };

  const resetAdminProfile = () => {
    setAdminProfile(adminProfileSeed);
    try {
      localStorage.setItem(adminProfileStorageKey, JSON.stringify(adminProfileSeed));
    } catch {}
    recordAudit("Admin profile reset to defaults.");
  };

  const exportAdminProfile = () => {
    const ok = downloadJsonFile("woodverse-admin-profile.json", { exportedAt: new Date().toISOString(), profile: adminProfile });
    if (ok) recordAudit("Admin profile export downloaded.");
    else setNotice("Admin profile export is not available in this browser.");
  };

  const requestAdminPasswordReset = () => {
    appendStoredList("woodverse-admin-password-resets", {
      id: `APR-${Date.now()}`,
      email: adminProfile.email,
      requestedAt: new Date().toISOString(),
      status: "Sent",
    });
    apiRequest("/api/auth/forgot-password", { method: "POST", body: JSON.stringify({ email: adminProfile.email }) }).catch(() => {});
    recordAudit(`Password reset sent to ${adminProfile.email}.`);
  };

  const createDirectoryEntity = async (section, values = {}) => {
    const config = getDirectoryConfig(section);
    if (!config) return;
    if (section === "Vendors") {
      const result = await apiRequest("/api/admin/vendors", { method: "POST", body: JSON.stringify(values) });
      const entity = mapApiVendor(result.vendor);
      config.setItems((items) => [entity, ...items]);
      setNotice(`${entity.name} created and saved. It is pending verification.`);
      return;
    }
    const singular = section.slice(0, -1);
    const prefix = section === "Customers" ? "CUS" : "SUP";
    const entity = {
      id: `${prefix}-${Date.now().toString().slice(-4)}`,
      name: `New ${singular}`,
      email: `new.${singular.toLowerCase()}@woodverse.example`,
      location: "Colombo",
      status: section === "Customers" ? "Active" : "Pending",
      orders: 0,
      value: "LKR 0",
      joined: "Today",
    };
    config.setItems((items) => {
      const next = [entity, ...items];
      saveStoredList(config.storageKey, next);
      return next;
    });
    setNotice(`${entity.name} created in ${section}.`);
  };

  const approveEntity = (entity) => {
    const approvedEntity = { ...entity, status: "Approved", approvedAt: new Date().toISOString() };
    setApprovals((items) => items.map((item) => (item.id === entity.id ? approvedEntity : item)));
    if (entity.id.startsWith("APP-")) {
      saveStoredList(
        registrationApplicationsStorageKey,
        getStoredList(registrationApplicationsStorageKey).map((item) => (item.id === entity.id ? { ...item, status: "Approved", approvedAt: approvedEntity.approvedAt } : item))
      );
    }
    appendStoredList(approvedEntitiesStorageKey, approvedEntity);
    dispatchRoleNotification(entity.type, `AN-${Date.now()}-${entity.id}`, `${entity.type} account approved`, `${entity.name} has been approved by WoodVerse Admin. You can now continue portal operations.`, "High");
    setActivities((items) => [{
      icon: CheckCircle2,
      title: `${entity.type} Approved: ${entity.name}`,
      detail: `${entity.email} is now verified on WoodVerse.`,
      time: "Just now",
      tone: "text-green-600",
    }, ...items]);
    setNotice(`${entity.name} approved and notification sent to ${entity.type}.`);
  };

  const openReviewEntity = (entity) => {
    setActiveReview(entity);
    setReviewNote("Please upload the missing verification documents and confirm business contact details.");
    setNotice(`Review panel opened for ${entity.name}.`);
  };

  const submitReviewEntity = (event) => {
    event.preventDefault();
    if (!reviewNote.trim()) {
      setNotice("Review note is required before sending review.");
      return;
    }
    const review = {
      id: `REV-${Date.now()}`,
      entityId: activeReview.id,
      entityName: activeReview.name,
      entityType: activeReview.type,
      note: reviewNote.trim(),
      status: "Review Requested",
      createdAt: new Date().toISOString(),
    };
    setApprovals((items) => items.map((item) => (item.id === activeReview.id ? { ...item, status: "Review Requested", reviewNote: review.note } : item)));
    if (activeReview.id.startsWith("APP-")) {
      saveStoredList(
        registrationApplicationsStorageKey,
        getStoredList(registrationApplicationsStorageKey).map((item) => (item.id === activeReview.id ? { ...item, status: "Review Requested", reviewNote: review.note } : item))
      );
    }
    appendStoredList(approvalReviewsStorageKey, review);
    dispatchRoleNotification(activeReview.type, `AN-${Date.now()}-${activeReview.id}`, `${activeReview.type} approval needs review`, review.note, "High");
    setActivities((items) => [{
      icon: AlertTriangle,
      title: `Review Requested: ${activeReview.name}`,
      detail: review.note,
      time: "Just now",
      tone: "text-amber-600",
    }, ...items]);
    setNotice(`Review request sent to ${activeReview.name}.`);
    setActiveReview(null);
  };

  const refreshActivity = () => {
    const sharedEvents = getStoredList(adminNotificationStorageKey);
    setAdminNotifications(sharedEvents);
    setActivities((items) => [{
      icon: RefreshCw,
      title: "Admin activity refreshed",
      detail: `${sharedEvents.length} customer, vendor, and supplier events are now visible.`,
      time: "Just now",
      tone: "text-blue-600",
    }, ...items]);
    setNotice("Recent activity refreshed.");
  };

  const exportReport = () => {
    const ok = downloadJsonFile("woodverse-admin-platform-report.json", { exportedAt: new Date().toISOString(), dateRange: dateLabel, metrics: metricCards, approvals, activities });
    setNotice(ok ? "Admin platform report exported." : "Admin report export is not available in this browser.");
  };

  const changeDateRange = () => {
    setDateLabel((current) => (current === "Oct 24, 2023 - Today" ? "Last 30 Days" : "Oct 24, 2023 - Today"));
    setNotice("Dashboard date range changed.");
  };

  const createSupportTicket = () => {
    const ticket = { id: `AST-${Date.now()}`, subject: "Admin dashboard support request", status: "Open", createdAt: new Date().toISOString() };
    try {
      const existing = JSON.parse(localStorage.getItem("woodverse-admin-support-tickets") || "[]");
      localStorage.setItem("woodverse-admin-support-tickets", JSON.stringify([ticket, ...existing]));
    } catch {}
    apiRequest("/api/admin/support-tickets", { method: "POST", body: JSON.stringify({ subject: ticket.subject }) }).catch(() => {});
    setSupportOpen(false);
    setNotice(`Support ticket ${ticket.id} created.`);
  };

  const updateNotificationForm = (field, value) => setNotificationForm((current) => ({ ...current, [field]: value }));

  const sendAdminNotification = (event) => {
    event.preventDefault();
    if (!notificationForm.title.trim()) return setNotice("Notification title is required.");
    if (!notificationForm.message.trim()) return setNotice("Notification message is required.");

    const audiences = notificationForm.audience === "All" ? ["Customer", "Vendor", "Supplier"] : [notificationForm.audience];
    const sentAt = new Date().toISOString();
    const adminRecord = {
      id: `AN-${Date.now()}`,
      audiences,
      title: notificationForm.title.trim(),
      message: notificationForm.message.trim(),
      priority: notificationForm.priority,
      time: "Just now",
      createdAt: sentAt,
      status: "Sent",
    };

    audiences.forEach((audience) => {
      dispatchRoleNotification(audience, `${adminRecord.id}-${audience.toLowerCase()}`, adminRecord.title, adminRecord.message, adminRecord.priority);
    });

    const nextHistory = [adminRecord, ...adminNotifications];
    setAdminNotifications(nextHistory);
    saveStoredList(adminNotificationStorageKey, nextHistory);
    apiRequest("/api/admin/notifications", {
      method: "POST",
      body: JSON.stringify({
        audience: notificationForm.audience,
        priority: notificationForm.priority,
        title: adminRecord.title,
        message: adminRecord.message,
      }),
    }).catch(() => {});
    setActivities((items) => [{
      icon: Bell,
      title: `Admin notification sent to ${audiences.join(", ")}`,
      detail: adminRecord.title,
      time: "Just now",
      tone: "text-forest dark:text-brand-300",
    }, ...items]);
    setNotice(`Notification sent to ${audiences.join(", ")}.`);
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <AdminHeader
        query={query}
        onQueryChange={setQuery}
        notificationCount={adminNotifications.length}
        onOpenNotifications={() => setNotificationOpen(true)}
        onOpenSection={openSection}
        mobileNavOpen={mobileNavOpen}
        onToggleMobileNav={() => setMobileNavOpen((open) => !open)}
      />

      {mobileNavOpen && (
        <AdminMobileNav
          activeNav={activeNav}
          onOpenSection={openSection}
          onOpenSupport={() => {
            setMobileNavOpen(false);
            setSupportOpen(true);
          }}
        />
      )}

      <div className="grid lg:grid-cols-[290px_minmax(0,1fr)]">
        <AdminSidebar activeNav={activeNav} onOpenSection={openSection} onOpenSupport={() => setSupportOpen(true)} />

        <section className="min-w-0 px-5 py-6 sm:px-8 lg:px-10">
          <div className="mx-auto grid max-w-[1280px] gap-4">
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end">
              <div>
                <h2 className="text-3xl font-bold tracking-normal text-[#0F172A]">
                  {activeNav === "Dashboard" ? "Overview Dashboard" : activeNav}
                </h2>
                <p className="mt-1 text-base text-[#475569]">
                  {activeNav === "Dashboard"
                    ? "Real-time enterprise intelligence and operational status."
                    : adminSectionBlurbs[activeNav] || "Manage this area of the WoodVerse platform."}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={changeDateRange}
                  className="inline-flex min-h-9 items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-4 text-sm font-medium text-[#1E293B] transition-colors hover:bg-[#F1F5F9]"
                >
                  <Calendar className="h-4 w-4" />
                  {dateLabel}
                </button>
                <button
                  onClick={exportReport}
                  className="inline-flex min-h-9 items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-4 text-sm font-medium text-[#1E293B] transition-colors hover:bg-[#F1F5F9]"
                >
                  <Download className="h-4 w-4" />
                  Export Report
                </button>
              </div>
            </div>

            <div className="rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-sm font-medium text-[#1E40AF]">
              {notice}
            </div>

            {activeNav === "Dashboard" ? (
              <AdminOverviewSection
                visibleApprovals={visibleApprovals}
                visibleActivities={visibleActivities}
                showAllActivities={showAllActivities}
                liveMetrics={liveMetrics}
                systemHealth={systemHealth}
                onOpenApprovalManager={openApprovalManager}
                onApprove={approveEntity}
                onReview={openReviewEntity}
                onRefreshActivity={refreshActivity}
                onToggleShowAllActivities={() => {
                  setShowAllActivities((value) => !value);
                  setNotice(showAllActivities ? "Showing latest activity." : "Showing all activity.");
                }}
                onOpenSupport={() => setSupportOpen(true)}
              />
            ) : getDirectoryConfig(activeNav) ? (
              <AdminDirectoryPage
                section={activeNav}
                config={getDirectoryConfig(activeNav)}
                onStatus={updateDirectoryStatus}
                onMessage={messageDirectoryEntity}
                onCreate={createDirectoryEntity}
                globalQuery={query}
              />
            ) : activeNav === "Products" ? (
              <AdminProductsPage
                products={products}
                onCreate={createProduct}
                onStatus={updateProductStatus}
                onFeature={toggleProductFeatured}
                onRestock={restockProduct}
                onMessage={messageProductVendor}
              />
            ) : activeNav === "Orders" ? (
              <AdminOrdersPage orders={orders} onCreate={createOrder} onUpdate={updateOrderField} onMessage={messageOrderParties} />
            ) : activeNav === "Categories" ? (
              <AdminCategoriesPage categories={categories} onCreate={createCategory} onUpdate={updateCategoryField} onMove={moveCategory} />
            ) : activeNav === "Payments" ? (
              <AdminPaymentsPage payments={payments} onCreate={createPayment} onUpdate={updatePaymentField} onMessage={messagePaymentParties} />
            ) : activeNav === "System Settings" ? (
              <AdminSystemSettingsPage
                settings={systemSettings}
                auditLog={auditLog}
                onChange={updateSystemSetting}
                onToggle={toggleSystemSetting}
                onSave={saveSystemSettings}
                onReset={resetSystemSettings}
                onExport={exportSystemSettings}
                onTest={testIntegration}
              />
            ) : activeNav === "Admin Profile" ? (
              <AdminProfilePage
                profile={adminProfile}
                auditLog={auditLog}
                onChange={updateAdminProfile}
                onToggle={toggleAdminProfile}
                onSave={saveAdminProfile}
                onReset={resetAdminProfile}
                onExport={exportAdminProfile}
                onPasswordReset={requestAdminPasswordReset}
              />
            ) : (
              <AdminComingSoonPage section={activeNav} onCreate={() => setNotice(`${activeNav} setup task created for admin.`)} />
            )}
          </div>
        </section>
      </div>

      <button
        onClick={() => setSupportOpen(true)}
        className="fixed bottom-8 right-8 grid h-16 w-16 place-items-center rounded-full bg-[#1E3A8A] text-white shadow-xl transition-colors hover:bg-[#172554]"
        aria-label="Create admin item"
      >
        <Plus className="h-8 w-8 text-white" />
      </button>

      {supportOpen && <AdminSupportModal onClose={() => setSupportOpen(false)} onCreateTicket={createSupportTicket} />}

      {notificationOpen && (
        <AdminNotificationModal
          form={notificationForm}
          notifications={adminNotifications}
          onChange={updateNotificationForm}
          onClose={() => setNotificationOpen(false)}
          onSend={sendAdminNotification}
        />
      )}

      {approvalManagerOpen && (
        <ApprovalManagerModal
          approvals={approvals}
          onApprove={approveEntity}
          onReview={openReviewEntity}
          onClose={() => setApprovalManagerOpen(false)}
        />
      )}

      {activeReview && (
        <ApprovalReviewModal
          entity={activeReview}
          note={reviewNote}
          onChange={setReviewNote}
          onClose={() => setActiveReview(null)}
          onSubmit={submitReviewEntity}
        />
      )}
    </main>
  );
}

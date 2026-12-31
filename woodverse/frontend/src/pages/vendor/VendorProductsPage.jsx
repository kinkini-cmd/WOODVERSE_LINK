import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  PlusCircle,
  Save,
  Search,
} from "lucide-react";
import { publishAdminEvent } from "../../lib/adminEvents";
import { apiRequest } from "../../utils";
import { VendorHeader } from "./VendorHeader";
import { VendorSidebar } from "./VendorSidebar";
import { normalizeLkrPrice, parseOrderAmount } from "./format.js";
import { ProductStat } from "./orderParts";
import { requestVendorNewOrder } from "./orders.js";
import { initialVendorProducts } from "./seed.js";
import { ModalShell, SettingsInput, SettingsSelect } from "./shared";

const STATUS_LABELS = { draft: "Draft", pending_review: "Pending Review", published: "Published", archived: "Archived" };
const DEFAULT_IMAGE = "/assets/workspace-desk-neutral.webp";

function fromApiProduct(row) {
  return {
    id: row.id,
    name: row.name,
    category: /gift/i.test(row.category || "") ? "Wooden Gifts" : "Furniture",
    material: row.material || "Wood",
    price: normalizeLkrPrice(row.price || 0),
    stock: Number(row.stock_quantity || 0),
    status: STATUS_LABELS[row.status] || "Draft",
    image: row.image_url || DEFAULT_IMAGE,
    isApiProduct: true,
  };
}

function toApiProduct(form) {
  return {
    name: form.name,
    // The storefront has two sections, "furniture" and "gift".
    category: /gift/i.test(form.category) ? "gift" : "furniture",
    material: form.material,
    price: parseOrderAmount(form.price),
    stockQuantity: form.stock,
    imageUrl: form.image,
    status: toApiStatus(form.status),
  };
}

function toApiStatus(label) {
  return label.toLowerCase().replaceAll(" ", "_");
}

export function VendorProductsPage() {
  const [notice, setNotice] = useState("Products loaded.");
  const [products, setProducts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("woodverse-vendor-products") || "null") || initialVendorProducts;
    } catch {
      return initialVendorProducts;
    }
  });
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [activeProduct, setActiveProduct] = useState(null);
  const [modalMode, setModalMode] = useState(null);
  const [usingDatabaseProducts, setUsingDatabaseProducts] = useState(false);

  const filteredProducts = products.filter((product) => {
    const matchesQuery = `${product.name} ${product.category} ${product.material}`.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = status === "All" || product.status === status;
    return matchesQuery && matchesStatus;
  });
  const publishedCount = products.filter((product) => product.status === "Published").length;
  const lowStockCount = products.filter((product) => product.stock <= 10).length;

  // Only the demo list lives in the browser. Real products belong to the database.
  useEffect(() => {
    if (usingDatabaseProducts) return;
    try {
      localStorage.setItem("woodverse-vendor-products", JSON.stringify(products));
    } catch {}
  }, [products, usingDatabaseProducts]);

  useEffect(() => {
    let cancelled = false;
    apiRequest("/api/vendor/products")
      .then(({ products: rows = [] }) => {
        if (cancelled || !Array.isArray(rows)) return;
        setProducts(rows.map(fromApiProduct));
        setUsingDatabaseProducts(true);
        setNotice(rows.length ? "Live vendor products loaded." : "You have no products yet. Add your first one to get started.");
      })
      .catch(() => { if (!cancelled) setNotice("Live inventory is unavailable. The current product list is a local demo."); });
    return () => { cancelled = true; };
  }, []);

  const openAddProduct = () => {
    setActiveProduct(null);
    setModalMode("product");
  };

  const openEditProduct = (product) => {
    setActiveProduct(product);
    setModalMode("product");
  };

  const replaceProduct = (row) => {
    const saved = fromApiProduct(row);
    setProducts((items) => (items.some((item) => item.id === saved.id)
      ? items.map((item) => (item.id === saved.id ? saved : item))
      : [saved, ...items]));
    return saved;
  };

  const saveProduct = async (form) => {
    const normalizedProduct = {
      ...form,
      name: form.name.trim(),
      material: form.material.trim(),
      price: normalizeLkrPrice(form.price),
      stock: Math.max(0, Number(form.stock)),
    };
    if (usingDatabaseProducts) {
      // An error is thrown back to the form, which stays open with what was typed.
      const { product } = await apiRequest(activeProduct ? `/api/products/${activeProduct.id}` : "/api/products", {
        method: activeProduct ? "PATCH" : "POST",
        body: JSON.stringify(toApiProduct(normalizedProduct)),
      });
      const saved = replaceProduct(product);
      setStatus("All");
      setQuery("");
      setNotice(saved.status === "Pending Review"
        ? `${saved.name} saved and sent to WoodVerse for review.`
        : `${saved.name} saved as ${saved.status.toLowerCase()}.`);
      setModalMode(null);
      setActiveProduct(null);
      return;
    }
    if (activeProduct) {
      setProducts((items) => items.map((item) => (item.id === activeProduct.id ? { ...item, ...normalizedProduct } : item)));
      setStatus(normalizedProduct.status);
      setQuery("");
      setNotice(`${normalizedProduct.name} updated.`);
    } else {
      const numericIds = products.map((item) => Number(item.id.replace("VP-", ""))).filter(Boolean);
      const nextId = `VP-${Math.max(...numericIds, 1000) + 1}`;
      setProducts((items) => [{ id: nextId, ...normalizedProduct }, ...items]);
      setStatus(normalizedProduct.status);
      setQuery("");
      setNotice(`${normalizedProduct.name} added to vendor products as ${nextId}.`);
    }
    setModalMode(null);
    setActiveProduct(null);
  };

  const updateStatus = async (id, nextStatus) => {
    const targetProduct = products.find((item) => item.id === id);
    if (targetProduct?.isApiProduct) {
      try {
        const { product } = await apiRequest(`/api/products/${id}`, { method: "PATCH", body: JSON.stringify({ status: toApiStatus(nextStatus) }) });
        const saved = replaceProduct(product);
        setNotice(saved.status === "Pending Review" ? `${saved.name} sent to WoodVerse for review.` : `${saved.name} is now ${saved.status.toLowerCase()}.`);
      } catch (error) {
        setNotice(`${targetProduct.name} was not changed: ${error.message}`);
      }
      return;
    }
    setProducts((items) => items.map((item) => (item.id === id ? { ...item, status: nextStatus } : item)));
    setStatus(nextStatus);
    setQuery("");
    publishAdminEvent("Vendor", `Product ${id} ${nextStatus.toLowerCase()}`, `Vendor updated product "${targetProduct?.name || id}" status to ${nextStatus}.`, nextStatus === "Archived" ? "Normal" : "High");
    setNotice(`Product ${id} marked as ${nextStatus}.`);
  };

  const restockProduct = async (product) => {
    const nextStock = product.stock + 10;
    if (product.isApiProduct) {
      try {
        const result = await apiRequest(`/api/products/${product.id}`, {
          method: "PATCH",
          body: JSON.stringify({ stockQuantity: nextStock }),
        });
        setProducts((items) => items.map((item) => (item.id === product.id ? { ...item, stock: Number(result.product.stock_quantity) } : item)));
        setNotice(result.restockNotificationsSent
          ? `${product.name} is back in stock. ${result.restockNotificationsSent} customer${result.restockNotificationsSent === 1 ? " was" : "s were"} notified.`
          : `${product.name} stock increased to ${nextStock} units.`);
      } catch (error) {
        setNotice(error.message || "Could not update product stock.");
      }
      return;
    }
    setProducts((items) => items.map((item) => (item.id === product.id ? { ...item, stock: nextStock } : item)));
    setNotice(`${product.name} stock increased by 10 units${usingDatabaseProducts ? "." : " in the local demo."}`);
  };

  return (
    <main className="min-h-screen bg-[#f8f4ec] pb-24 text-[#303833] lg:pb-0">
      <div className="grid min-h-screen lg:grid-cols-[280px_minmax(0,1fr)]">
        <VendorSidebar active="Products" onNavigate={setNotice} onNewOrder={requestVendorNewOrder} />

        <section className="min-w-0">
          <VendorHeader onAction={setNotice} onNotifications={() => setNotice("Notifications are available from the Dashboard page.")} unreadCount={0} status="Products" />

          <div className="mx-auto grid w-full max-w-[1480px] gap-4 px-5 py-6 sm:px-8 lg:px-10">
            <section className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end">
              <div>
                <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-forest">Vendor Portal</p>
                <h1 className="mt-2 text-3xl font-semibold leading-tight text-ink">Products</h1>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
                  Manage vendor catalog items, stock, pricing, and publish status for customer-facing products.
                </p>
              </div>
              <button onClick={openAddProduct} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-forest px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-forest-700">
                <PlusCircle className="h-5 w-5" />
                Add Product
              </button>
            </section>

            <div className="rounded-lg border border-[#cbd7cf] bg-white px-4 py-3 text-sm font-semibold text-forest shadow-sm">
              {notice}
            </div>

            <section className="grid gap-4 md:grid-cols-3">
              <ProductStat icon={Archive} label="Total Products" value={String(products.length).padStart(2, "0")} />
              <ProductStat icon={CheckCircle2} label="Published" value={String(publishedCount).padStart(2, "0")} />
              <ProductStat icon={AlertTriangle} label="Low Stock" value={String(lowStockCount).padStart(2, "0")} warning />
            </section>

            <section className="rounded-xl border border-line bg-white p-3 shadow-sm sm:p-4">
              <div className="mb-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                <label className="flex min-h-11 items-center rounded-lg border border-line bg-white px-3 text-[#747a76]">
                  <Search className="h-4 w-4 shrink-0" />
                  <input value={query} onChange={(event) => setQuery(event.target.value)} className="min-w-0 flex-1 bg-transparent px-3 text-sm font-semibold outline-none" placeholder="Search products, category, material..." />
                </label>
                <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-slate-200/70 bg-[#eceef1] p-1.5 shadow-inner dark:border-white/10 dark:bg-[#192420]">
                  {["All", "Published", "Pending Review", "Draft", "Archived"].map((item) => (
                    <button
                      key={item}
                      onClick={() => setStatus(item)}
                      className={`min-h-8 rounded-xl px-4 text-xs font-semibold transition-all duration-200 ${
                        status === item
                          ? "bg-white text-[#253243] shadow-[0_2px_5px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)] dark:bg-[#25352f] dark:text-emerald-100"
                          : "bg-transparent text-[#5a6878] hover:text-[#253243] dark:text-stone-400 dark:hover:text-stone-100"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} onEdit={() => openEditProduct(product)} onRestock={() => restockProduct(product)} onStatus={updateStatus} />
                ))}
              </div>
              {filteredProducts.length === 0 && <p className="rounded-lg bg-[#f8f4ec] p-3 text-sm font-semibold text-muted">No products match this filter.</p>}
            </section>
          </div>
        </section>
      </div>

      {modalMode === "product" && <ProductFormModal product={activeProduct} live={usingDatabaseProducts} onClose={() => { setModalMode(null); setActiveProduct(null); }} onSubmit={saveProduct} />}
    </main>
  );
}

export function ProductCard({ product, onEdit, onRestock, onStatus }) {
  const isArchived = product.status === "Archived";
  // An admin publishes real products, so vendors submit them for review.
  const submit = product.isApiProduct ? ["Pending Review", "Submit for Review"] : ["Published", "Publish Product"];
  return (
    <article className="w-full overflow-hidden rounded-xl border border-line bg-white shadow-sm">
      <div className="aspect-[5/4] overflow-hidden bg-[#f3eee6]">
        <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
      </div>
      <div className="grid gap-3 p-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold leading-tight text-ink">{product.name}</h2>
              <p className="mt-1 text-xs text-muted">{product.category} - {product.material}</p>
            </div>
            <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-extrabold uppercase ${product.status === "Published" ? "bg-[#d9ecd8] text-forest" : product.status === "Draft" ? "bg-[#fff0cd] text-brand-700" : "bg-[#e9e4dc] text-muted"}`}>
              {product.status}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-[#f8f4ec] px-2.5 py-2">
              <span className="block text-xs font-extrabold uppercase text-muted">Price</span>
              <strong className="mt-1 block text-[13px]">{product.price}</strong>
            </div>
            <div className="rounded-lg bg-[#f8f4ec] px-2.5 py-2">
              <span className="block text-xs font-extrabold uppercase text-muted">Stock</span>
              <strong className={`mt-1 block text-[13px] ${product.stock <= 10 ? "text-red-700" : "text-ink"}`}>{product.stock} units</strong>
            </div>
          </div>
        </div>

        <div className="grid gap-2">
          <div className="grid grid-cols-2 gap-2">
            <button onClick={onEdit} className="min-h-9 rounded-lg border border-line bg-white px-2 text-xs font-extrabold text-slate-700">Edit</button>
            <button onClick={onRestock} className="min-h-9 rounded-lg bg-[#eef4ef] px-2 text-xs font-extrabold text-forest">Restock</button>
          </div>
          {(isArchived || (product.isApiProduct && product.status === "Draft")) && (
            <button onClick={() => onStatus(product.id, submit[0])} className="min-h-9 rounded-lg bg-forest px-2 text-xs font-extrabold text-white">
              {submit[1]}
            </button>
          )}
          {!isArchived && (
            <button onClick={() => onStatus(product.id, "Archived")} className="min-h-9 rounded-lg bg-[#e9e4dc] px-2 text-xs font-extrabold text-slate-700">
              Archive Product
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductFormModal({ product, live = false, onClose, onSubmit }) {
  const [form, setForm] = useState({
    name: product?.name || "",
    category: product?.category || "Furniture",
    material: product?.material || "",
    price: product?.price || "",
    stock: product?.stock ?? 1,
    status: product?.status || "Draft",
    image: product?.image || "/assets/workspace-desk-neutral.webp",
  });
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const statusOptions = !live
    ? ["Draft", "Published", "Archived"]
    : ["Draft", "Pending Review", ...(product?.status === "Published" ? ["Published"] : []), "Archived"];

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const submitProduct = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError("Product name is required.");
      return;
    }
    if (!form.material.trim()) {
      setError("Material is required.");
      return;
    }
    if (parseOrderAmount(form.price) <= 0) {
      setError("Enter a valid product price.");
      return;
    }
    if (!Number.isFinite(Number(form.stock)) || Number(form.stock) < 0) {
      setError("Stock must be zero or more.");
      return;
    }
    if (!Number.isInteger(Number(form.stock))) {
      setError("Stock must be a whole number.");
      return;
    }
    setIsSaving(true);
    try {
      await onSubmit(form);
    } catch (saveError) {
      setError(saveError.message || "The product could not be saved. Please try again.");
      setIsSaving(false);
    }
  };

  return (
    <ModalShell title={product ? "Edit Product" : "Add Product"} subtitle="Manage product details shown in the vendor catalog." onClose={onClose}>
      <form onSubmit={submitProduct} className="grid max-h-[calc(90vh-86px)] overflow-y-auto">
        <div className="grid gap-4 px-5 py-5 sm:px-6">
          <div className="overflow-hidden rounded-lg border border-[#d9d5cd] bg-[#f3eee6]">
            <img src={form.image} alt={form.name || "Product preview"} className="h-44 w-full object-cover" />
          </div>
          {error && <p className="rounded-lg border border-[#f0b4b4] bg-[#fff0f0] px-3 py-2 text-sm font-bold text-[#b10015]">{error}</p>}
          <SettingsInput label="Product Name" value={form.name} onChange={(value) => updateField("name", value)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <SettingsSelect label="Category" value={form.category} options={live ? ["Furniture", "Wooden Gifts"] : ["Furniture", "Living Room", "Bedroom", "Wooden Gifts", "Office"]} onChange={(value) => updateField("category", value)} />
            <SettingsInput label="Material" value={form.material} onChange={(value) => updateField("material", value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SettingsInput label="Price" value={form.price} onChange={(value) => updateField("price", value)} />
            <SettingsInput label="Stock" type="number" value={form.stock} onChange={(value) => updateField("stock", value)} />
          </div>
          <SettingsSelect label="Image" value={form.image} options={["/assets/workspace-desk-neutral.webp", "/assets/product-walnut-task-table.webp", "/assets/royal-majesty-sofa-set.webp", "/assets/signature-bedframe.webp", "/assets/product-carved-gift-box.webp", "/assets/product-modular-shelf-unit.webp"]} onChange={(value) => updateField("image", value)} />
          <SettingsSelect label="Status" value={form.status} options={statusOptions} onChange={(value) => updateField("status", value)} />
        </div>
        <div className="sticky bottom-0 flex flex-wrap justify-end gap-3 border-t border-[#d9d5cd] bg-white px-5 py-4 sm:px-6">
          <button type="button" onClick={onClose} className="min-h-9 rounded-lg border border-line bg-white px-4 text-sm font-extrabold text-slate-700">Cancel</button>
          <button type="submit" disabled={isSaving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-forest px-4 text-sm font-extrabold text-white">
            <Save className="h-4 w-4" />
            {isSaving ? "Saving..." : product ? "Save Product" : "Add Product"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}


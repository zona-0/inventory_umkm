"use client";
import CrudPage from "../../components/CrudPage.jsx";
import { api, rupiah, stockStatus } from "../../lib/api";

const STATUS = { ok: ["In Stock", "st-ok"], low: ["Low Stock", "st-low"], out: ["Out of Stock", "st-out"] };
const supplierOf = (r, extra) =>
  r.supplierName ||
  (typeof r.supplier === "string" ? r.supplier : r.supplier?.name) ||
  (extra?.suppliers || []).find((s) => s.id === r.supplierId)?.name ||
  "-";

const loadSuppliers = async () => ({ suppliers: await api("/api/suppliers").catch(() => []) });

function exportProductsCsv(rows, extra) {
  const head = ["SKU Code", "Product Name", "Category", "Supplier", "Unit Price / pcs", "Remaining Stock", "Stock Status"];
  const lines = rows.map((r) => [r.id, r.name, r.category, supplierOf(r, extra), r.price, r.stock, STATUS[stockStatus(r)][0]]);
  const csv = [head, ...lines].map((row) => row.map((c) => `"${c}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "products.csv";
  a.click();
}

export default function ProductsPage() {
  return (
    <CrudPage
      title="Products" crumb="Inventory Catalog" singular="Product" label="products" endpoint="/api/products"
      searchPlaceholder="Search products..."
      extraLoad={loadSuppliers}
      onExport={exportProductsCsv}
      stats={(rows) => [
        { icon: "archive", label: "Total Products", value: rows.length, note: "Registered catalog items" },
        { icon: "layers", label: "Total Stock", value: rows.reduce((s, p) => s + p.stock, 0).toLocaleString("en-US"), note: "Available inventory units" },
        { icon: "warn", iconColor: "#eab308", label: "Low Stock Items", value: rows.filter((p) => stockStatus(p) === "low").length, note: "Items below threshold" },
        { icon: "xcircle", iconColor: "var(--red)", label: "Out of Stock", value: rows.filter((p) => p.stock === 0).length, note: "Items unavailable for dispatch" },
      ]}
      filters={[
        { key: "cat", label: "All Categories", options: (rows) => [...new Set(rows.map((r) => r.category))].map((c) => ({ value: c, label: c })), match: (r, v) => r.category === v },
        { key: "st", label: "All Statuses", options: () => [{ value: "ok", label: "In Stock" }, { value: "low", label: "Low Stock" }, { value: "out", label: "Out of Stock" }], match: (r, v) => stockStatus(r) === v },
      ]}
      sorts={[
        { value: "id", label: "Sort by: SKU Code", compare: (a, b) => a.id.localeCompare(b.id) },
        { value: "name", label: "Sort by: Product Name", compare: (a, b) => a.name.localeCompare(b.name) },
        { value: "price_asc", label: "Sort by: Unit Price / pcs (Low-High)", compare: (a, b) => a.price - b.price },
        { value: "price_desc", label: "Sort by: Unit Price / pcs (High-Low)", compare: (a, b) => b.price - a.price },
        { value: "stock", label: "Sort by: Remaining Stock", compare: (a, b) => a.stock - b.stock },
      ]}
      columns={[
        { key: "id", label: "SKU Code", render: (r) => <b className="mono">{r.id}</b> },
        { key: "name", label: "Product Name", render: (r) => <b style={{ fontWeight: 600 }}>{r.name}</b> },
        { key: "category", label: "Category" },
        { key: "supplierName", label: "Supplier", render: (r, extra) => supplierOf(r, extra) },
        { key: "price", label: "Unit Price / pcs", num: true, render: (r) => <span className="mono">{rupiah(r.price)}</span> },
        { key: "stock", label: "Remaining Stock", num: true, render: (r) => <b className={stockStatus(r) === "ok" ? "" : STATUS[stockStatus(r)][1]}>{r.stock}</b> },
        { key: "status", label: "Stock Status", render: (r) => <span className={`status ${STATUS[stockStatus(r)][1]}`}>{STATUS[stockStatus(r)][0]}</span> },
      ]}
      fields={[
        { name: "name", label: "Product name" }, { name: "category", label: "Category" },
        { name: "price", label: "Unit price / pcs (Rp)", type: "number" }, { name: "stock", label: "Initial stock", type: "number" },
        { name: "minStock", label: "Minimum stock", type: "number" },
        { name: "supplierId", label: "Supplier", options: (extra) => (extra.suppliers || []).map((s) => ({ value: s.id, label: s.name })) },
      ]}
      detail={(r, extra) => [["SKU Code", r.id], ["Product Name", r.name], ["Category", r.category], ["Supplier", supplierOf(r, extra)], ["Unit Price / pcs", rupiah(r.price)], ["Remaining Stock", r.stock], ["Minimum Stock", r.minStock], ["Stock Status", STATUS[stockStatus(r)][0]]]}
    />
  );
}



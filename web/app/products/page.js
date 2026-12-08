"use client";
import CrudPage from "../../components/CrudPage";
import Icon from "../../components/Icons";
import { rupiah, stockStatus } from "../../lib/api";

const STATUS = { ok: ["In Stock", "st-ok"], low: ["Low Stock", "st-low"], out: ["Out of Stock", "st-out"] };

export default function ProductsPage() {
  return (
    <CrudPage
      title="Products" crumb="Inventory Catalog" singular="Product" label="products" endpoint="/api/products"
      stats={(rows) => [
        { icon: "archive", label: "Total Products", value: rows.length, note: "Registered catalog items" },
        { icon: "layers", label: "Total Stock", value: rows.reduce((s, p) => s + p.stock, 0).toLocaleString("en-US"), note: "Available inventory units" },
        { icon: "warn", label: "Low Stock Items", value: rows.filter((p) => stockStatus(p) === "low").length, note: "Items below threshold" },
        { icon: "xcircle", label: "Out of Stock", value: rows.filter((p) => p.stock === 0).length, note: "Items unavailable for dispatch" },
      ]}
      filters={[
        { key: "cat", label: "All Categories", options: (rows) => [...new Set(rows.map((r) => r.category))].map((c) => ({ value: c, label: c })), match: (r, v) => r.category === v },
        { key: "st", label: "All Statuses", options: () => [{ value: "ok", label: "In Stock" }, { value: "low", label: "Low Stock" }, { value: "out", label: "Out of Stock" }], match: (r, v) => stockStatus(r) === v },
      ]}
      columns={[
        { key: "id", label: "SKU Code", render: (r) => <b className="mono">{r.id}</b> },
        { key: "name", label: "Product Name", render: (r) => <b style={{ fontWeight: 600 }}>{r.name}</b> },
        { key: "category", label: "Category" },
        { key: "price", label: "Unit Price", num: true, render: (r) => <span className="mono">{rupiah(r.price)}</span> },
        { key: "stock", label: "Remaining Stock", num: true, render: (r) => <b className={stockStatus(r) === "ok" ? "" : STATUS[stockStatus(r)][1]}>{r.stock}</b> },
        { key: "status", label: "Stock Status", render: (r) => <span className={`status ${STATUS[stockStatus(r)][1]}`}>{STATUS[stockStatus(r)][0]}</span> },
      ]}
      fields={[
        { name: "name", label: "Product name" }, { name: "category", label: "Category" },
        { name: "price", label: "Unit price (Rp)", type: "number" }, { name: "stock", label: "Initial stock", type: "number" },
        { name: "minStock", label: "Minimum stock", type: "number" },
      ]}
      aside={(rows) => {
        const alerts = rows.filter((p) => stockStatus(p) !== "ok");
        return (
          <section className="panel">
            <div className="panel-head"><div><h3>Low Stock Alerts</h3><p>Products that need inventory attention.</p></div></div>
            <div className="panel-body" style={{ maxHeight: 420, overflowY: "auto" }}>
              {alerts.length === 0 ? <div className="empty" style={{ padding: 12 }}>All products are above their minimum stock.</div> : (
                <div className="alerts">
                  {alerts.map((p) => (
                    <div key={p.id} className={`alert-card ${p.stock === 0 ? "out" : "low"}`}>
                      <div className="top"><b className="n"><Icon name={p.stock === 0 ? "xcircle" : "warn"} size={15} /> {p.name} <span className="muted" style={{ fontWeight: 500 }}>({p.stock === 0 ? "Out of Stock" : "Low Stock"})</span></b><span className="u">{p.stock} units</span></div>
                      <p>Minimum {p.minStock} units.</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      }}
      detail={(r) => [["SKU Code", r.id], ["Product Name", r.name], ["Category", r.category], ["Unit Price", rupiah(r.price)], ["Remaining Stock", r.stock], ["Minimum Stock", r.minStock], ["Stock Status", STATUS[stockStatus(r)][0]]]}
    />
  );
}

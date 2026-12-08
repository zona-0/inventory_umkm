"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AppShell from "../../components/AppShell";
import Icon from "../../components/Icons";
import { Stat, SearchBox } from "../../components/ui";
import { api, rupiah, stockStatus } from "../../lib/api";

const STATUS = { ok: ["In Stock", "st-ok"], low: ["Low Stock", "st-low"], out: ["Out of Stock", "st-out"] };

function smooth(pts) {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const lo = Math.min(p1[1], p2[1]), hi = Math.max(p1[1], p2[1]), cl = (v) => Math.max(lo, Math.min(hi, v));
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${cl(p1[1] + (p2[1] - p0[1]) / 6)} ${p2[0] - (p3[0] - p1[0]) / 6},${cl(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]},${p2[1]}`;
  }
  return d;
}

function LineChart({ series }) {
  const W = 640, H = 240, L = 36, B = 28, T = 12, R = 24;
  const max = Math.max(10, ...series.flatMap((s) => [s.in, s.out]));
  const top = Math.ceil(max / 10) * 10;
  const x = (i) => L + (i * (W - L - R)) / (series.length - 1);
  const y = (v) => T + (1 - v / top) * (H - T - B);
  const inP = series.map((s, i) => [x(i), y(s.in)]), outP = series.map((s, i) => [x(i), y(s.out)]);
  const area = `${smooth(inP)} L${x(series.length - 1)},${H - B} L${x(0)},${H - B} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(top * f));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Incoming and outgoing stock for the last 7 days">
      <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a90e2" stopOpacity=".22" /><stop offset="1" stopColor="#4a90e2" stopOpacity="0" /></linearGradient></defs>
      {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#e3e8ef" strokeDasharray="4 4" /><text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#7a8695">{t}</text></g>)}
      <path d={area} fill="url(#g)" />
      <path d={smooth(inP)} fill="none" stroke="#4a90e2" strokeWidth="2.4" />
      <path d={smooth(outP)} fill="none" stroke="#142d4e" strokeWidth="2.4" />
      {series.map((s, i) => <text key={s.date} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#7a8695">{new Date(s.date + "T00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}</text>)}
    </svg>
  );
}

function Donut({ parts }) {
  const total = parts.reduce((s, p) => s + p.v, 0) || 1, R = 46, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <svg viewBox="0 0 120 120" width="130" height="130" role="img" aria-label="Stock distribution">
      <circle cx="60" cy="60" r={R} fill="none" stroke="#edf1f7" strokeWidth="16" />
      {parts.map((p) => { const len = (p.v / total) * C; const el = <circle key={p.label} cx="60" cy="60" r={R} fill="none" stroke={p.color} strokeWidth="16" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} transform="rotate(-90 60 60)" />; acc += len; return el; })}
      <text x="60" y="58" textAnchor="middle" fontFamily="Manrope" fontWeight="700" fontSize="22" fill="#202b38">{parts.reduce((s, p) => s + p.v, 0)}</text>
      <text x="60" y="73" textAnchor="middle" fontSize="8" fontWeight="600" fill="#7a8695">TOTAL</text>
    </svg>
  );
}

export default function DashboardPage() {
  const [d, setD] = useState(null);
  const [prods, setProds] = useState([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("stokumkm_token")) return;
    Promise.all([api("/api/dashboard"), api("/api/products")])
      .then(([dash, p]) => { setD(dash); setProds(p); })
      .catch((e) => setError(e.message));
  }, []);

  const products = useMemo(() => prods.filter((p) => `${p.name} ${p.category}`.toLowerCase().includes(q.toLowerCase())).slice(0, 5), [prods, q]);
  const alerts = d ? d.lowStock.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())) : [];

  return (
    <AppShell title="Dashboard">
      {error && <div className="alert alert-error">{error}</div>}
      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search products..." />
        <div className="grp">
          <Link href="/products?new=1" className="btn btn-primary"><Icon name="plus" size={16} />Add Product</Link>
        </div>
      </div>
      {d && (<>
        <div className="stats">
          <Stat icon="archive" label="Total Products" value={d.totalJenisProduk} note="Registered catalog items" />
          <Stat icon="layers" label="Total Stock" value={d.totalStock.toLocaleString("en-US")} note="Available inventory units" />
          <Stat icon="cash" label="Total Inventory Value" value={rupiah(d.totalNilaiStok)} note="Valuation of available stock" />
          <Stat icon="warn" label="Low Stock Items" value={d.lowCount} note="Items below threshold" />
          <Stat icon="xcircle" label="Out of Stock" value={d.outOfStock} note="Items unavailable for dispatch" />
        </div>

        <div className="row2">
          <section className="panel">
            <div className="panel-head">
              <div><h3>Inventory Overview</h3><p>Incoming and outgoing units per day</p></div>
              <div className="legend"><span><i style={{ background: "#4a90e2" }} />Incoming Stock</span><span><i style={{ background: "#142d4e" }} />Outgoing Stock</span><span className="chip">Last 7 Days</span></div>
            </div>
            <div className="panel-body"><LineChart series={d.series} /></div>
          </section>
          <section className="panel">
            <div className="panel-head"><div><h3>Stock Distribution</h3><p>Overview of product availability</p></div></div>
            <div className="panel-body">
              <div className="donut-wrap">
                <Donut parts={[{ label: "In Stock", v: d.inStockCount, color: "#142d4e" }, { label: "Low Stock", v: d.lowCount, color: "#f4a340" }, { label: "Out of Stock", v: d.outOfStock, color: "#a9b3c1" }]} />
                <div className="dlist">
                  {[["In Stock", d.inStockCount, "#142d4e"], ["Low Stock", d.lowCount, "#f4a340"], ["Out of Stock", d.outOfStock, "#a9b3c1"]].map(([l, v, c]) => (
                    <div key={l}><span><i style={{ background: c }} />{l}<small>{v} {v === 1 ? "product" : "products"}</small></span><b>{Math.round((v / (d.totalJenisProduk || 1)) * 100)}%</b></div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="row2">
          <section className="panel">
            <div className="panel-head"><div><h3>Product Snapshot</h3><p>Latest products in your catalog.</p></div><Link className="link" href="/products">View All Products →</Link></div>
            <div className="table-wrap">
              {products.length === 0 ? <div className="empty">No products found.</div> : (
                <table>
                  <thead><tr><th>Product Name</th><th>Category</th><th className="num">Unit Price</th><th className="num">Stock</th><th>Status</th></tr></thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td>{p.name}<div className="mono muted">{p.id}</div></td>
                        <td>{p.category}</td>
                        <td className="num mono">{rupiah(p.price)}</td>
                        <td className="num">{p.stock}</td>
                        <td><span className={`status ${STATUS[stockStatus(p)][1]}`}>{STATUS[stockStatus(p)][0]}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
          <section className="panel">
            <div className="panel-head"><div><h3>Low Stock Alerts</h3><p>Products that need inventory attention.</p></div><Link className="link" href="/products">View All Products →</Link></div>
            <div className="panel-body" style={{ maxHeight: 360, overflowY: "auto" }}>
              {alerts.length === 0 ? <div className="empty" style={{ padding: 12 }}>All products are above their minimum stock.</div> : (
                <div className="alerts">
                  {alerts.map((p) => (
                    <div key={p.id} className={`alert-card ${p.stock === 0 ? "out" : "low"}`}>
                      <div className="top"><b className="n"><Icon name={p.stock === 0 ? "xcircle" : "warn"} size={15} /> {p.name} <span className="muted" style={{ fontWeight: 500 }}>({p.stock === 0 ? "Out of Stock" : "Low Stock"})</span></b><span className="u">{p.stock} units</span></div>
                      <p>Minimum {p.minStock} units. Current stock needs attention.</p>
                      <Link className={`btn ${p.stock === 0 ? "btn-danger" : "btn-secondary"}`} href="/products">Edit Product</Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </>)}
    </AppShell>
  );
}

"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AppShell from "../../components/AppShell.jsx";
import Icon from "../../components/Icons.jsx";
import { Stat, SearchBox } from "../../components/ui.jsx";
import { api, rupiah, fmtWhen } from "../../lib/api";

const NAVY = "#142d4e", BLUE = "#4a90e2", ORANGE = "#f4a340", GREY = "#a9b3c1";
const RANGES = [["7", "Last 7 Days"], ["30", "30 Days"], ["90", "90 Days"]];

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

function buildSeries(trx, range) {
  const days = Number(range), step = days === 90 ? 7 : 1, n = Math.ceil(days / step);
  const end = new Date(); end.setHours(0, 0, 0, 0);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const to = new Date(end); to.setDate(end.getDate() - i * step);
    const from = new Date(to); from.setDate(to.getDate() - step + 1);
    const hit = trx.filter((t) => { const x = new Date(t.date); x.setHours(0, 0, 0, 0); return x >= from && x <= to; });
    out.push({ label: to, in: hit.filter((t) => t.type === "IN").reduce((s, t) => s + t.quantity, 0), out: hit.filter((t) => t.type === "OUT").reduce((s, t) => s + t.quantity, 0) });
  }
  return out;
}

function LineChart({ series }) {
  const [hover, setHover] = useState(null);
  const W = 640, H = 250, L = 36, B = 28, T = 14, R = 24;
  const max = Math.max(10, ...series.flatMap((s) => [s.in, s.out]));
  const top = Math.ceil(max / 20) * 20;
  const x = (i) => L + (i * (W - L - R)) / (series.length - 1);
  const y = (v) => T + (1 - v / top) * (H - T - B);
  const inP = series.map((s, i) => [x(i), y(s.in)]), outP = series.map((s, i) => [x(i), y(s.out)]);
  const area = `${smooth(inP)} L${x(series.length - 1)},${H - B} L${x(0)},${H - B} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(top * f));
  const fmt = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const every = Math.ceil(series.length / 7);
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.max(0, Math.min(series.length - 1, Math.round(((px - L) / (W - L - R)) * (series.length - 1)))));
  };
  const h = hover !== null ? series[hover] : null;
  const tx = h ? Math.min(Math.max(x(hover) - 55, L), W - R - 110) : 0;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Incoming and outgoing stock" onMouseMove={move} onMouseLeave={() => setHover(null)}>
      <defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BLUE} stopOpacity=".2" /><stop offset="1" stopColor={NAVY} stopOpacity=".04" /></linearGradient></defs>
      {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#e3e8ef" strokeDasharray="4 4" /><text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#202b38">{t}</text></g>)}
      <path d={area} fill="url(#gArea)" />
      <path d={smooth(inP)} fill="none" stroke={BLUE} strokeWidth="2.4" />
      <path d={smooth(outP)} fill="none" stroke={NAVY} strokeWidth="2.4" />
      {series.map((s, i) => i % every === 0 && <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#202b38">{fmt(s.label)}</text>)}
      {h && (
        <g>
          <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="#c9d1dc" strokeDasharray="3 3" />
          <circle cx={x(hover)} cy={y(h.in)} r="4" fill="#fff" stroke={BLUE} strokeWidth="2" />
          <circle cx={x(hover)} cy={y(h.out)} r="4" fill="#fff" stroke={NAVY} strokeWidth="2" />
          <rect x={tx} y={T + 4} width="110" height="40" rx="6" fill={NAVY} />
          <text x={tx + 12} y={T + 21} fontSize="11.5" fontWeight="700" fill="#fff">{fmt(h.label)} Status</text>
          <text x={tx + 12} y={T + 36} fontSize="10.5" fill="#cdd9ea">+{h.in} In / -{h.out} Out</text>
        </g>
      )}
    </svg>
  );
}

function Donut({ parts, active, onHover }) {
  const [tip, setTip] = useState(null);
  const sum = parts.reduce((s, p) => s + p.v, 0), total = sum || 1, R = 46, C = 2 * Math.PI * R;
  const activePart = parts.find((p) => p.label === active) || null;
  const pct = (v) => (sum ? Math.round((v / sum) * 100) : 0);
  let acc = 0;
  const move = (e, p) => {
    const r = e.currentTarget.ownerSVGElement.getBoundingClientRect();
    setTip({ x: e.clientX - r.left, y: e.clientY - r.top, p });
    onHover(p.label);
  };
  return (
    <div className="donut-box" onMouseLeave={() => { setTip(null); onHover(null); }}>
      <svg viewBox="0 0 120 120" width="150" height="150" role="img" aria-label="Stock distribution">
        <circle cx="60" cy="60" r={R} fill="none" stroke="#edf1f7" strokeWidth="14" />
        {parts.map((p) => {
          const len = (p.v / total) * C;
          const offset = -acc; acc += len;
          if (!p.v) return null;
          const isOn = active === p.label;
          return (
            <circle key={p.label} cx="60" cy="60" r={R} fill="none" stroke={p.color} strokeWidth={isOn ? 17 : 14}
              strokeDasharray={`${len} ${C - len}`} strokeDashoffset={offset} transform="rotate(-90 60 60)"
              style={{ cursor: "pointer", pointerEvents: "stroke", opacity: active && !isOn ? 0.45 : 1, transition: "stroke-width .15s ease, opacity .15s ease" }}
              onMouseEnter={(e) => move(e, p)} onMouseMove={(e) => move(e, p)} />
          );
        })}
        <text x="60" y="58" textAnchor="middle" fontFamily="Manrope" fontWeight="700" fontSize="24" fill="#202b38">{activePart ? activePart.v : sum}</text>
        <text x="60" y="74" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#7b8796">{activePart ? `${pct(activePart.v)}%` : "TOTAL"}</text>
      </svg>
      {tip && (
        <div className="donut-tip" style={{ left: tip.x, top: tip.y }} role="status">
          <b><i style={{ background: tip.p.color }} />{tip.p.label}</b>
          <span>{tip.p.v} {tip.p.v === 1 ? "product" : "products"} ({pct(tip.p.v)}%)</span>
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const [d, setD] = useState(null);
  const [trx, setTrx] = useState([]);
  const [prods, setProds] = useState([]);
  const [q, setQ] = useState("");
  const [range, setRange] = useState("7");
  const [typeFilter, setTypeFilter] = useState("");
  const [menu, setMenu] = useState(false);
  const [donutHover, setDonutHover] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      const [dashRes, trxRes, prodRes] = await Promise.allSettled([api("/api/dashboard"), api("/api/transactions"), api("/api/products")]);
      if (!alive) return;
      if (dashRes.status === "fulfilled") setD(dashRes.value);
      else if (dashRes.reason?.message !== "Not signed in or invalid token") setError(dashRes.reason?.message || "Failed to load dashboard");
      if (trxRes.status === "fulfilled") setTrx(Array.isArray(trxRes.value) ? trxRes.value : []);
      if (prodRes.status === "fulfilled") setProds(Array.isArray(prodRes.value) ? prodRes.value : []);
    }
    load();
    return () => { alive = false; };
  }, []);

  const price = (id) => prods.find((p) => p.id === id)?.price || 0;
  const series = useMemo(() => buildSeries(trx, range), [trx, range]);
  const recent = useMemo(() => trx.filter((t) => (!typeFilter || t.type === typeFilter) && t.productName.toLowerCase().includes(q.toLowerCase())).slice(0, 4), [trx, typeFilter, q]);
  const topSelling = useMemo(() => {
    const totals = new Map();
    trx.filter((t) => t.type === "OUT").forEach((t) => {
      const cur = totals.get(t.productId) || { id: t.productId, name: t.productName, qty: 0 };
      cur.qty += Number(t.quantity || 0); totals.set(t.productId, cur);
    });
    const list = [...totals.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
    const max = list[0]?.qty || 1;
    return list.map((item, i) => ({ ...item, pct: Math.round((item.qty / max) * 100), rank: i + 1 }));
  }, [trx]);

  function exportCsv() {
    const rows = [["Time", "Product", "SKU", "Type", "Quantity", "Transaction Value", "Performed By"], ...recent.map((t) => [t.date, t.productName, t.productId, t.type === "IN" ? "Stock In" : "Stock Out", (t.type === "IN" ? "+" : "-") + t.quantity, t.quantity * price(t.productId), t.userName])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n")], { type: "text/csv" }));
    a.download = "recent-stock-movements.csv"; a.click();
  }

  return (
    <AppShell title="Dashboard">
      {error && <div className="alert alert-error">{error}</div>}
      <div className="toolbar dash-tools"><SearchBox value={q} onChange={setQ} placeholder="Search products..." /></div>

      {d && (<>
        <div className="stats">
          <Stat icon="archive" label="Total Products" value={d.totalJenisProduk} note="Registered catalog items" />
          <Stat icon="layers" label="Total Stock" value={d.totalStock.toLocaleString("en-US")} note="Available inventory units" />
          <Stat icon="cash" label="Total Inventory Value" value={rupiah(d.totalNilaiStok)} note="Valuation of available stock" />
          <Stat icon="warn" iconColor="#eab308" label="Low Stock Items" value={d.lowCount} note="Items below threshold" />
          <Stat icon="xcircle" iconColor="var(--red)" label="Out of Stock" value={d.outOfStock} note="Items unavailable for dispatch" />
        </div>

        <div className="row2 dash-row">
          <section className="panel">
            <div className="panel-head">
              <div><h3>Inventory Overview</h3><p>Monitor your incoming and outgoing inventory</p></div>
              <div className="head-right">
                <div className="legend"><span><i style={{ background: BLUE }} />Incoming Stock</span><span><i style={{ background: NAVY }} />Outgoing Stock</span></div>
                <div className="range" role="group" aria-label="Range">{RANGES.map(([v, l]) => <button key={v} className={range === v ? "on" : ""} onClick={() => setRange(v)}>{l}</button>)}</div>
              </div>
            </div>
            <div className="panel-body"><LineChart series={series} /></div>
          </section>

          <div className="dash-side-stack">
            <section className="panel">
              <div className="panel-head">
                <div><h3>Stock Distribution</h3><p>Overview of product availability</p></div>
                <span className="chip">{d.totalJenisProduk} products</span>
              </div>
              <div className="panel-body">
                <div className="donut-wrap">
                  <Donut
                    parts={[{ label: "In Stock", v: d.inStockCount, color: NAVY }, { label: "Low Stock", v: d.lowCount, color: ORANGE }, { label: "Out of Stock", v: d.outOfStock, color: GREY }]}
                    active={donutHover} onHover={setDonutHover}
                  />
                  <div className="dlist">
                    {[["In Stock", d.inStockCount, NAVY], ["Low Stock", d.lowCount, ORANGE], ["Out of Stock", d.outOfStock, GREY]].map(([l, v, c]) => (
                      <div key={l} className={`drow ${donutHover === l ? "on" : ""}`} onMouseEnter={() => setDonutHover(l)} onMouseLeave={() => setDonutHover(null)}>
                        <span><i style={{ background: c }} />{l}<small>{v} {v === 1 ? "product" : "products"}</small></span>
                        <b>{Math.round((v / (d.totalJenisProduk || 1)) * 100)}%</b>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="panel stock-alert-panel">
              <div className="panel-head">
                <div><h3>Low Stock Alerts</h3><p>Products that need attention</p></div>
              </div>
              <div className="panel-body">
                {d.lowStock.length === 0 ? (
                  <div className="stock-alert-empty"><span>All products are above minimum stock.</span></div>
                ) : (
                  <div className="stock-alert-list">
                    {d.lowStock.slice(0, 3).map((p) => (
                      <div key={p.id} className={`stock-alert-item ${p.stock === 0 ? "out" : "low"}`}>
                        <span className={`stock-alert-ic ${p.stock === 0 ? "out" : "low"}`} aria-hidden="true">
                          <Icon name={p.stock === 0 ? "xcircle" : "warn"} size={16} />
                        </span>
                        <div className="stock-alert-main">
                          <b>{p.name}</b>
                          <small>{p.stock === 0 ? "Out of stock" : "Below minimum"}</small>
                        </div>
                        <div className="stock-alert-right">
                          <span className="stock-alert-qty">{p.stock} left</span>
                          <Link className="stock-alert-action" href={`/transactions?type=IN&product=${p.id}`}>Restock <Icon name="arrow" size={13} /></Link>
                        </div>
                      </div>
                    ))}
                    {d.lowStock.length > 3 && <Link href="/products" className="stock-alert-more">View {d.lowStock.length - 3} more in Products <Icon name="arrow" size={13} /></Link>}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>

        <div className="row2 dash-row">
          <section className="panel">
            <div className="panel-head">
              <div><h3>Recent Stock Movements</h3><p>Latest inventory operations.</p></div>
              <div className="head-right">
                <div className="menu-wrap">
                  <button className="btn btn-secondary btn-sm" onClick={() => setMenu(!menu)}><Icon name="filter" size={15} />Filter View<Icon name="chevdown" size={14} /></button>
                  {menu && <div className="menu">{[["", "All types"], ["IN", "Stock In"], ["OUT", "Stock Out"]].map(([v, l]) => <button key={v} className={typeFilter === v ? "on" : ""} onClick={() => { setTypeFilter(v); setMenu(false); }}>{l}</button>)}</div>}
                </div>
                <button className="btn btn-secondary btn-sm" onClick={exportCsv}><Icon name="download" size={15} />Export CSV</button>
                <Link className="link" href="/transactions">View All <Icon name="arrow" size={14} /></Link>
              </div>
            </div>
            <div className="table-wrap">
              {recent.length === 0 ? <div className="empty">No stock movements found.</div> : (
                <table className="slim">
                  <thead><tr><th>Time</th><th>Product Name</th><th>Type</th><th className="num">Quantity</th><th className="num">Transaction Value</th><th>Performed By</th></tr></thead>
                  <tbody>
                    {recent.map((t) => (
                      <tr key={t.id}>
                        <td style={{ whiteSpace: "nowrap" }}>{fmtWhen(t.date)}</td>
                        <td>{t.productName}<div className="mono muted sku">{t.productId}</div></td>
                        <td style={{ whiteSpace: "nowrap" }}><span className={`type-pill ${t.type === "IN" ? "in" : "out"}`}>{t.type === "IN" ? "Stock In" : "Stock Out"}</span></td>
                        <td className={`num ${t.type === "IN" ? "pos" : "neg"}`}>{t.type === "IN" ? "+" : "-"}{t.quantity}</td>
                        <td className="num mono">{rupiah(t.quantity * price(t.productId))}</td>
                        <td>{t.userName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="tfoot"><span>Showing {recent.length} most recent stock movements</span><span>Audit log updated</span></div>
          </section>

          <section className="panel">
            <div className="panel-head"><div><h3>Top Selling Products</h3><p>Highest outgoing unit volume.</p></div><Link className="link" href="/products">View Products <Icon name="arrow" size={14} /></Link></div>
            <div className="panel-body">
              {topSelling.length === 0 ? <div className="empty" style={{ padding: 12 }}>No outgoing stock movements yet.</div> : (
                <div className="top-products">
                  {topSelling.map((item) => (
                    <div key={item.id} className="top-product-row">
                      <span className="top-product-name" title={item.name}>{item.name}</span>
                      <span className="top-product-note">Outgoing</span>
                      <div className="top-product-stats">
                        <span className="top-product-qty">{item.qty}</span>
                        <span className="top-product-qty-label">sold</span>
                      </div>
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

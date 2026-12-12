"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import AppShell from "../../components/AppShell.jsx";
import Icon from "../../components/Icons.jsx";
import DonutChart from "../../components/DonutChart.jsx";
import { Stat, SearchBox } from "../../components/ui.jsx";
import { FlipWords } from "../../components/ui/flip-words.jsx";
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
  const W = 640, H = 260, L = 36, B = 34, T = 16, R = 24;
  const max = Math.max(10, ...series.flatMap((s) => [s.in, s.out]));
  const top = Math.ceil(max / 20) * 20 || 20;
  const x = (i) => L + (i * (W - L - R)) / Math.max(1, series.length - 1);
  const y = (v) => T + (1 - v / top) * (H - T - B);
  const inP = series.map((s, i) => [x(i), y(s.in)]), outP = series.map((s, i) => [x(i), y(s.out)]);
  const area = `${smooth(inP)} L${x(series.length - 1)},${H - B} L${x(0)},${H - B} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(top * f));
  const fmt = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const every = Math.max(1, Math.ceil(series.length / 7));
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.max(0, Math.min(series.length - 1, Math.round(((px - L) / (W - L - R)) * Math.max(1, series.length - 1)))));
  };
  const h = hover !== null ? series[hover] : null;
  const tx = h ? Math.min(Math.max(x(hover) - 55, L), W - R - 110) : 0;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Incoming and outgoing stock" onMouseMove={move} onMouseLeave={() => setHover(null)}>
      <defs>
        <linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={BLUE} stopOpacity=".28" />
          <stop offset="100%" stopColor={BLUE} stopOpacity=".02" />
        </linearGradient>
      </defs>
      {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#e3e8ef" strokeDasharray="4 4" /><text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#202b38">{t}</text></g>)}
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="#d7e0ea" />
      <motion.path d={area} fill="url(#gArea)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, ease: "easeOut" }} />
      <motion.path d={smooth(inP)} fill="none" stroke={BLUE} strokeWidth="2.6" strokeLinecap="round" initial={{ pathLength: 0, opacity: 0.4 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 1.1, ease: "easeOut" }} />
      <motion.path d={smooth(outP)} fill="none" stroke={NAVY} strokeWidth="2.6" strokeLinecap="round" initial={{ pathLength: 0, opacity: 0.4 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 1.1, ease: "easeOut", delay: 0.12 }} />
      {series.map((s, i) => (
        <g key={i}>
          <motion.circle cx={x(i)} cy={y(s.in)} r="2.5" fill={BLUE} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 + i * 0.03, duration: 0.25 }} />
          <motion.circle cx={x(i)} cy={y(s.out)} r="2.5" fill={NAVY} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.58 + i * 0.03, duration: 0.25 }} />
          {i % every === 0 && <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#202b38">{fmt(s.label)}</text>}
        </g>
      ))}
      {h && (
        <g>
          <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="#c9d1dc" strokeDasharray="3 3" />
          <circle cx={x(hover)} cy={y(h.in)} r="4.5" fill="#fff" stroke={BLUE} strokeWidth="2" />
          <circle cx={x(hover)} cy={y(h.out)} r="4.5" fill="#fff" stroke={NAVY} strokeWidth="2" />
          <rect x={tx} y={T + 4} width="110" height="40" rx="6" fill={NAVY} />
          <text x={tx + 12} y={T + 21} fontSize="11.5" fontWeight="700" fill="#fff">{fmt(h.label)} Status</text>
          <text x={tx + 12} y={T + 36} fontSize="10.5" fill="#cdd9ea">+{h.in} In / -{h.out} Out</text>
        </g>
      )}
    </svg>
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
  const [hoveredSegment, setHoveredSegment] = useState(null);
  const [showInvDetails, setShowInvDetails] = useState(false);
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
          <div className="stat stat-feature">
            <div className="stat-top"><span className="stat-ic stat-ic-feature"><Icon name="cash" size={18} /></span>Total Inventory Value</div>
            <div className="stat-value stat-value-feature">
              <FlipWords words={[rupiah(d.totalNilaiStok)]} duration={600000} className="value-flip" />
            </div>
            <div className="stat-note">Valuation of available stock</div>
          </div>
          <Stat icon="warn" iconColor="#eab308" label="Low Stock Items" value={d.lowCount} note="Items below threshold" />
          <Stat icon="xcircle" iconColor="var(--red)" label="Out of Stock" value={d.outOfStock} note="Items unavailable for dispatch" />
        </div>

        <div className="row2 dash-row">
          <section className="panel">
            <div className="panel-head">
              <div><h3>Inventory Overview</h3><p>Monitor your incoming and outgoing inventory</p></div>
              <div className="head-right">
                <div className="range" role="group" aria-label="Range">{RANGES.map(([v, l]) => <button key={v} className={range === v ? "on" : ""} onClick={() => setRange(v)}>{l}</button>)}</div>
              </div>
            </div>
            <div className="panel-body">
              <LineChart series={series} />
              <div className="legend chart-legend"><span><i style={{ background: BLUE }} />Incoming Stock</span><span><i style={{ background: NAVY }} />Outgoing Stock</span></div>
            </div>
          </section>

          <div className="dash-side-stack">
            <section className="panel">
              <div className="panel-head">
                <div><h3>Stock Distribution</h3><p>Overview of product availability</p></div>
                <span className="chip">{d.totalJenisProduk} products</span>
              </div>
              <div className="panel-body">
                {(() => {
                  const parts = [
                    { label: "In Stock", value: d.inStockCount, color: NAVY },
                    { label: "Low Stock", value: d.lowCount, color: ORANGE },
                    { label: "Out of Stock", value: d.outOfStock, color: GREY },
                  ];
                  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
                  const active = hoveredSegment;
                  return (
                    <div className="donut-wrap">
                      <DonutChart
                        data={parts}
                        totalValue={total}
                        size={170}
                        strokeWidth={22}
                        animationDuration={1.1}
                        animationDelayPerSegment={0.06}
                        onSegmentHover={(seg) => setHoveredSegment(seg || null)}
                        centerContent={
                          <AnimatePresence mode="wait">
                            <motion.div
                              key={active?.label || "total"}
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.9 }}
                              transition={{ duration: 0.2, ease: "easeOut" }}
                              className="donut-center"
                            >
                              <span className="donut-center-label">{active?.label || "TOTAL"}</span>
                              <strong className="donut-center-value">{active ? active.value : d.totalJenisProduk}</strong>
                              <span className="donut-center-sub">
                                {active ? `${Math.round((active.value / total) * 100)}%` : "products"}
                              </span>
                            </motion.div>
                          </AnimatePresence>
                        }
                      />
                      <div className="dlist">
                        {parts.map((p) => (
                          <div key={p.label} className={`drow ${hoveredSegment?.label === p.label ? "on" : ""}`} onMouseEnter={() => setHoveredSegment(p)} onMouseLeave={() => setHoveredSegment(null)}>
                            <span><i style={{ background: p.color }} />{p.label}<small>{p.value} {p.value === 1 ? "product" : "products"}</small></span>
                            <b>{Math.round((p.value / total) * 100)}%</b>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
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
                    {d.lowStock.slice(0, 2).map((p) => (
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
                    {d.lowStock.length > 2 && <Link href="/products" className="stock-alert-more">View {d.lowStock.length - 2} more in Products <Icon name="arrow" size={13} /></Link>}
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
              <div className="dash-table-wrap">
                {recent.length === 0 ? <div className="empty">No stock movements found.</div> : (
                  <div className="recent-list">
                    <div className="recent-head">
                      <span>Time</span><span>Product Name</span><span>Type</span><span className="num">Quantity</span><span className="num">Transaction Value</span><span className="num">Performed By</span>
                    </div>
                    {recent.map((t) => (
                      <div key={t.id} className="recent-row">
                        <span className="recent-time">{fmtWhen(t.date)}</span>
                        <span className="recent-product"><b>{t.productName}</b><small className="mono muted">{t.productId}</small></span>
                        <span><span className={`type-pill ${t.type === "IN" ? "in" : "out"}`}>{t.type === "IN" ? "Stock In" : "Stock Out"}</span></span>
                        <span className={`num ${t.type === "IN" ? "pos" : "neg"}`}>{t.type === "IN" ? "+" : "-"}{t.quantity}</span>
                        <span className="num"><span className={`mono value-pill ${t.type === "IN" ? "pos" : "neg"}`}>{t.type === "IN" ? "+" : "-"}{rupiah(t.quantity * price(t.productId))}</span></span>
                        <span className="num">{t.userName}</span>
                      </div>
                    ))}
                  </div>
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


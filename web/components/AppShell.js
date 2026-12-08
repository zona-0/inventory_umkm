"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getSession, clearSession, api } from "../lib/api";
import Icon from "./Icons";

const MENU = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/products", label: "Product", icon: "box" },
  { href: "/transactions", label: "Transaction", icon: "swap" },
  { href: "/suppliers", label: "Supplier", icon: "truck" },
  { label: "Users", icon: "users", disabled: true },
];

export default function AppShell({ title, crumb, children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [min, setMin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [userMenu, setUserMenu] = useState(false);
  const [notifMenu, setNotifMenu] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const userRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    const s = getSession();
    if (!s) { router.replace("/login"); return; }
    try { setMin(localStorage.getItem("stokumkm_nav") === "min" || window.innerWidth < 720); } catch {}
    api("/api/auth/me")
      .then((me) => {
        setUser(me);
        setChecking(false);
      })
      .catch(() => { clearSession(); router.replace("/login"); });
  }, [router]);

  useEffect(() => {
    if (!user) return;
    api("/api/dashboard").then((d) => setAlerts(Array.isArray(d?.lowStock) ? d.lowStock : [])).catch(() => {});
  }, [user, pathname]);

  useEffect(() => {
    function close(e) {
      if (userRef.current && !userRef.current.contains(e.target)) setUserMenu(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifMenu(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function toggle() {
    const next = !min; setMin(next);
    try { localStorage.setItem("stokumkm_nav", next ? "min" : "full"); } catch {}
  }
  if (checking || !user) return null;
  return (
    <div className={`shell ${min ? "min" : ""}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo-frame">
            <img src="/logo.png" alt="stokUMKM logo" className="brand-logo" />
          </div>
          <span className="label-t brand-name">stok<span className="brand-accent">UMKM</span></span>
        </div>
        <div className="nav-label label-t">Main Menu</div>
        <nav className="nav">
          {MENU.map((m) => {
            const content = <><span className="nav-ic"><Icon name={m.icon} size={18} /></span><span className="label-t">{m.label}</span></>;
            return m.disabled ? (
              <span key={m.label} className="nav-item disabled" title="Tidak tersedia" aria-disabled="true">{content}</span>
            ) : (
              <Link key={m.href} href={m.href} title={m.label} className={`nav-item ${pathname === m.href ? "active" : ""}`}>{content}</Link>
            );
          })}
        </nav>
        <div className="sb-mid">
          <div className="sb-mid-line" />
          <button className="collapse-pill" title={min ? "Expand menu" : "Collapse menu"} aria-label="Toggle menu width" onClick={toggle}>
            <span className="label-t">Collapse</span>
            <span className="collapse-ic"><Icon name={min ? "expand" : "collapse"} size={min ? 20 : 18} /></span>
          </button>
        </div>
        <div className="sb-foot sb-foot-art" aria-hidden="true">
          <div className="sb-art-card">
            <svg className="sidebar-illu" viewBox="0 0 180 170">
              <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 162V58l40-22 40 22v104" />
                <path d="M96 162V80l38-20 38 20v82" />
                <path d="M16 90h80M16 122h80M16 150h80M96 110h76M96 140h76" />
                <path d="M56 58v32M134 80v30" />
                <rect x="30" y="102" width="16" height="14" rx="1.5" />
                <rect x="66" y="102" width="16" height="14" rx="1.5" />
                <rect x="30" y="132" width="16" height="14" rx="1.5" />
                <rect x="108" y="122" width="16" height="14" rx="1.5" />
                <rect x="144" y="122" width="16" height="14" rx="1.5" />
              </g>
            </svg>
          </div>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <h1>{title}{crumb && <span className="crumb">/ {crumb}</span>}</h1>
          <div className="topbar-right">
            <div className="notif-wrap" ref={notifRef}>
              <button
                className="icon-btn notif-btn"
                onClick={() => {
                  const next = !notifMenu;
                  setNotifMenu(next);
                  if (next) api("/api/dashboard").then((d) => setAlerts(Array.isArray(d?.lowStock) ? d.lowStock : [])).catch(() => {});
                }}
                aria-label="Notifications"
                aria-expanded={notifMenu}
              >
                <Icon name="bell" size={18} />
                {alerts.length > 0 && <span className="notif-dot" />}
              </button>
              {notifMenu && (
                <div className="menu notif-menu" role="menu">
                  <div className="notif-head">
                    <span>Low Stock Alerts ({alerts.length})</span>
                    <Link href="/products" className="link" onClick={() => setNotifMenu(false)}>View All →</Link>
                  </div>
                  {alerts.length === 0 ? (
                    <div className="notif-empty">All products are above their minimum stock.</div>
                  ) : (
                    <div className="notif-list">
                      {alerts.map((p) => (
                        <div key={p.id} className={`notif-card ${p.stock === 0 ? "out" : "low"}`}>
                          <div className="notif-card-top">
                            <b className="n">
                              <Icon name={p.stock === 0 ? "xcircle" : "warn"} size={14} />
                              {p.name}
                              <span className="paren">({p.stock === 0 ? "Out of Stock" : "Low Stock"})</span>
                            </b>
                            <span className="u">{p.stock} units</span>
                          </div>
                          <p>{p.stock === 0 ? "Zero units available for dispatch" : `Stock level below ${p.minStock} unit buffer`}</p>
                          <p className="notif-sup">Supplier: {p.supplierName || "-"} - {p.supplierPhone || "-"}</p>
                          <div className="notif-actions">
                            {p.stock === 0
                              ? <Link className="btn btn-danger btn-sm" href={`/transactions?type=IN&product=${p.id}`} onClick={() => setNotifMenu(false)}>Restock</Link>
                              : <Link className="btn btn-secondary btn-sm" href="/products" onClick={() => setNotifMenu(false)}>Review</Link>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="user-menu-wrap" ref={userRef}>
              <button className="user-chip user-chip-btn" onClick={() => setUserMenu((v) => !v)} aria-haspopup="menu" aria-expanded={userMenu}>
                <div className="avatar">{user.name.trim()[0].toUpperCase()}</div>
                <div className="user-chip-text"><b>{user.name}</b><small>{user.role === "owner" ? "Business Owner" : "Staff"}</small></div>
                <Icon name="chevdown" size={16} />
              </button>
              {userMenu && (
                <div className="menu user-menu" role="menu">
                  <button role="menuitem" onClick={() => { clearSession(); router.replace("/login"); }}><Icon name="logout" size={15} />Sign out</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}

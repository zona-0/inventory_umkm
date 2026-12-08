"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getSession, clearSession } from "../lib/api";
import Icon from "./Icons";

const MENU = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/products", label: "Product", icon: "box" },
  { label: "Transaction", icon: "swap", disabled: true },
  { label: "Supplier", icon: "truck", disabled: true },
  { label: "Users", icon: "users", disabled: true },
];

export default function AppShell({ title, crumb, children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [min, setMin] = useState(false);

  useEffect(() => {
    const s = getSession();
    if (!s) router.replace("/login"); else setUser(s);
    try { setMin(localStorage.getItem("stokumkm_nav") === "min" || window.innerWidth < 720); } catch {}
  }, [router]);

  function toggle() {
    const next = !min; setMin(next);
    try { localStorage.setItem("stokumkm_nav", next ? "min" : "full"); } catch {}
  }
  if (!user) return null;
  return (
    <div className={`shell ${min ? "min" : ""}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo-frame">
            <img src="/logo.png" alt="stokUMKM logo" className="brand-logo" />
          </div>
          <span className="label-t">stok<span className="brand-accent">UMKM</span></span>
        </div>
        <nav className="nav">
          {MENU.map((m) => {
            const content = <><Icon name={m.icon} /><span className="label-t">{m.label}</span></>;
            return m.disabled ? (
              <span key={m.label} className="nav-item disabled" title="Tidak tersedia" aria-disabled="true">{content}</span>
            ) : (
              <Link key={m.href} href={m.href} title={m.label} className={`nav-item ${pathname === m.href ? "active" : ""}`}>{content}</Link>
            );
          })}
        </nav>
        <div className="sb-foot">
          <button className="sb-btn" title="Log out" onClick={() => { clearSession(); router.replace("/login"); }}><Icon name="logout" /><span className="label-t">Log out</span></button>
          <button className="sb-btn" title={min ? "Expand menu" : "Collapse menu"} aria-label="Toggle menu width" onClick={toggle}><Icon name="chevron" className="chev" /><span className="label-t">Collapse menu</span></button>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <h1>{title}{crumb && <span className="crumb">/ {crumb}</span>}</h1>
          <div className="user-chip">
            <div><b>{user.name}</b><small>{user.role === "owner" ? "Business Owner" : "Staff"}</small></div>
            <div className="avatar">{user.name.trim()[0].toUpperCase()}</div>
          </div>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}

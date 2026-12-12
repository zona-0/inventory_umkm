"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowLeftToLine, ArrowRightFromLine, LogOut, Search, X } from "lucide-react";
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { useGSAP } from "@gsap/react";

const styles = `
.gn-scope {
  --gn-card: #16345a;
  --gn-ink: #f4f8fc;
  --gn-muted: rgba(231,240,250,.78);
  --gn-accent: #f4a340;
  --gn-ring: rgba(126,180,255,.45);
  --gn-line: rgba(255,255,255,.14);
  --gn-tint: #142d4e;
  --gn-edge-light: rgba(255,255,255,.9);
  --gn-shadow: rgba(7,18,34,.55);
  --gn-selection: rgba(74,144,226,.22);
  color: var(--gn-ink);
  font: inherit;
  min-inline-size: 0;
  max-inline-size: 100%;
  height: 100%;
}
.gn-scope *, .gn-scope *::before, .gn-scope *::after { box-sizing: border-box; }
.gn-scope [hidden] { display: none !important; }
.gn-scope a { color: inherit; text-decoration: none; }
.gn-scope button, .gn-scope input { font: inherit; color: inherit; }
.gn-scope button { cursor: pointer; }
.gn-scope :focus-visible { outline: 2px solid var(--gn-ring); outline-offset: 2px; }
.gn-material {
  --gn-scrim: 58%;
  --gn-face-light: 6%;
  background:
    linear-gradient(160deg, color-mix(in srgb, var(--gn-edge-light) var(--gn-face-light), transparent), transparent 42%),
    linear-gradient(180deg, color-mix(in srgb, #1a3f6b 74%, transparent), color-mix(in srgb, #102744 86%, transparent));
  -webkit-backdrop-filter: blur(var(--gn-blur)) saturate(var(--gn-saturation));
  backdrop-filter: blur(var(--gn-blur)) saturate(var(--gn-saturation));
  box-shadow:
    inset 0 0 0 .75px rgba(255,255,255,.12),
    inset 0 1px 1px rgba(255,255,255,.18),
    0 14px 28px -16px rgba(5,14,28,.45);
}
.gn-sidebar {
  position: relative;
  inline-size: 252px;
  max-inline-size: 100%;
  min-block-size: 100%;
  padding: 14px 12px;
  border-radius: 0 12px 12px 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.gn-sidebar-surface { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; }
.gn-sidebar > :not(.gn-sidebar-surface) { position: relative; }
.gn-sidebar[data-expanded="false"] { inline-size: 76px; padding-inline: 10px; border-radius: 0 12px 12px 0; }
.gn-sidebar :is(button, input, a) { min-block-size: 44px; }
.gn-sidebar :is(button, a) { min-inline-size: 44px; touch-action: manipulation; }
.gn-sidebar button { display:grid; place-items:center; background:transparent; border:0; border-radius:12px; inline-size:44px; padding:0; flex:0 0 44px; }
.gn-sidebar :is(button, a):hover { background: rgba(255,255,255,.08); }
.gn-sidebar svg { inline-size: 18px; block-size: 18px; stroke-width: 1.8; flex: none; }
.gn-sidebar-brand { display:flex; align-items:center; gap:10px; padding:4px 2px 14px; margin-bottom:2px; border-bottom:1px solid var(--gn-line); }
.gn-sidebar-brand button { margin-inline-start:auto; color:#fff; }
.gn-sidebar[data-expanded="false"] .gn-sidebar-brand { flex-direction:column; gap:6px; }
.gn-sidebar[data-expanded="false"] .gn-sidebar-brand button { margin:0; }
.gn-sidebar-mark { display:grid; place-items:center; flex:none; inline-size:38px; block-size:38px; border-radius:10px; background:rgba(255,255,255,.94); overflow:hidden; padding:3px; }
.gn-sidebar-mark img { inline-size:100%; block-size:100%; object-fit:contain; display:block; }
.gn-sidebar-brand-copy strong { display:block; font:700 17px "Manrope","Inter",sans-serif; color:#fff; white-space:nowrap; }
.gn-sidebar-brand-copy strong span { color: var(--gn-accent); }
.gn-sidebar-brand-copy small { display:block; margin-top:2px; color:var(--gn-muted); font-size:11px; white-space:nowrap; }
.gn-sidebar-search { min-inline-size:0; display:flex; align-items:center; gap:8px; margin:14px 0 10px; padding-inline-start:10px; border:1px solid rgba(255,255,255,.16); border-radius:12px; background:rgba(255,255,255,.06); color:#fff; }
.gn-sidebar-search input { inline-size:100%; min-inline-size:0; padding:0 6px; background:transparent; border:0; border-radius:10px; font-size:13px; color:#fff; }
.gn-sidebar-search input::placeholder { color:rgba(231,240,250,.62); }
.gn-sidebar-search button { margin-inline-start:-6px; }
.gn-sidebar-body { position:relative; flex:1 1 auto; min-block-size:0; overflow-y:auto; overflow-x:hidden; padding-top:4px; scrollbar-width:thin; scrollbar-color: rgba(255,255,255,.2) transparent; }
.gn-sidebar-selection { position:absolute; inset:0 0 auto; height:46px; opacity:0; border-radius:14px; pointer-events:none; background:linear-gradient(90deg, rgba(74,144,226,.28), rgba(74,144,226,.12)); box-shadow: inset 3px 0 0 #4a90e2, inset 0 1px 0 rgba(255,255,255,.08); }
.gn-sidebar-group p { margin:8px 10px 6px; color:rgba(231,240,250,.72); font-size:10px; font-weight:700; letter-spacing:.1em; text-transform:uppercase; }
.gn-sidebar-group ul { list-style:none; margin:0; padding:0; display:grid; gap:4px; }
.gn-sidebar-row a { display:flex; align-items:center; position:relative; gap:10px; padding:0 12px; border-radius:14px; min-inline-size:0; color:#eef5fc; }
.gn-sidebar-icon { display:grid; place-items:center; flex:0 0 20px; color:#dceaf8; }
.gn-sidebar-row a[data-selected="true"] .gn-sidebar-icon { color:#fff; }
.gn-sidebar-label { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:13.5px; font-weight:500; }
.gn-sidebar a[data-selected="true"] .gn-sidebar-label { font-weight:700; }
.gn-sidebar-empty { margin:0; padding:10px 6px; color:var(--gn-muted); font-size:12px; }
.gn-sidebar-account { min-block-size:56px; margin-top:12px; padding:10px 8px 2px; border-top:1px solid var(--gn-line); display:flex; align-items:center; gap:10px; border-radius:0; }
.gn-sidebar-avatar { display:grid; place-items:center; flex:none; inline-size:36px; block-size:36px; border-radius:50%; background:#f4a340; color:#142d4e; font:800 13px "Manrope","Inter",sans-serif; }
.gn-sidebar-account-copy { min-inline-size:0; flex:1; }
.gn-sidebar-account-copy strong { display:block; font-size:13px; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.gn-sidebar-account-copy small { display:block; margin-top:2px; font-size:11px; color:var(--gn-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.gn-sidebar-logout { margin-inline-start:auto; color:#f1c27a; }
.gn-sidebar[data-expanded="false"] .gn-sidebar-row a,
.gn-sidebar[data-expanded="false"] .gn-sidebar-account { justify-content:center; padding-inline:0; }
.gn-sidebar[data-expanded="false"] .gn-sidebar-label,
.gn-sidebar[data-expanded="false"] .gn-sidebar-account-copy,
.gn-sidebar[data-expanded="false"] .gn-sidebar-logout,
.gn-sidebar[data-expanded="false"] .gn-sidebar-group p,
.gn-sidebar[data-expanded="false"] .gn-sidebar-brand-copy { display:none; }
.gn-sidebar[data-expanded="false"] .gn-sidebar-search { display:none; }
.gn-sidebar[data-expanded="false"] .gn-sidebar-account { gap:0; }
@media (prefers-reduced-motion: reduce) { .gn-sidebar * { transition:none !important; animation:none !important; } }
`;

gsap.registerPlugin(Flip, useGSAP);

export default function LiquidGlassSidebar({
  groups = [],
  activeId,
  brand = "stokUMKM",
  brandAccent = "UMKM",
  brandDetail = "Inventory workspace",
  brandLogo = "/logo.png",
  account,
  expanded: controlled,
  defaultExpanded = true,
  onExpandedChange,
  onNavigate,
  onSignOut,
  motion = true,
}) {
  const [localExpanded, setLocalExpanded] = useState(defaultExpanded);
  const [search, setSearch] = useState("");
  const expanded = controlled ?? localExpanded;
  const query = expanded ? search.trim().toLowerCase() : "";
  const root = useRef(null);
  const body = useRef(null);
  const marker = useRef(null);
  const input = useRef(null);
  const flip = useRef(null);
  const bodyId = useId();
  const reduced = !motion || (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const filtered = groups.map((g) => ({
    label: g.label,
    items: g.items.filter((it) => !query || it.label.toLowerCase().includes(query)),
  })).filter((g) => g.items.length > 0);
  const hasResults = filtered.some((g) => g.items.length > 0);

  const toggle = () => {
    if (root.current && !reduced) flip.current = Flip.getState(root.current);
    if (controlled === undefined) setLocalExpanded(!expanded);
    onExpandedChange?.(!expanded);
  };

  useEffect(() => { if (!expanded) setSearch(""); }, [expanded]);

  useGSAP(() => {
    const snapshot = flip.current;
    flip.current = null;
    if (snapshot && root.current && !reduced) {
      Flip.from(snapshot, { targets: root.current, duration: 0.45, ease: "power2.inOut", scale: false });
    }
  }, { scope: root, dependencies: [expanded, reduced] });

  useGSAP((ctx) => {
    const list = body.current, light = marker.current;
    if (!list || !light) return;
    const update = () => {
      const selected = list.querySelector('[data-selected="true"]');
      if (!selected) { light.style.opacity = "0"; return; }
      let top = 0;
      for (let node = selected; node && node !== list; node = node.offsetParent) top += node.offsetTop;
      ctx.ignore(() => {
        gsap.to(light, { y: top, height: selected.offsetHeight, opacity: 1, duration: reduced ? 0 : 0.35, ease: "power2.out" });
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(list);
    return () => ro.disconnect();
  }, { scope: root, dependencies: [activeId, query, expanded, groups, reduced], revertOnUpdate: true });

  const brandBase = brand.endsWith(brandAccent) ? brand.slice(0, -brandAccent.length) : brand;

  return (
    <div className="gn-scope" style={{ "--gn-blur": "8px", "--gn-saturation": "1.15" }}>
      <style>{styles}</style>
      <nav className="gn-sidebar" ref={root} data-expanded={expanded} aria-label={brand + " navigation"}>
        <div className="gn-sidebar-surface gn-material" aria-hidden="true" />
        <div className="gn-sidebar-brand">
          <span className="gn-sidebar-mark" aria-hidden="true"><img src={brandLogo} alt="" /></span>
          <div className="gn-sidebar-brand-copy"><strong>{brandBase}<span>{brandAccent}</span></strong><small>{brandDetail}</small></div>
          <button type="button" aria-expanded={expanded} aria-controls={bodyId} aria-label={expanded ? "Collapse navigation" : "Expand navigation"} onClick={toggle}>
            {expanded ? <ArrowLeftToLine aria-hidden="true" /> : <ArrowRightFromLine aria-hidden="true" />}
          </button>
        </div>

        <div className="gn-sidebar-search" hidden={!expanded}>
          <Search aria-hidden="true" />
          <input ref={input} type="search" aria-label="Find a page" placeholder="Find a page" value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape" && search) { e.preventDefault(); setSearch(""); input.current?.focus(); } }} />
          {search && <button type="button" aria-label="Clear search" onClick={() => { setSearch(""); input.current?.focus(); }}><X aria-hidden="true" /></button>}
        </div>

        <div className="gn-sidebar-body" ref={body} id={bodyId}>
          <div className="gn-sidebar-selection" ref={marker} aria-hidden="true" />
          {filtered.map((group) => (
            <div className="gn-sidebar-group" key={group.label}>
              <p>{group.label}</p>
              <ul aria-label={group.label}>
                {group.items.map((item) => (
                  <li key={item.id} className="gn-sidebar-row">
                    <a href={item.href} data-selected={item.id === activeId} aria-current={item.id === activeId ? "page" : undefined}
                      onClick={(e) => { if (onNavigate && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) onNavigate(item, e); }}>
                      <span className="gn-sidebar-icon" aria-hidden="true">{item.icon}</span>
                      <span className="gn-sidebar-label">{item.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {!hasResults && <p className="gn-sidebar-empty" role="status">No matching pages.</p>}
        </div>

        {account && (
          <div className="gn-sidebar-account">
            <span className="gn-sidebar-avatar" aria-hidden="true">{account.initials}</span>
            <div className="gn-sidebar-account-copy"><strong>{account.name}</strong><small>{account.detail}</small></div>
            {onSignOut && (
              <button type="button" className="gn-sidebar-logout" aria-label="Sign out" title="Sign out" onClick={onSignOut}>
                <LogOut aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </nav>
    </div>
  );
}


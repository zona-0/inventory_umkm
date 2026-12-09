"use client";
import { Fragment, useEffect, useState, useCallback, useMemo, useRef } from "react";
import AppShell from "./AppShell";
import Icon from "./Icons.jsx";
import { Stat, SearchBox, Modal, Pager, RowActions } from "./ui.jsx";
import { api, getSession } from "../lib/api";

const SIZE = 6;

export default function CrudPage({ title, crumb, singular, label, endpoint, columns, fields, stats, filters = [], sorts = [], onExport, searchPlaceholder, ownerWrite = true, extraLoad, detail, aside }) {
  const [rows, setRows] = useState([]);
  const [extra, setExtra] = useState({});
  const [q, setQ] = useState("");
  const [fv, setFv] = useState({});
  const [sortBy, setSortBy] = useState(sorts[0]?.value || "");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");
  const [canWrite, setCanWrite] = useState(false);
  const extraLoadRef = useRef(extraLoad);
  extraLoadRef.current = extraLoad;
  useEffect(() => setCanWrite(!ownerWrite || getSession()?.role === "owner"), [ownerWrite]);

  const load = useCallback(async () => {
    try { setRows(await api(endpoint)); if (extraLoadRef.current) setExtra(await extraLoadRef.current()); } catch (e) { if (e.message !== "Not signed in or invalid token") setError(e.message); }
  }, [endpoint]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (new URLSearchParams(window.location.search).get("new") === "1") setModal({ mode: "create", data: {} }); }, []);

  async function save(e) {
    e.preventDefault(); setError("");
    try {
      const { mode, data } = modal;
      if (mode === "create") await api(endpoint, { method: "POST", body: data });
      else await api(`${endpoint}/${data.id}`, { method: "PUT", body: data });
      setModal(null); load();
    } catch (err) { setError(err.message); }
  }
  async function remove(row) {
    if (!confirm(`Delete ${row.name || row.id}?`)) return;
    try { await api(`${endpoint}/${row.id}`, { method: "DELETE" }); load(); } catch (err) { setError(err.message); }
  }
  const shown = useMemo(() => {
    const filtered = rows.filter((r) => JSON.stringify(Object.values(r)).toLowerCase().includes(q.toLowerCase()) && filters.every((f) => !fv[f.key] || f.match(r, fv[f.key], extra)));
    const activeSort = sorts.find((s) => s.value === sortBy);
    return activeSort ? [...filtered].sort(activeSort.compare) : filtered;
  }, [rows, q, fv, filters, extra, sorts, sortBy]);
  const pages = Math.max(1, Math.ceil(shown.length / SIZE));
  const cur = Math.min(page, pages);
  const view = shown.slice((cur - 1) * SIZE, cur * SIZE);
  const optionsOf = (f) => (typeof f.options === "function" ? f.options(extra) : f.options);
  const set = (k, v) => setModal({ ...modal, data: { ...modal.data, [k]: v } });

  return (
    <AppShell title={title} crumb={crumb}>
      {error && <div className="alert alert-error">{error}</div>}
      {canWrite && (
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setModal({ mode: "create", data: {} })}><Icon name="plus" size={16} />Add {singular}</button>
        </div>
      )}
      {stats && <div className="stats">{stats(rows, extra).map((s) => <Stat key={s.label} {...s} />)}</div>}
      <div className={aside ? "row2" : undefined}>
        <section className="panel">
          <div className="toolbar panel-toolbar">
            <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder={searchPlaceholder || `Search ${label}...`} />
            <div className="grp">
              {filters.map((f) => (
                <select key={f.key} className="select" aria-label={f.label} value={fv[f.key] || ""} onChange={(e) => { setFv({ ...fv, [f.key]: e.target.value }); setPage(1); }}>
                  <option value="">{f.label}</option>
                  {f.options(rows, extra).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ))}
              {sorts.length > 0 && (
                <select className="select" aria-label="Sort products" value={sortBy} onChange={(e) => { setSortBy(e.target.value); setPage(1); }}>
                  {sorts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              )}
              {onExport && (
                <button type="button" className="btn btn-secondary" onClick={() => onExport(shown, extra)}><Icon name="download" size={15} />Export CSV</button>
              )}
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr>{columns.map((c) => <th key={c.key} className={c.num ? "num" : ""}>{c.label}</th>)}<th style={{ textAlign: "center" }}>Actions</th></tr></thead>
              <tbody>
                {view.map((r) => (
                  <tr key={r.id}>
                    {columns.map((c) => <td key={c.key} className={c.num ? "num" : ""}>{c.render ? c.render(r, extra, rows) : r[c.key]}</td>)}
                    <td><RowActions onView={() => setModal({ mode: "view", data: r })} onEdit={canWrite ? () => setModal({ mode: "edit", data: { ...r } }) : null} onDelete={canWrite ? () => remove(r) : null} /></td>
                  </tr>
                ))}
                {view.length === 0 && <tr><td colSpan={columns.length + 1}><div className="empty">No {label} found.{canWrite && ` Use Add ${singular} to create one.`}</div></td></tr>}
              </tbody>
            </table>
          </div>
          <Pager page={cur} pages={pages} setPage={setPage} total={shown.length} size={SIZE} label={label} />
        </section>
        {aside && <aside>{aside(rows, extra)}</aside>}
      </div>

      {modal?.mode === "view" && (
        <Modal onClose={() => setModal(null)}>
          <h3>{singular} Details</h3>
          <dl className="detail">{detail(modal.data, extra).map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl>
          <div className="modal-actions"><button className="btn btn-secondary" onClick={() => setModal(null)}>Close</button></div>
        </Modal>
      )}
      {modal && modal.mode !== "view" && (
        <Modal onClose={() => setModal(null)} onSubmit={save}>
          <h3>{modal.mode === "create" ? "Add" : "Edit"} {singular}</h3>
          {fields.filter((f) => !(f.createOnly && modal.mode === "edit")).map((f) => (
            <div key={f.name}>
              <label className="label" htmlFor={f.name}>{f.label}</label>
              {f.options ? (
                <select id={f.name} className="input" value={modal.data[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)}>
                  <option value="">Select...</option>
                  {optionsOf(f).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <input id={f.name} className="input" type={f.type || "text"} value={modal.data[f.name] ?? ""} required={f.required !== false && !(f.optionalOnEdit && modal.mode === "edit")} onChange={(e) => set(f.name, e.target.value)} />
              )}
            </div>
          ))}
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn btn-primary">Save</button>
          </div>
        </Modal>
      )}
    </AppShell>
  );
}



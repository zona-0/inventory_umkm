"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import AppShell from "../../components/AppShell.jsx";
import Icon from "../../components/Icons.jsx";
import { Modal, Pager, RowActions, SearchBox } from "../../components/ui.jsx";
import { api, getSession } from "../../lib/api";

const SIZE = 6;

export default function SuppliersPage() {
  const [rows, setRows] = useState([]);
  const [products, setProducts] = useState([]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [canWrite, setCanWrite] = useState(false);

  useEffect(() => {
    setCanWrite(getSession()?.role === "owner");
  }, []);

  const load = useCallback(async () => {
    try {
      const [supRes, prodRes] = await Promise.all([
        api("/api/suppliers"),
        api("/api/products"),
      ]);
      setRows(Array.isArray(supRes) ? supRes : []);
      setProducts(Array.isArray(prodRes) ? prodRes : []);
    } catch (e) {
      if (e.message !== "Not signed in or invalid token") setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const countBySupplier = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      if (p.supplierId) map.set(p.supplierId, (map.get(p.supplierId) || 0) + 1);
    });
    return map;
  }, [products]);

  const stats = useMemo(() => {
    const suppliedProducts = products.filter((p) => Boolean(p.supplierId || p.supplierName || p.supplier)).length;
    const withoutProducts = rows.filter((s) => (countBySupplier.get(s.id) || 0) === 0).length;
    return { total: rows.length, suppliedProducts, withoutProducts };
  }, [rows, products, countBySupplier]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((s) =>
      [s.id, s.name, s.phone, s.address].filter(Boolean).some((v) => String(v).toLowerCase().includes(term))
    );
  }, [rows, q]);

  const pages = Math.max(1, Math.ceil(shown.length / SIZE));
  const cur = Math.min(page, pages);
  const view = shown.slice((cur - 1) * SIZE, cur * SIZE);

  function openCreate() {
    setFormError("");
    setModal({ mode: "create", data: { name: "", phone: "", address: "" } });
  }

  function openEdit(s) {
    setFormError("");
    setModal({ mode: "edit", data: { id: s.id, name: s.name || "", phone: s.phone || "", address: s.address || "" } });
  }

  async function save(e) {
    e.preventDefault();
    setFormError("");
    const { mode, data } = modal;
    const payload = {
      name: String(data.name || "").trim(),
      phone: String(data.phone || "").trim(),
      address: String(data.address || "").trim(),
    };
    if (!payload.name || !payload.phone) {
      setFormError("Supplier name and Phone / WhatsApp are required.");
      return;
    }
    try {
      if (mode === "create") await api("/api/suppliers", { method: "POST", body: payload });
      else await api(`/api/suppliers/${data.id}`, { method: "PUT", body: payload });
      setModal(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function remove(s) {
    if (!confirm(`Delete ${s.name || s.id}?`)) return;
    setError("");
    try {
      await api(`/api/suppliers/${s.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const suppliedText = (id) => {
    const n = countBySupplier.get(id) || 0;
    return `${n} ${n === 1 ? "Product" : "Products"}`;
  };

  return (
    <AppShell title="Supplier">
      <div className="trx-page sup-page">
        {error && <div className="alert alert-error">{error}</div>}

        <div className="trx-stats">
          <div className="trx-stat">
            <div>
              <div className="trx-stat-label">Total Suppliers</div>
              <div className="trx-stat-num"><strong>{stats.total}</strong></div>
              <div className="trx-stat-note">Registered vendor partners</div>
            </div>
            <div className="trx-stat-ic sup-stat-ic"><Icon name="truck" size={18} /></div>
          </div>
          <div className="trx-stat">
            <div>
              <div className="trx-stat-label">Supplied Products</div>
              <div className="trx-stat-num"><strong>{stats.suppliedProducts}</strong></div>
              <div className="trx-stat-note">Products linked to a supplier</div>
            </div>
            <div className="trx-stat-ic sup-stat-ic"><Icon name="box" size={18} /></div>
          </div>
          <div className="trx-stat">
            <div>
              <div className="trx-stat-label">Without Products</div>
              <div className="trx-stat-num"><strong>{stats.withoutProducts}</strong></div>
              <div className="trx-stat-note">Suppliers with no product yet</div>
            </div>
            <div className="trx-stat-ic sup-stat-ic"><Icon name="archive" size={18} /></div>
          </div>
        </div>

        <section className="panel">
          <div className="toolbar panel-toolbar">
            <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search suppliers..." />
            {canWrite && (
              <div className="grp">
                <button type="button" className="btn btn-primary trx-new-btn" onClick={openCreate}>
                  <Icon name="plus" size={15} />Add Supplier
                </button>
              </div>
            )}
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Supplier Name</th>
                  <th>Phone Number</th>
                  <th>Address</th>
                  <th>Products Supplied</th>
                  <th style={{ textAlign: "center" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {view.map((s) => (
                  <tr key={s.id}>
                    <td><b style={{ fontWeight: 600 }}>{s.name}</b></td>
                    <td><span className="mono">{s.phone || "—"}</span></td>
                    <td>{s.address || "—"}</td>
                    <td>{suppliedText(s.id)}</td>
                    <td>
                      <RowActions
                        onView={() => setModal({ mode: "view", data: s })}
                        onEdit={canWrite ? () => openEdit(s) : null}
                        onDelete={canWrite ? () => remove(s) : null}
                      />
                    </td>
                  </tr>
                ))}
                {view.length === 0 && (
                  <tr>
                    <td colSpan={5}><div className="empty">No suppliers found.</div></td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pager page={cur} pages={pages} setPage={setPage} total={shown.length} size={SIZE} label="suppliers" />
        </section>

        {modal?.mode === "view" && (
          <Modal onClose={() => setModal(null)}>
            <h3>Supplier Details</h3>
            <dl className="detail">
              <dt>Supplier ID</dt><dd className="mono">{modal.data.id}</dd>
              <dt>Supplier Name</dt><dd>{modal.data.name}</dd>
              <dt>Phone Number</dt><dd className="mono">{modal.data.phone || "—"}</dd>
              <dt>Address</dt><dd>{modal.data.address || "—"}</dd>
              <dt>Products Supplied</dt><dd>{suppliedText(modal.data.id)}</dd>
            </dl>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Close</button>
            </div>
          </Modal>
        )}

        {modal && modal.mode !== "view" && (
          <Modal onClose={() => setModal(null)} onSubmit={save}>
            <h3>{modal.mode === "create" ? "Add Supplier" : "Edit Supplier"}</h3>
            {formError && <div className="alert alert-error" style={{ marginTop: 12, marginBottom: 4 }}>{formError}</div>}

            <label className="label" htmlFor="sup-name">Supplier name</label>
            <input
              id="sup-name"
              className="input"
              type="text"
              required
              value={modal.data.name}
              onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, name: e.target.value } }))}
            />

            <label className="label" htmlFor="sup-phone">Phone / WhatsApp</label>
            <input
              id="sup-phone"
              className="input mono"
              type="text"
              required
              value={modal.data.phone}
              onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, phone: e.target.value } }))}
            />

            <label className="label" htmlFor="sup-address">Address</label>
            <input
              id="sup-address"
              className="input"
              type="text"
              value={modal.data.address}
              onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, address: e.target.value } }))}
            />

            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save</button>
            </div>
          </Modal>
        )}
      </div>
    </AppShell>
  );
}



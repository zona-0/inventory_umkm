"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AppShell from "../../components/AppShell.jsx";
import Icon from "../../components/Icons.jsx";
import { Modal, Pager, RowActions, SearchBox } from "../../components/ui.jsx";
import { api, fmtWhen, rupiah } from "../../lib/api";

const SIZE = 6;

export default function TransactionsPage() {
  const [rows, setRows] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const handledQueryRef = useRef(false);

  const load = useCallback(async () => {
    try {
      const [trxRes, prodRes, supRes] = await Promise.all([
        api("/api/transactions"),
        api("/api/products"),
        api("/api/suppliers").catch(() => []),
      ]);
      setRows(Array.isArray(trxRes) ? trxRes : []);
      setProducts(Array.isArray(prodRes) ? prodRes : []);
      setSuppliers(Array.isArray(supRes) ? supRes : []);
    } catch (e) {
      if (e.message !== "Not signed in or invalid token") setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!products.length || handledQueryRef.current) return;
    handledQueryRef.current = true;
    const sp = new URLSearchParams(window.location.search);
    const prodId = sp.get("product");
    const typeParam = sp.get("type");
    if (!prodId && typeParam !== "IN" && typeParam !== "OUT") return;
    const picked = products.find((p) => p.id === prodId) || products[0];
    const nextType = typeParam === "OUT" ? "OUT" : "IN";
    setFormError("");
    setModal({
      mode: "create",
      data: {
        type: nextType,
        productId: picked?.id || "",
        supplierId: nextType === "IN" ? picked?.supplierId || "" : "",
        quantity: "",
        note: "",
      },
    });
  }, [products]);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const supplierMap = useMemo(() => new Map(suppliers.map((s) => [s.id, s])), [suppliers]);

  const supplierLabel = useCallback(
    (t) => {
      if (t.type !== "IN") return "—";
      const prod = productMap.get(t.productId);
      if (prod?.supplierName) return prod.supplierName;
      if (prod?.supplierId && supplierMap.has(prod.supplierId)) return supplierMap.get(prod.supplierId).name;
      if (t.supplierName && t.supplierName !== "—") return t.supplierName;
      if (t.supplierId && supplierMap.has(t.supplierId)) return supplierMap.get(t.supplierId).name;
      return "—";
    },
    [productMap, supplierMap]
  );

  const stats = useMemo(() => {
    const inRows = rows.filter((t) => t.type === "IN");
    const outRows = rows.filter((t) => t.type === "OUT");
    const inValue = inRows.reduce((s, t) => s + Number(t.quantity || 0) * Number(productMap.get(t.productId)?.price || 0), 0);
    const outValue = outRows.reduce((s, t) => s + Number(t.quantity || 0) * Number(productMap.get(t.productId)?.price || 0), 0);
    return { total: rows.length, inCount: inRows.length, outCount: outRows.length, inValue, outValue };
  }, [rows, productMap]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((t) => {
      if (typeFilter && t.type !== typeFilter) return false;
      if (!term) return true;
      return [t.id, t.productName, t.userName, supplierLabel(t), t.note]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [rows, typeFilter, q, supplierLabel]);

  const pages = Math.max(1, Math.ceil(shown.length / SIZE));
  const cur = Math.min(page, pages);
  const view = shown.slice((cur - 1) * SIZE, cur * SIZE);

  function openCreate() {
    const first = products[0];
    setFormError("");
    setModal({
      mode: "create",
      data: {
        type: "IN",
        productId: first?.id || "",
        supplierId: first?.supplierId || "",
        quantity: "",
        note: "",
      },
    });
  }

  function openEdit(t) {
    setFormError("");
    setModal({
      mode: "edit",
      original: t,
      data: {
        id: t.id,
        type: t.type,
        productId: t.productId,
        supplierId: t.supplierId || productMap.get(t.productId)?.supplierId || "",
        quantity: String(t.quantity),
        note: t.note || "",
      },
    });
  }

  function availableStockFor(data, original) {
    const prod = productMap.get(data.productId);
    if (!prod) return 0;
    if (!original || original.productId !== data.productId) return prod.stock;
    return prod.stock + (original.type === "IN" ? -original.quantity : original.quantity);
  }

  function setField(k, v) {
    setFormError("");
    setModal((m) => {
      const next = { ...m.data, [k]: v };
      if (k === "productId") {
        const prod = productMap.get(v);
        if (next.type === "IN") next.supplierId = prod?.supplierId || "";
      }
      if (k === "type") {
        if (v === "OUT") next.supplierId = "";
        else next.supplierId = productMap.get(next.productId)?.supplierId || next.supplierId || "";
      }
      return { ...m, data: next };
    });
  }

  async function save(e) {
    e.preventDefault();
    setFormError("");
    const { mode, data, original } = modal;
    const qty = Number(data.quantity);
    if (!data.productId) {
      setFormError("Please select a product.");
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setFormError("Quantity must be greater than 0.");
      return;
    }
    const avail = availableStockFor(data, original);
    if (data.type === "OUT" && qty > avail) {
      setFormError(`Insufficient stock (available: ${avail})`);
      return;
    }

    const payload = {
      type: data.type,
      productId: data.productId,
      supplierId: data.type === "IN" ? data.supplierId || null : null,
      quantity: qty,
      note: data.note,
    };

    try {
      if (mode === "create") await api("/api/transactions", { method: "POST", body: payload });
      else await api(`/api/transactions/${data.id}`, { method: "PUT", body: payload });
      setModal(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function remove(t) {
    if (!confirm(`Delete ${t.id}?`)) return;
    setError("");
    try {
      await api(`/api/transactions/${t.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AppShell title="Transaction">
      <div className="trx-page">
        {error && <div className="alert alert-error">{error}</div>}

        <div className="trx-stats">
          <div className="trx-stat">
            <div>
              <div className="trx-stat-label">Total Transactions</div>
              <div className="trx-stat-num"><strong>{stats.total}</strong><span>records</span></div>
              <div className="trx-stat-note">Recorded movements</div>
            </div>
            <div className="trx-stat-ic"><Icon name="swap" size={18} /></div>
          </div>
          <div className="trx-stat">
            <div>
              <div className="trx-stat-label">Stock In</div>
              <div className="trx-stat-num">
                <strong>{stats.inCount}</strong>
                <span>batches / <b className="mono pos">+{rupiah(stats.inValue)}</b></span>
              </div>
              <div className="trx-stat-note">Incoming inventory batches</div>
            </div>
            <div className="trx-stat-ic"><Icon name="stockin" size={18} /></div>
          </div>
          <div className="trx-stat">
            <div>
              <div className="trx-stat-label">Stock Out</div>
              <div className="trx-stat-num">
                <strong>{stats.outCount}</strong>
                <span>dispatches / <b className="mono neg">-{rupiah(stats.outValue)}</b></span>
              </div>
              <div className="trx-stat-note">Dispatched / sold stock</div>
            </div>
            <div className="trx-stat-ic"><Icon name="stockout" size={18} /></div>
          </div>
        </div>

        <section className="panel">
          <div className="toolbar panel-toolbar">
            <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search transactions..." />
            <div className="grp">
              <select className="select" aria-label="All Types" value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}>
                <option value="">All Types</option>
                <option value="IN">Stock In</option>
                <option value="OUT">Stock Out</option>
              </select>
              <button type="button" className="btn btn-primary trx-new-btn" onClick={openCreate}>
                <Icon name="plus" size={15} />New Transaction
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Date &amp; Time</th>
                  <th>Product</th>
                  <th>Type</th>
                  <th className="num">Quantity</th>
                  <th className="num">Value</th>
                  <th>Supplier</th>
                  <th>Performed By</th>
                  <th>Note</th>
                  <th style={{ textAlign: "center" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {view.map((t) => {
                  const val = Number(t.quantity || 0) * Number(productMap.get(t.productId)?.price || 0);
                  return (
                    <tr key={t.id}>
                      <td><b className="mono">{t.id}</b></td>
                      <td style={{ whiteSpace: "nowrap" }}>{fmtWhen(t.date)}</td>
                      <td><b style={{ fontWeight: 600 }}>{t.productName}</b></td>
                      <td style={{ whiteSpace: "nowrap" }}><span className={`type-pill ${t.type === "IN" ? "in" : "out"}`}>{t.type === "IN" ? "Stock In" : "Stock Out"}</span></td>
                      <td className={`num ${t.type === "IN" ? "pos" : "neg"}`}>
                        {t.type === "IN" ? "+" : "-"}{t.quantity}
                      </td>
                      <td className={`num mono ${t.type === "IN" ? "pos" : "neg"}`}>
                        {t.type === "IN" ? "+" : "-"}{rupiah(val)}
                      </td>
                      <td>{supplierLabel(t)}</td>
                      <td>{t.userName}</td>
                      <td><div className="trx-note" title={t.note || "—"}>{t.note || "—"}</div></td>
                      <td>
                        <RowActions
                          onView={() => setModal({ mode: "view", data: t })}
                          onEdit={() => openEdit(t)}
                          onDelete={() => remove(t)}
                        />
                      </td>
                    </tr>
                  );
                })}
                {view.length === 0 && (
                  <tr>
                    <td colSpan={10}><div className="empty">No transactions found.</div></td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pager page={cur} pages={pages} setPage={setPage} total={shown.length} size={SIZE} label="transactions" />
        </section>

        {modal?.mode === "view" && (
          <Modal onClose={() => setModal(null)}>
            <h3>Transaction Details</h3>
            <dl className="detail">
              <dt>Transaction ID</dt><dd className="mono">{modal.data.id}</dd>
              <dt>Date &amp; Time</dt><dd>{fmtWhen(modal.data.date)}</dd>
              <dt>Product</dt><dd>{modal.data.productName}</dd>
              <dt>Type</dt><dd>{modal.data.type === "IN" ? "Stock In" : "Stock Out"}</dd>
              <dt>Quantity</dt>
              <dd className={modal.data.type === "IN" ? "pos" : "neg"}>
                {modal.data.type === "IN" ? "+" : "-"}{modal.data.quantity}
              </dd>
              <dt>Value</dt>
              <dd className={`mono ${modal.data.type === "IN" ? "pos" : "neg"}`}>
                {modal.data.type === "IN" ? "+" : "-"}{rupiah(Number(modal.data.quantity || 0) * Number(productMap.get(modal.data.productId)?.price || 0))}
              </dd>
              <dt>Supplier</dt><dd>{supplierLabel(modal.data)}</dd>
              <dt>Performed By</dt><dd>{modal.data.userName}</dd>
              <dt>Note</dt><dd>{modal.data.note || "—"}</dd>
            </dl>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Close</button>
            </div>
          </Modal>
        )}

        {modal && modal.mode !== "view" && (
          <Modal onClose={() => setModal(null)} onSubmit={save}>
            <h3>{modal.mode === "create" ? "New Transaction" : "Edit Transaction"}</h3>
            {formError && <div className="alert alert-error" style={{ marginTop: 12, marginBottom: 4 }}>{formError}</div>}

            <span className="label">Transaction Type</span>
            <div className="seg" role="group" aria-label="Transaction Type">
              <button type="button" className={modal.data.type === "IN" ? "on" : ""} onClick={() => setField("type", "IN")}>
                Stock In
              </button>
              <button type="button" className={modal.data.type === "OUT" ? "on" : ""} onClick={() => setField("type", "OUT")}>
                Stock Out
              </button>
            </div>

            <label className="label" htmlFor="trx-product">Product</label>
            <select id="trx-product" className="input" value={modal.data.productId} required onChange={(e) => setField("productId", e.target.value)}>
              <option value="">Select product...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name} (Stock: {p.stock})</option>
              ))}
            </select>

            {modal.data.type === "IN" && (
              <>
                <label className="label" htmlFor="trx-supplier">Supplier</label>
                <select id="trx-supplier" className="input" value={modal.data.supplierId} onChange={(e) => setField("supplierId", e.target.value)}>
                  <option value="">Select supplier...</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </>
            )}

            <label className="label" htmlFor="trx-qty">Quantity</label>
            <input id="trx-qty" className="input" type="number" min="1" required value={modal.data.quantity} onChange={(e) => setField("quantity", e.target.value)} />
            {productMap.get(modal.data.productId) && (
              <div className="muted" style={{ marginTop: 6, fontSize: 12 }}>
                Unit price: <span className="mono">{rupiah(productMap.get(modal.data.productId).price)}</span> / pcs
                {Number(modal.data.quantity) > 0 && (
                  <> &middot; Total value: <b className={`mono ${modal.data.type === "IN" ? "pos" : "neg"}`}>{modal.data.type === "IN" ? "+" : "-"}{rupiah(Number(modal.data.quantity) * Number(productMap.get(modal.data.productId).price || 0))}</b></>
                )}
              </div>
            )}

            <label className="label" htmlFor="trx-note">Note</label>
            <input id="trx-note" className="input" type="text" placeholder="Weekly restock / Sales" value={modal.data.note} onChange={(e) => setField("note", e.target.value)} />

            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save Transaction</button>
            </div>
          </Modal>
        )}
      </div>
    </AppShell>
  );
}



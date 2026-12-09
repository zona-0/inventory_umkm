"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "../../components/AppShell.jsx";
import Icon from "../../components/Icons.jsx";
import { Modal, Pager, RowActions, SearchBox } from "../../components/ui.jsx";
import { api, getSession } from "../../lib/api";

const SIZE = 6;
const ROLE_LABEL = { owner: "Business Owner", staff: "Staff" };

export default function UsersPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [currentUserId, setCurrentUserId] = useState("");
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    try {
      const list = await api("/api/users");
      setRows(Array.isArray(list) ? list : []);
    } catch (e) {
      if (e.message !== "Not signed in or invalid token") setError(e.message);
    }
  }, []);

  useEffect(() => {
    const s = getSession();
    if (!s) {
      router.replace("/login");
      return;
    }
    api("/api/auth/me")
      .then((me) => {
        if (me?.role !== "owner") {
          router.replace("/dashboard");
          return;
        }
        setCurrentUserId(me.id || "");
        setAuthorized(true);
        load();
      })
      .catch(() => {});
  }, [router, load]);

  const stats = useMemo(() => {
    const owners = rows.filter((u) => u.role === "owner").length;
    const staff = rows.filter((u) => u.role === "staff").length;
    return { total: rows.length, owners, staff };
  }, [rows]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (!term) return true;
      return [u.id, u.name, u.username, ROLE_LABEL[u.role] || u.role]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [rows, roleFilter, q]);

  const pages = Math.max(1, Math.ceil(shown.length / SIZE));
  const cur = Math.min(page, pages);
  const view = shown.slice((cur - 1) * SIZE, cur * SIZE);

  function openCreate() {
    setFormError("");
    setModal({
      mode: "create",
      data: { name: "", username: "", password: "", role: "staff" },
    });
  }

  function openEdit(u) {
    setFormError("");
    setModal({
      mode: "edit",
      data: {
        id: u.id,
        name: u.name || "",
        username: u.username || "",
        password: "",
        role: u.role === "owner" ? "owner" : "staff",
      },
    });
  }

  async function save(e) {
    e.preventDefault();
    setFormError("");
    const { mode, data } = modal;
    const payload = {
      name: String(data.name || "").trim(),
      username: String(data.username || "").trim(),
      role: data.role === "owner" ? "owner" : "staff",
    };
    if (!payload.name || !payload.username) {
      setFormError("Full name and username are required.");
      return;
    }
    if (mode === "create" && !data.password) {
      setFormError("Password is required.");
      return;
    }
    if (data.password) payload.password = data.password;

    try {
      if (mode === "create") {
        await api("/api/users", { method: "POST", body: payload });
      } else {
        const updated = await api(`/api/users/${data.id}`, { method: "PUT", body: payload });
        if (updated?.id && updated.id === currentUserId) {
          try { localStorage.setItem("stokumkm_user", JSON.stringify(updated)); } catch {}
          if (updated.role !== "owner") {
            setModal(null);
            router.replace("/dashboard");
            return;
          }
        }
      }
      setModal(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function remove(u) {
    if (u.id === currentUserId) {
      setError("Cannot delete your own account.");
      return;
    }
    if (!confirm(`Delete ${u.name || u.username}?`)) return;
    setError("");
    try {
      await api(`/api/users/${u.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!authorized) return null;

  return (
    <AppShell title="Users">
      <div className="trx-page usr-page">
        {error && <div className="alert alert-error">{error}</div>}

        <div className="trx-stats">
          <div className="trx-stat">
            <div>
              <div className="trx-stat-label">Total Members</div>
              <div className="trx-stat-num"><strong>{stats.total}</strong></div>
              <div className="trx-stat-note">Accounts in this business</div>
            </div>
            <div className="trx-stat-ic sup-stat-ic"><Icon name="users" size={18} /></div>
          </div>
          <div className="trx-stat">
            <div>
              <div className="trx-stat-label">Business Owners</div>
              <div className="trx-stat-num"><strong>{stats.owners}</strong></div>
              <div className="trx-stat-note">Full access</div>
            </div>
            <div className="trx-stat-ic sup-stat-ic"><Icon name="shield" size={18} /></div>
          </div>
          <div className="trx-stat">
            <div>
              <div className="trx-stat-label">Staff</div>
              <div className="trx-stat-num"><strong>{stats.staff}</strong></div>
              <div className="trx-stat-note">Can record stock movements</div>
            </div>
            <div className="trx-stat-ic sup-stat-ic"><Icon name="user" size={18} /></div>
          </div>
        </div>

        <section className="panel">
          <div className="toolbar panel-toolbar">
            <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search members..." />
            <div className="grp">
              <select className="select" aria-label="All Roles" value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
                <option value="">All Roles</option>
                <option value="owner">Business Owner</option>
                <option value="staff">Staff</option>
              </select>
              <button type="button" className="btn btn-primary trx-new-btn" onClick={openCreate}>
                <Icon name="plus" size={15} />Add Member
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Username</th>
                  <th>Role</th>
                  <th style={{ textAlign: "center" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {view.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="usr-member">
                        <div className="avatar usr-avatar">{(u.name || u.username || "?").trim()[0].toUpperCase()}</div>
                        <b style={{ fontWeight: 600 }}>{u.name}</b>
                      </div>
                    </td>
                    <td><span className="mono">{u.username}</span></td>
                    <td>
                      <span className={`badge ${u.role === "owner" ? "badge-owner" : "badge-staff"}`}>
                        {ROLE_LABEL[u.role] || u.role}
                      </span>
                    </td>
                    <td>
                      <RowActions
                        onView={() => setModal({ mode: "view", data: u })}
                        onEdit={() => openEdit(u)}
                        onDelete={u.id === currentUserId ? null : () => remove(u)}
                      />
                    </td>
                  </tr>
                ))}
                {view.length === 0 && (
                  <tr>
                    <td colSpan={4}><div className="empty">No members found.</div></td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pager page={cur} pages={pages} setPage={setPage} total={shown.length} size={SIZE} label="members" />
        </section>

        {modal?.mode === "view" && (
          <Modal onClose={() => setModal(null)}>
            <h3>Member Details</h3>
            <dl className="detail">
              <dt>User ID</dt><dd className="mono">{modal.data.id}</dd>
              <dt>Full Name</dt><dd>{modal.data.name}</dd>
              <dt>Username</dt><dd className="mono">{modal.data.username}</dd>
              <dt>Role</dt><dd>{ROLE_LABEL[modal.data.role] || modal.data.role}</dd>
            </dl>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Close</button>
            </div>
          </Modal>
        )}

        {modal && modal.mode !== "view" && (
          <Modal onClose={() => setModal(null)} onSubmit={save}>
            <h3>{modal.mode === "create" ? "Add Member" : "Edit Member"}</h3>
            {formError && <div className="alert alert-error" style={{ marginTop: 12, marginBottom: 4 }}>{formError}</div>}

            <label className="label" htmlFor="usr-name">Full name</label>
            <input
              id="usr-name"
              className="input"
              type="text"
              required
              value={modal.data.name}
              onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, name: e.target.value } }))}
            />

            <label className="label" htmlFor="usr-username">Username</label>
            <input
              id="usr-username"
              className="input mono"
              type="text"
              required
              value={modal.data.username}
              onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, username: e.target.value } }))}
            />

            <label className="label" htmlFor="usr-password">Password</label>
            <input
              id="usr-password"
              className="input"
              type="password"
              required={modal.mode === "create"}
              placeholder={modal.mode === "edit" ? "Leave blank to keep current password" : "Enter password"}
              value={modal.data.password}
              onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, password: e.target.value } }))}
            />

            <label className="label" htmlFor="usr-role">Role</label>
            <select
              id="usr-role"
              className="input"
              value={modal.data.role}
              onChange={(e) => setModal((m) => ({ ...m, data: { ...m.data, role: e.target.value } }))}
            >
              <option value="staff">Staff</option>
              <option value="owner">Business Owner</option>
            </select>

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

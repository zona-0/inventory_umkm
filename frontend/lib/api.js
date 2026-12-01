// Semua komunikasi frontend -> backend memakai HTTP (fetch) ke REST API Express.
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export function getSession() {
  if (typeof window === "undefined") return null;
  try { return JSON.parse(localStorage.getItem("stokumkm_user") || "null"); } catch { return null; }
}
export function saveSession(token, user) {
  localStorage.setItem("stokumkm_token", token);
  localStorage.setItem("stokumkm_user", JSON.stringify(user));
}
export function clearSession() {
  localStorage.removeItem("stokumkm_token");
  localStorage.removeItem("stokumkm_user");
}

export async function api(path, { method = "GET", body } = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("stokumkm_token") : null;
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request gagal (${res.status})`);
  return data;
}
export const rupiah = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");
export const stockStatus = (p) => (p.stock === 0 ? "out" : p.stock <= p.minStock ? "low" : "ok");

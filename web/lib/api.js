export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export function getSession() {
  if (typeof window === "undefined") return null;
  try {
    const token = localStorage.getItem("stokumkm_token");
    const user = JSON.parse(localStorage.getItem("stokumkm_user") || "null");
    if (!token || !user) return null;
    return user;
  } catch { return null; }
}
export function saveSession(token, user) {
  localStorage.setItem("stokumkm_token", token);
  localStorage.setItem("stokumkm_user", JSON.stringify(user));
}
export function clearSession() {
  localStorage.removeItem("stokumkm_token");
  localStorage.removeItem("stokumkm_user");
}

export async function api(path, { method = "GET", body, auth = true } = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("stokumkm_token") : null;
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && auth && typeof window !== "undefined") {
      clearSession();
      if (!window.location.pathname.startsWith("/login")) window.location.replace("/login");
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}
export const rupiah = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");
export const fmtWhen = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
};
export const stockStatus = (p) => (p.stock === 0 ? "out" : p.stock <= p.minStock ? "low" : "ok");

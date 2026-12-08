const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const { db, hash } = require("./data");

const app = express();
const PORT = process.env.PORT || 4000;
app.use(cors());
app.use(express.json());

const sessions = new Map();
const nextId = (prefix, list) => `${prefix}-${String(list.length ? Math.max(...list.map((x) => parseInt(x.id.split("-")[1], 10))) + 1 : 1).padStart(3, "0")}`;
const safeUser = ({ passwordHash, ...u }) => u;
const find = (list, id) => list.find((x) => x.id === id);

function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  const userId = sessions.get(token);
  const user = userId && find(db.users, userId);
  if (!user) return res.status(401).json({ error: "Belum login atau token tidak valid" });
  req.user = user;
  next();
}
const ownerOnly = (req, res, next) =>
  req.user.role === "owner" ? next() : res.status(403).json({ error: "Hanya owner yang boleh melakukan aksi ini" });

app.get("/api/health", (req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

app.post("/api/auth/register", (req, res) => {
  const { name, username, password, role } = req.body;
  if (!name || !username || !password) return res.status(400).json({ error: "name, username, password wajib diisi" });
  if (db.users.some((u) => u.username === username)) return res.status(409).json({ error: "Username sudah dipakai" });
  const user = { id: nextId("USR", db.users), name, username, role: role === "owner" ? "owner" : "staff", passwordHash: hash(password) };
  db.users.push(user);
  res.status(201).json(safeUser(user));
});
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  const user = db.users.find((u) => u.username === username && u.passwordHash === hash(password || ""));
  if (!user) return res.status(401).json({ error: "Username atau password salah" });
  const token = crypto.randomBytes(24).toString("hex");
  sessions.set(token, user.id);
  res.json({ token, user: safeUser(user) });
});
app.get("/api/auth/me", auth, (req, res) => res.json(safeUser(req.user)));

app.use("/api/products", (req, res, next) => {
  ["price", "stock", "minStock"].forEach((f) => req.body && req.body[f] !== undefined && (req.body[f] = Number(req.body[f])));
  next();
});
function crud(path, key, prefix, fields, validate) {
  app.get(`/api/${path}`, auth, (req, res) => res.json(db[key]));
  app.get(`/api/${path}/:id`, auth, (req, res) => {
    const item = find(db[key], req.params.id);
    item ? res.json(item) : res.status(404).json({ error: "Data tidak ditemukan" });
  });
  app.post(`/api/${path}`, auth, ownerOnly, (req, res) => {
    const err = validate(req.body);
    if (err) return res.status(400).json({ error: err });
    const item = { id: nextId(prefix, db[key]) };
    fields.forEach((f) => (item[f] = req.body[f]));
    db[key].push(item);
    res.status(201).json(item);
  });
  app.put(`/api/${path}/:id`, auth, ownerOnly, (req, res) => {
    const item = find(db[key], req.params.id);
    if (!item) return res.status(404).json({ error: "Data tidak ditemukan" });
    const err = validate({ ...item, ...req.body });
    if (err) return res.status(400).json({ error: err });
    fields.forEach((f) => req.body[f] !== undefined && (item[f] = req.body[f]));
    res.json(item);
  });
  app.delete(`/api/${path}/:id`, auth, ownerOnly, (req, res) => {
    const idx = db[key].findIndex((x) => x.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: "Data tidak ditemukan" });
    const [removed] = db[key].splice(idx, 1);
    res.json(removed);
  });
}
crud("products", "products", "PRD", ["name", "category", "price", "stock", "minStock"], (b) => {
  if (!b.name) return "name wajib diisi";
  if (!(Number(b.price) >= 0)) return "price harus angka >= 0";
  if (!(Number(b.stock) >= 0) || !(Number(b.minStock) >= 0)) return "stock dan minStock harus angka >= 0";
  return null;
});

app.get("/api/dashboard", auth, (req, res) => {
  const totalNilaiStok = db.products.reduce((s, p) => s + p.price * p.stock, 0);
  const lowStock = db.products.filter((p) => p.stock <= p.minStock).map((p) => ({ ...p }));
  const outOfStock = db.products.filter((p) => p.stock === 0).length;
  const lowCount = db.products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
  const series = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date(); day.setDate(day.getDate() - i);
    const key = day.toISOString().slice(0, 10);
    const same = db.transactions.filter((t) => new Date(t.date).toDateString() === day.toDateString());
    series.push({ date: key, in: same.filter((t) => t.type === "IN").reduce((s, t) => s + t.quantity, 0), out: same.filter((t) => t.type === "OUT").reduce((s, t) => s + t.quantity, 0) });
  }
  res.json({
    totalNilaiStok,
    totalJenisProduk: db.products.length,
    jumlahStokMenipis: lowCount,
    lowStock,
    totalStock: db.products.reduce((s, p) => s + p.stock, 0),
    outOfStock,
    lowCount,
    inStockCount: db.products.length - outOfStock - lowCount,
    series,
  });
});

app.listen(PORT, "0.0.0.0", () => console.log(`stokUMKM backend berjalan di http://0.0.0.0:${PORT}`));

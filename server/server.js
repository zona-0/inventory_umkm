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
const enrichTransaction = (t) => {
  const product = find(db.products, t.productId);
  const user = find(db.users, t.userId);
  const sid = t.type === "IN" ? (t.supplierId || product?.supplierId || null) : null;
  const supplier = sid ? find(db.suppliers || [], sid) : null;
  return {
    ...t,
    productName: product?.name || t.productId,
    userName: user?.name || t.userId || "-",
    supplierId: sid,
    supplierName: t.type === "IN" ? (supplier?.name || product?.supplierName || sid || "—") : "—",
  };
};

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
crud("products", "products", "PRD", ["name", "category", "supplierId", "price", "stock", "minStock"], (b) => {
  if (!b.name) return "name wajib diisi";
  if (!(Number(b.price) >= 0)) return "price harus angka >= 0";
  if (!(Number(b.stock) >= 0) || !(Number(b.minStock) >= 0)) return "stock dan minStock harus angka >= 0";
  return null;
});

crud("suppliers", "suppliers", "SUP", ["name", "phone", "address"], (b) => {
  if (!b.name) return "name wajib diisi";
  if (!b.phone) return "phone wajib diisi";
  return null;
});

app.get("/api/transactions", auth, (req, res) => {
  const data = [...db.transactions]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .map(enrichTransaction);
  res.json(data);
});

app.post("/api/transactions", auth, (req, res) => {
  const { productId, type, quantity, supplierId, note } = req.body || {};
  const qty = Number(quantity);
  const product = find(db.products, productId);
  if (!product) return res.status(404).json({ error: "Produk tidak ditemukan" });
  if (type !== "IN" && type !== "OUT") return res.status(400).json({ error: "Tipe transaksi harus IN atau OUT" });
  if (!Number.isFinite(qty) || qty <= 0) return res.status(400).json({ error: "Quantity harus lebih dari 0" });
  if (type === "OUT" && qty > product.stock) {
    return res.status(400).json({ error: `Stok tidak cukup (tersedia ${product.stock})` });
  }
  product.stock += type === "IN" ? qty : -qty;
  const trx = {
    id: nextId("TRX", db.transactions),
    productId,
    userId: req.user.id,
    supplierId: type === "IN" ? (supplierId || product.supplierId || null) : null,
    type,
    quantity: qty,
    date: new Date().toISOString(),
    note: String(note || "").trim(),
  };
  db.transactions.push(trx);
  res.status(201).json(enrichTransaction(trx));
});

app.put("/api/transactions/:id", auth, (req, res) => {
  const trx = find(db.transactions, req.params.id);
  if (!trx) return res.status(404).json({ error: "Transaksi tidak ditemukan" });
  const { productId = trx.productId, type = trx.type, quantity = trx.quantity, supplierId = trx.supplierId, note = trx.note } = req.body || {};
  const qty = Number(quantity);
  const oldProduct = find(db.products, trx.productId);
  const newProduct = find(db.products, productId);
  if (!newProduct) return res.status(404).json({ error: "Produk tidak ditemukan" });
  if (type !== "IN" && type !== "OUT") return res.status(400).json({ error: "Tipe transaksi harus IN atau OUT" });
  if (!Number.isFinite(qty) || qty <= 0) return res.status(400).json({ error: "Quantity harus lebih dari 0" });

  // Revert previous stock effect before validating the updated transaction
  const revertDelta = trx.type === "IN" ? -trx.quantity : trx.quantity;
  const projectedOldStock = (oldProduct?.stock || 0) + revertDelta;
  if (projectedOldStock < 0) {
    return res.status(400).json({ error: `Stok tidak cukup (tersedia ${oldProduct?.stock || 0})` });
  }
  const availableNewStock = oldProduct?.id === newProduct.id ? projectedOldStock : newProduct.stock;
  if (type === "OUT" && qty > availableNewStock) {
    return res.status(400).json({ error: `Stok tidak cukup (tersedia ${availableNewStock})` });
  }

  if (oldProduct) oldProduct.stock += revertDelta;
  newProduct.stock += type === "IN" ? qty : -qty;
  trx.productId = productId;
  trx.type = type;
  trx.quantity = qty;
  trx.supplierId = type === "IN" ? (supplierId || newProduct.supplierId || null) : null;
  trx.note = String(note || "").trim();
  res.json(enrichTransaction(trx));
});

app.delete("/api/transactions/:id", auth, (req, res) => {
  const idx = db.transactions.findIndex((x) => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Transaksi tidak ditemukan" });
  const trx = db.transactions[idx];
  const product = find(db.products, trx.productId);
  if (product) {
    const nextStock = product.stock + (trx.type === "IN" ? -trx.quantity : trx.quantity);
    if (nextStock < 0) return res.status(400).json({ error: `Stok tidak cukup (tersedia ${product.stock})` });
    product.stock = nextStock;
  }
  db.transactions.splice(idx, 1);
  res.json(trx);
});

app.get("/api/dashboard", auth, (req, res) => {
  const totalNilaiStok = db.products.reduce((s, p) => s + p.price * p.stock, 0);
  const lowStock = db.products
    .filter((p) => p.stock <= p.minStock)
    .map((p) => {
      const sup = p.supplierId ? find(db.suppliers || [], p.supplierId) : null;
      return {
        ...p,
        supplierName: sup?.name || p.supplierName || "-",
        supplierPhone: sup?.phone || p.supplierPhone || "-",
      };
    });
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

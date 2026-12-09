import express from "express";
import cors from "cors";
import crypto from "crypto";
import { db, hash, saveDb } from "./data";

const app = express();
const PORT = process.env.PORT || 4000;
app.use(cors());
app.use(express.json());

const sessions = new Map<string, string>();
const nextId = (prefix: string, list: any[]) => `${prefix}-${String(list.length ? Math.max(...list.map((x: any) => parseInt(String(x.id).split("-")[1], 10))) + 1 : 1).padStart(3, "0")}`;
const safeUser = ({ passwordHash, ...u }: any) => u;
const find = (list: any[], id: string) => list.find((x: any) => x.id === id);
const enrichTransaction = (t: any) => {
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

function auth(req: any, res: any, next: any) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  const userId = sessions.get(token);
  const user = userId && find(db.users, userId);
  if (!user) return res.status(401).json({ error: "Not signed in or invalid token" });
  req.user = user;
  next();
}
const ownerOnly = (req: any, res: any, next: any) =>
  req.user.role === "owner" ? next() : res.status(403).json({ error: "Only owners can perform this action" });

app.get("/api/health", (_req: any, res: any) => res.json({ status: "ok", time: new Date().toISOString() }));

app.post("/api/auth/register", (req: any, res: any) => {
  const { name, username, password, role } = req.body;
  if (!name || !username || !password) return res.status(400).json({ error: "Name, username, and password are required" });
  if (db.users.some((u: any) => u.username === username)) return res.status(409).json({ error: "Username is already taken" });
  const user = { id: nextId("USR", db.users), name, username, role: role === "owner" ? "owner" : "staff", passwordHash: hash(password) };
  db.users.push(user);
  saveDb();
  res.status(201).json(safeUser(user));
});
app.post("/api/auth/login", (req: any, res: any) => {
  const { username, password } = req.body;
  const user = db.users.find((u: any) => u.username === username && u.passwordHash === hash(password || ""));
  if (!user) return res.status(401).json({ error: "Invalid username or password" });
  const token = crypto.randomBytes(24).toString("hex");
  sessions.set(token, user.id);
  res.json({ token, user: safeUser(user) });
});
app.get("/api/auth/me", auth, (req: any, res: any) => res.json(safeUser(req.user)));

app.get("/api/users", auth, ownerOnly, (_req: any, res: any) => {
  res.json(db.users.map(safeUser));
});
app.get("/api/users/:id", auth, ownerOnly, (req: any, res: any) => {
  const item = find(db.users, req.params.id);
  item ? res.json(safeUser(item)) : res.status(404).json({ error: "Data not found" });
});
app.post("/api/users", auth, ownerOnly, (req: any, res: any) => {
  const name = String(req.body?.name || "").trim();
  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");
  const role = req.body?.role === "owner" ? "owner" : req.body?.role === "staff" ? "staff" : "";
  if (!name || !username || !password) return res.status(400).json({ error: "Name, username, and password are required" });
  if (!role) return res.status(400).json({ error: "Invalid role" });
  if (db.users.some((u: any) => u.username === username)) return res.status(409).json({ error: "Username is already taken" });
  const user = { id: nextId("USR", db.users), name, username, role, passwordHash: hash(password) };
  db.users.push(user);
  saveDb();
  res.status(201).json(safeUser(user));
});
app.put("/api/users/:id", auth, ownerOnly, (req: any, res: any) => {
  const item = find(db.users, req.params.id);
  if (!item) return res.status(404).json({ error: "Data not found" });
  const name = String(req.body?.name ?? item.name).trim();
  const username = String(req.body?.username ?? item.username).trim();
  const role = req.body?.role === "owner" ? "owner" : req.body?.role === "staff" ? "staff" : item.role;
  const password = String(req.body?.password || "");
  if (!name || !username) return res.status(400).json({ error: "Name and username are required" });
  if (role !== "owner" && role !== "staff") return res.status(400).json({ error: "Invalid role" });
  if (db.users.some((u: any) => u.username === username && u.id !== item.id)) return res.status(409).json({ error: "Username is already taken" });
  item.name = name; item.username = username; item.role = role;
  if (password) item.passwordHash = hash(password);
  saveDb();
  res.json(safeUser(item));
});
app.delete("/api/users/:id", auth, ownerOnly, (req: any, res: any) => {
  if (req.user.id === req.params.id) return res.status(400).json({ error: "Cannot delete your own account" });
  const idx = db.users.findIndex((x: any) => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Data not found" });
  const [removed] = db.users.splice(idx, 1);
  saveDb();
  res.json(safeUser(removed));
});

app.use("/api/products", (req: any, _res: any, next: any) => {
  ["price", "stock", "minStock"].forEach((f) => req.body && req.body[f] !== undefined && (req.body[f] = Number(req.body[f])));
  next();
});
function crud(path: string, key: string, prefix: string, fields: string[], validate: (b: any) => string | null) {
  app.get(`/api/${path}`, auth, (_req: any, res: any) => res.json(db[key]));
  app.get(`/api/${path}/:id`, auth, (req: any, res: any) => {
    const item = find(db[key], req.params.id);
    item ? res.json(item) : res.status(404).json({ error: "Data not found" });
  });
  app.post(`/api/${path}`, auth, ownerOnly, (req: any, res: any) => {
    const err = validate(req.body);
    if (err) return res.status(400).json({ error: err });
    const item: any = { id: nextId(prefix, db[key]) };
    fields.forEach((f) => (item[f] = req.body[f]));
    db[key].push(item);
    saveDb();
    res.status(201).json(item);
  });
  app.put(`/api/${path}/:id`, auth, ownerOnly, (req: any, res: any) => {
    const item = find(db[key], req.params.id);
    if (!item) return res.status(404).json({ error: "Data not found" });
    const err = validate({ ...item, ...req.body });
    if (err) return res.status(400).json({ error: err });
    fields.forEach((f) => req.body[f] !== undefined && (item[f] = req.body[f]));
    saveDb();
    res.json(item);
  });
  app.delete(`/api/${path}/:id`, auth, ownerOnly, (req: any, res: any) => {
    const idx = db[key].findIndex((x: any) => x.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: "Data not found" });
    const [removed] = db[key].splice(idx, 1);
    saveDb();
    res.json(removed);
  });
}
crud("products", "products", "PRD", ["name", "category", "supplierId", "price", "stock", "minStock"], (b: any) => {
  if (!b.name) return "Product name is required";
  if (!(Number(b.price) >= 0)) return "Unit price must be a number >= 0";
  if (!(Number(b.stock) >= 0) || !(Number(b.minStock) >= 0)) return "Stock and minimum stock must be numbers >= 0";
  return null;
});

crud("suppliers", "suppliers", "SUP", ["name", "phone", "address"], (b: any) => {
  if (!b.name) return "Supplier name is required";
  if (!b.phone) return "Phone number is required";
  return null;
});

app.get("/api/transactions", auth, (_req: any, res: any) => {
  const data = [...db.transactions]
    .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .map(enrichTransaction);
  res.json(data);
});

app.post("/api/transactions", auth, (req: any, res: any) => {
  const { productId, type, quantity, supplierId, note } = req.body || {};
  const qty = Number(quantity);
  const product = find(db.products, productId);
  if (!product) return res.status(404).json({ error: "Product not found" });
  if (type !== "IN" && type !== "OUT") return res.status(400).json({ error: "Transaction type must be IN or OUT" });
  if (!Number.isFinite(qty) || qty <= 0) return res.status(400).json({ error: "Quantity must be greater than 0" });
  if (type === "OUT" && qty > product.stock) {
    return res.status(400).json({ error: `Insufficient stock (available: ${product.stock})` });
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
  saveDb();
  res.status(201).json(enrichTransaction(trx));
});

app.put("/api/transactions/:id", auth, (req: any, res: any) => {
  const trx = find(db.transactions, req.params.id);
  if (!trx) return res.status(404).json({ error: "Transaction not found" });
  const { productId = trx.productId, type = trx.type, quantity = trx.quantity, supplierId = trx.supplierId, note = trx.note } = req.body || {};
  const qty = Number(quantity);
  const oldProduct = find(db.products, trx.productId);
  const newProduct = find(db.products, productId);
  if (!newProduct) return res.status(404).json({ error: "Product not found" });
  if (type !== "IN" && type !== "OUT") return res.status(400).json({ error: "Transaction type must be IN or OUT" });
  if (!Number.isFinite(qty) || qty <= 0) return res.status(400).json({ error: "Quantity must be greater than 0" });

  const revertDelta = trx.type === "IN" ? -trx.quantity : trx.quantity;
  const projectedOldStock = (oldProduct?.stock || 0) + revertDelta;
  if (projectedOldStock < 0) {
    return res.status(400).json({ error: `Insufficient stock (available: ${oldProduct?.stock || 0})` });
  }
  const availableNewStock = oldProduct?.id === newProduct.id ? projectedOldStock : newProduct.stock;
  if (type === "OUT" && qty > availableNewStock) {
    return res.status(400).json({ error: `Insufficient stock (available: ${availableNewStock})` });
  }

  if (oldProduct) oldProduct.stock += revertDelta;
  newProduct.stock += type === "IN" ? qty : -qty;
  trx.productId = productId;
  trx.type = type;
  trx.quantity = qty;
  trx.supplierId = type === "IN" ? (supplierId || newProduct.supplierId || null) : null;
  trx.note = String(note || "").trim();
  saveDb();
  res.json(enrichTransaction(trx));
});

app.delete("/api/transactions/:id", auth, (req: any, res: any) => {
  const idx = db.transactions.findIndex((x: any) => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Transaction not found" });
  const trx = db.transactions[idx];
  const product = find(db.products, trx.productId);
  if (product) {
    const nextStock = product.stock + (trx.type === "IN" ? -trx.quantity : trx.quantity);
    if (nextStock < 0) return res.status(400).json({ error: `Insufficient stock (available: ${product.stock})` });
    product.stock = nextStock;
  }
  db.transactions.splice(idx, 1);
  saveDb();
  res.json(trx);
});

app.get("/api/dashboard", auth, (_req: any, res: any) => {
  const totalNilaiStok = db.products.reduce((s: number, p: any) => s + p.price * p.stock, 0);
  const lowStock = db.products
    .filter((p: any) => p.stock <= p.minStock)
    .map((p: any) => {
      const sup = p.supplierId ? find(db.suppliers || [], p.supplierId) : null;
      return {
        ...p,
        supplierName: sup?.name || p.supplierName || "-",
        supplierPhone: sup?.phone || p.supplierPhone || "-",
      };
    });
  const outOfStock = db.products.filter((p: any) => p.stock === 0).length;
  const lowCount = db.products.filter((p: any) => p.stock > 0 && p.stock <= p.minStock).length;
  const series: any[] = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date(); day.setDate(day.getDate() - i);
    const key = day.toISOString().slice(0, 10);
    const same = db.transactions.filter((t: any) => new Date(t.date).toDateString() === day.toDateString());
    series.push({ date: key, in: same.filter((t: any) => t.type === "IN").reduce((s: number, t: any) => s + t.quantity, 0), out: same.filter((t: any) => t.type === "OUT").reduce((s: number, t: any) => s + t.quantity, 0) });
  }
  res.json({
    totalNilaiStok,
    totalJenisProduk: db.products.length,
    jumlahStokMenipis: lowCount,
    lowStock,
    totalStock: db.products.reduce((s: number, p: any) => s + p.stock, 0),
    outOfStock,
    lowCount,
    inStockCount: db.products.length - outOfStock - lowCount,
    series,
  });
});

app.listen(Number(PORT), "0.0.0.0", () => console.log(`stokUMKM backend running at http://0.0.0.0:${PORT}`));

// Data hardcode (JSON di memori) - tanpa database sesuai ketentuan Tugas 9.
// Data akan kembali ke kondisi awal setiap server di-restart.
const crypto = require("crypto");
const hash = (p) => crypto.createHash("sha256").update(p).digest("hex");

const db = {
  users: [
    { id: "USR-001", name: "Owner UMKM", username: "umkm1", role: "owner", passwordHash: hash("umkm123") },
    { id: "USR-002", name: "Staff UMKM", username: "umkm2", role: "staff", passwordHash: hash("umkm123") },
  ],
  products: [
    { id: "PRD-001", name: "Beras Premium 5kg", category: "Sembako", price: 72000, stock: 45, minStock: 10 },
    { id: "PRD-002", name: "Minyak Goreng 2L", category: "Sembako", price: 38000, stock: 6, minStock: 10 },
    { id: "PRD-003", name: "Gula Pasir 1kg", category: "Sembako", price: 16000, stock: 40, minStock: 15 },
    { id: "PRD-004", name: "Kopi Bubuk 250g", category: "Minuman", price: 28000, stock: 0, minStock: 8 },
    { id: "PRD-005", name: "Telur Ayam 1kg", category: "Sembako", price: 30000, stock: 18, minStock: 10 },
  ],
  transactions: [
    ["PRD-001", "USR-001", "SUP-002", "IN", 30, 6, 9, "Restock mingguan"],
    ["PRD-002", "USR-002", null, "OUT", 4, 5, 10, "Penjualan"],
    ["PRD-003", "USR-001", "SUP-001", "IN", 25, 5, 14, "Restock"],
    ["PRD-001", "USR-002", null, "OUT", 8, 4, 11, "Penjualan"],
    ["PRD-003", "USR-002", null, "OUT", 6, 3, 10, "Penjualan"],
    ["PRD-005", "USR-001", "SUP-003", "IN", 20, 3, 15, "Restock"],
    ["PRD-002", "USR-002", null, "OUT", 3, 2, 13, "Penjualan"],
    ["PRD-004", "USR-002", null, "OUT", 8, 2, 16, "Penjualan"],
    ["PRD-005", "USR-002", null, "OUT", 2, 1, 9, "Penjualan"],
    ["PRD-001", "USR-001", "SUP-002", "IN", 20, 0, 8, "Restock"],
  ].map(([productId, userId, supplierId, type, quantity, daysAgo, hour, note], i) => {
    const d = new Date(); d.setDate(d.getDate() - daysAgo); d.setHours(hour, 30, 0, 0);
    return { id: "TRX-" + String(i + 1).padStart(3, "0"), productId, userId, supplierId, type, quantity, date: d.toISOString(), note };
  }),
};
module.exports = { db, hash };

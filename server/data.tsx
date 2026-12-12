import crypto from "crypto";
import fs from "fs";
import path from "path";

export const hash = (p: string): string => crypto.createHash("sha256").update(p).digest("hex");

export type DB = { users: any[]; products: any[]; suppliers: any[]; transactions: any[] };
const DB_PATH = path.join(__dirname, "db.json");
const empty: DB = { users: [], products: [], suppliers: [], transactions: [] };

function load(): DB {
  try {
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, JSON.stringify(empty, null, 2), "utf-8");
      return structuredClone(empty);
    }
    const text = fs.readFileSync(DB_PATH, "utf-8").replace(/^\uFEFF/, "");
    const raw = JSON.parse(text);
    return { ...structuredClone(empty), ...(raw && typeof raw === "object" ? raw : {}) } as DB;
  } catch {
    return structuredClone(empty);
  }
}

export const db: DB = load();
export function saveDb() {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

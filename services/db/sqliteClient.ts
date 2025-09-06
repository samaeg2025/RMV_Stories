// rmv-stories/services/db/sqliteClient.ts
import initSqlJs, { Database, SqlJsStatic } from "sql.js";
import { get, set } from "idb-keyval";

const DB_KEY = "rmv-sqlite-db-v1";
let SQL: SqlJsStatic | null = null;
let db: Database | null = null;

async function loadBinary(): Promise<Uint8Array | undefined> {
  const saved = await get<Uint8Array>(DB_KEY);
  return saved || undefined;
}

async function saveBinary(data: Uint8Array) {
  await set(DB_KEY, data);
}

export async function getDB(): Promise<Database> {
  if (db) return db;
  if (!SQL) {
    SQL = await initSqlJs({
      locateFile: (file) => `/sql-wasm.wasm`, // file must exist under public/
    });
  }
  const binary = await loadBinary();
  db = binary ? new SQL!.Database(binary) : new SQL!.Database();
  return db!;
}

export async function persistDB(): Promise<void> {
  if (!db) return;
  const data = db.export();
  await saveBinary(data);
}

export function run(sql: string, params: any[] = []) {
  if (!db) throw new Error("DB not initialized");
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    while (stmt.step()) { /* exhaust */ }
  } finally {
    stmt.free();
  }
}

export function all<T = any>(sql: string, params: any[] = []): T[] {
  if (!db) throw new Error("DB not initialized");
  const stmt = db.prepare(sql);
  const rows: T[] = [];
  try {
    stmt.bind(params);
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as T);
    }
  } finally {
    stmt.free();
  }
  return rows;
}

export function one<T = any>(sql: string, params: any[] = []): T | null {
  const rows = all<T>(sql, params);
  return rows.length ? rows[0] : null;
}

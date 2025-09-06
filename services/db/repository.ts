// rmv-stories/services/db/repository.ts
import type initSqlJs from "sql.js";
import { getDB, persistDB } from "./sqliteClient";
import * as T from "../../types";
import { defaultRulesFor } from "../../types";

/** ---------- Low-level helpers over sql.js ---------- */

type Row = Record<string, any>;

async function withDB<T>(fn: (db: initSqlJs.Database) => T | Promise<T>): Promise<T> {
  const db = await getDB();
  return fn(db);
}

// SELECT helpers
async function all<T extends Row = Row>(sql: string, params: any[] = []): Promise<T[]> {
  return withDB<T[]>((db) => {
    const stmt = db.prepare(sql);
    try {
      stmt.bind(params);
      const out: T[] = [];
      while (stmt.step()) {
        const row: T = Object.create(null);
        const values = stmt.get();
        const columns = stmt.getColumnNames();
        for (let i = 0; i < columns.length; i++) row[columns[i]] = values[i];
        out.push(row);
      }
      return out;
    } finally {
      stmt.free();
    }
  });
}

async function one<T extends Row = Row>(sql: string, params: any[] = []): Promise<T | null> {
  const rows = await all<T>(sql, params);
  return rows.length ? rows[0] : null;
}

// INSERT/UPDATE/DELETE
async function run(sql: string, params: any[] = []): Promise<void> {
  return withDB<void>((db) => {
    const stmt = db.prepare(sql);
    try {
      stmt.bind(params);
      // step once is enough for non-SELECT; for safety we step until false
      while (stmt.step()) {
        /* no-op */
      }
    } finally {
      stmt.free();
    }
  });
}

/** ---------- Schema & Migration ---------- */

function rowsToSet(rows: Row[], key: string): Set<string> {
  const s = new Set<string>();
  for (const r of rows) s.add(String(r[key]));
  return s;
}

async function hasColumn(table: string, column: string): Promise<boolean> {
  const info = await all<Row>(`PRAGMA table_info(${table});`);
  const names = rowsToSet(info, "name");
  return names.has(column);
}

async function ensureSchema(): Promise<void> {
  // Base tables
  await run(`
    CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY,
      nameEn TEXT,
      nameAr TEXT,
      money INTEGER,
      power INTEGER,
      defaultImage TEXT,
      imagesJson TEXT,
      loadoutJson TEXT,
      matchesWon INTEGER,
      matchesLost INTEGER,
      createdAt TEXT,
      updatedAt TEXT
    );
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS moves (
      id TEXT PRIMARY KEY,
      name TEXT,
      category TEXT,
      tier INTEGER,
      baseDamage INTEGER,
      baseHit REAL,
      baseBlock REAL,
      staminaCost INTEGER,
      comboAffinity REAL,
      image TEXT,
      tagsJson TEXT,
      levelCap INTEGER,
      unlockCost INTEGER
    );
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS matches (
      id TEXT PRIMARY KEY,
      name TEXT,
      type TEXT,
      wrestlerIdsJson TEXT,
      winnerId TEXT,
      gameMode TEXT,
      difficulty TEXT,
      controlJson TEXT,
      rulesJson TEXT,
      logJson TEXT,
      commentsJson TEXT,
      story TEXT,
      createdAt TEXT,
      updatedAt TEXT,
      status TEXT
    );
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS kv_settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);

  // Idempotent column adds
  if (!(await hasColumn("characters", "nameAr"))) await run(`ALTER TABLE characters ADD COLUMN nameAr TEXT;`);
  if (!(await hasColumn("characters", "money"))) await run(`ALTER TABLE characters ADD COLUMN money INTEGER DEFAULT 0;`);
  if (!(await hasColumn("characters", "defaultImage"))) await run(`ALTER TABLE characters ADD COLUMN defaultImage TEXT;`);
  if (!(await hasColumn("characters", "imagesJson"))) await run(`ALTER TABLE characters ADD COLUMN imagesJson TEXT;`);
  if (!(await hasColumn("characters", "loadoutJson"))) await run(`ALTER TABLE characters ADD COLUMN loadoutJson TEXT;`);
  if (!(await hasColumn("characters", "matchesWon"))) await run(`ALTER TABLE characters ADD COLUMN matchesWon INTEGER DEFAULT 0;`);
  if (!(await hasColumn("characters", "matchesLost"))) await run(`ALTER TABLE characters ADD COLUMN matchesLost INTEGER DEFAULT 0;`);
  if (!(await hasColumn("characters", "createdAt"))) await run(`ALTER TABLE characters ADD COLUMN createdAt TEXT;`);
  if (!(await hasColumn("characters", "updatedAt"))) await run(`ALTER TABLE characters ADD COLUMN updatedAt TEXT;`);

  if (!(await hasColumn("moves", "image"))) await run(`ALTER TABLE moves ADD COLUMN image TEXT;`);
  if (!(await hasColumn("moves", "tagsJson"))) await run(`ALTER TABLE moves ADD COLUMN tagsJson TEXT;`);
  if (!(await hasColumn("moves", "comboAffinity"))) await run(`ALTER TABLE moves ADD COLUMN comboAffinity REAL;`);
  if (!(await hasColumn("moves", "levelCap"))) await run(`ALTER TABLE moves ADD COLUMN levelCap INTEGER;`);
  if (!(await hasColumn("moves", "unlockCost"))) await run(`ALTER TABLE moves ADD COLUMN unlockCost INTEGER;`);

  if (!(await hasColumn("matches", "status"))) await run(`ALTER TABLE matches ADD COLUMN status TEXT;`);
}

/** ---------- Row mappers ---------- */

function rowToCharacter(r: Row): T.Character {
  return {
    id: r.id,
    nameEn: r.nameEn ?? r.name_en ?? "",
    nameAr: r.nameAr ?? r.name_ar ?? undefined,
    money: Number(r.money ?? 0),
    power: Number(r.power ?? 50),
    defaultImage: r.defaultImage ?? r.default_image ?? "",
    images: r.imagesJson ? JSON.parse(r.imagesJson) : [],
    loadout: r.loadoutJson
      ? JSON.parse(r.loadoutJson)
      : { attackIds: [], defenseIds: [], finisherIds: [], utilityIds: [] },
    matchesWon: Number(r.matchesWon ?? 0),
    matchesLost: Number(r.matchesLost ?? 0),
    createdAt: r.createdAt ?? undefined,
    updatedAt: r.updatedAt ?? undefined,
  } as T.Character;
}

function rowToMove(r: Row): T.Move {
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    tier: Number(r.tier ?? 1),
    baseDamage: Number(r.baseDamage ?? 0),
    baseHit: r.baseHit != null ? Number(r.baseHit) : undefined,
    baseBlock: r.baseBlock != null ? Number(r.baseBlock) : undefined,
    staminaCost: Number(r.staminaCost ?? 0),
    comboAffinity: r.comboAffinity != null ? Number(r.comboAffinity) : undefined,
    image: r.image ?? undefined,
    tags: r.tagsJson ? JSON.parse(r.tagsJson) : undefined,
    levelCap: Number(r.levelCap ?? 10),
    unlockCost: Number(r.unlockCost ?? 0),
  } as T.Move;
}

function rowToMatch(r: Row): T.Match {
  return {
    id: r.id,
    name: r.name,
    type: r.type,
    wrestlerIds: r.wrestlerIdsJson ? JSON.parse(r.wrestlerIdsJson) : [],
    winnerId: r.winnerId ?? undefined,
    gameMode: r.gameMode ?? "EXHIBITION",
    difficulty: r.difficulty ?? "normal",
    control: r.controlJson ? JSON.parse(r.controlJson) : {},
    rules: r.rulesJson ? JSON.parse(r.rulesJson) : defaultRulesFor("EXHIBITION"),
    log: r.logJson ? JSON.parse(r.logJson) : [],
    comments: r.commentsJson ? JSON.parse(r.commentsJson) : [],
    story: r.story ?? "",
    createdAt: r.createdAt ?? undefined,
    updatedAt: r.updatedAt ?? undefined,
    status: r.status ?? undefined, // "active" | "finished"
  } as T.Match;
}

/** ---------- Public API ---------- */

export async function initRepository(): Promise<void> {
  await getDB();
  await ensureSchema();
  await persistDB();
}

/* ===== Characters ===== */

export async function listCharacters(): Promise<T.Character[]> {
  await initRepository();
  const rows = await all<Row>(`SELECT * FROM characters ORDER BY datetime(createdAt) ASC, id ASC`);
  return rows.map(rowToCharacter);
}

export async function getCharacterById(id: string): Promise<T.Character | null> {
  await initRepository();
  const row = await one<Row>(`SELECT * FROM characters WHERE id = ?`, [id]);
  return row ? rowToCharacter(row) : null;
}

export async function upsertCharacter(c: T.Character): Promise<void> {
  await initRepository();
  const now = new Date().toISOString();
  await run(
    `INSERT INTO characters
      (id,nameEn,nameAr,money,power,defaultImage,imagesJson,loadoutJson,matchesWon,matchesLost,createdAt,updatedAt)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET
      nameEn=excluded.nameEn, nameAr=excluded.nameAr, money=excluded.money, power=excluded.power,
      defaultImage=excluded.defaultImage, imagesJson=excluded.imagesJson, loadoutJson=excluded.loadoutJson,
      matchesWon=excluded.matchesWon, matchesLost=excluded.matchesLost, updatedAt=excluded.updatedAt`,
    [
      c.id,
      c.nameEn || "",
      (c as any).nameAr ?? null,
      Number((c as any).money ?? 0),
      Number(c.power ?? 50),
      c.defaultImage || "",
      JSON.stringify(c.images || []),
      JSON.stringify(
        c.loadout || { attackIds: [], defenseIds: [], finisherIds: [], utilityIds: [] }
      ),
      Number(c.matchesWon ?? 0),
      Number(c.matchesLost ?? 0),
      c.createdAt || now,
      now,
    ]
  );
  await persistDB();
}

export async function deleteCharacterById(id: string): Promise<void> {
  await initRepository();
  await run(`DELETE FROM characters WHERE id = ?`, [id]);
  await persistDB();
}

/* ===== Moves ===== */

export async function listMoves(): Promise<T.Move[]> {
  await initRepository();
  const rows = await all<Row>(`SELECT * FROM moves ORDER BY name ASC, id ASC`);
  return rows.map(rowToMove);
}

export async function getMoveById(id: string): Promise<T.Move | null> {
  await initRepository();
  const row = await one<Row>(`SELECT * FROM moves WHERE id = ?`, [id]);
  return row ? rowToMove(row) : null;
}

export async function upsertMove(m: T.Move): Promise<void> {
  await initRepository();
  await run(
    `INSERT INTO moves
      (id,name,category,tier,baseDamage,baseHit,baseBlock,staminaCost,comboAffinity,image,tagsJson,levelCap,unlockCost)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET
      name=excluded.name, category=excluded.category, tier=excluded.tier,
      baseDamage=excluded.baseDamage, baseHit=excluded.baseHit, baseBlock=excluded.baseBlock,
      staminaCost=excluded.staminaCost, comboAffinity=excluded.comboAffinity,
      image=excluded.image, tagsJson=excluded.tagsJson, levelCap=excluded.levelCap, unlockCost=excluded.unlockCost`,
    [
      m.id,
      m.name,
      m.category,
      Number(m.tier ?? 1),
      Number(m.baseDamage ?? 0),
      m.baseHit != null ? Number(m.baseHit) : null,
      m.baseBlock != null ? Number(m.baseBlock) : null,
      Number(m.staminaCost ?? 0),
      m.comboAffinity != null ? Number(m.comboAffinity) : null,
      (m as any).image ?? null,
      JSON.stringify(m.tags ?? null),
      Number(m.levelCap ?? 10),
      Number(m.unlockCost ?? 0),
    ]
  );
  await persistDB();
}

export async function deleteMoveById(id: string): Promise<void> {
  await initRepository();
  await run(`DELETE FROM moves WHERE id = ?`, [id]);
  await persistDB();
}

/* ===== Matches ===== */

export async function listMatches(): Promise<T.Match[]> {
  await initRepository();
  const rows = await all<Row>(`SELECT * FROM matches ORDER BY datetime(createdAt) DESC, id DESC`);
  return rows.map(rowToMatch);
}

export async function getMatchById(id: string): Promise<T.Match | null> {
  await initRepository();
  const row = await one<Row>(`SELECT * FROM matches WHERE id = ?`, [id]);
  return row ? rowToMatch(row) : null;
}

export async function upsertMatch(m: T.Match): Promise<void> {
  await initRepository();
  const now = new Date().toISOString();
  await run(
    `INSERT INTO matches
      (id,name,type,wrestlerIdsJson,winnerId,gameMode,difficulty,controlJson,rulesJson,logJson,commentsJson,story,createdAt,updatedAt,status)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET
      name=excluded.name, type=excluded.type, wrestlerIdsJson=excluded.wrestlerIdsJson,
      winnerId=excluded.winnerId, gameMode=excluded.gameMode, difficulty=excluded.difficulty,
      controlJson=excluded.controlJson, rulesJson=excluded.rulesJson,
      logJson=excluded.logJson, commentsJson=excluded.commentsJson, story=excluded.story,
      updatedAt=excluded.updatedAt, status=excluded.status`,
    [
      m.id,
      m.name,
      m.type,
      JSON.stringify(m.wrestlerIds || []),
      m.winnerId ?? null,
      m.gameMode ?? "EXHIBITION",
      m.difficulty ?? "normal",
      JSON.stringify(m.control || {}),
      JSON.stringify(m.rules || defaultRulesFor("EXHIBITION")),
      JSON.stringify(m.log || []),
      JSON.stringify(m.comments || []),
      m.story ?? "",
      m.createdAt || now,
      now,
      m.status ?? null,
    ]
  );
  await persistDB();
}

export async function deleteMatchById(id: string): Promise<void> {
  await initRepository();
  await run(`DELETE FROM matches WHERE id = ?`, [id]);
  await persistDB();
}

/* ===== Settings (KV) ===== */

export async function setSetting(key: string, value: any): Promise<void> {
  await initRepository();
  await run(
    `INSERT INTO kv_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, JSON.stringify(value)]
  );
  await persistDB();
}

export async function getSetting<T = any>(key: string): Promise<T | undefined> {
  await initRepository();
  const row = await one<Row>(`SELECT value FROM kv_settings WHERE key = ?`, [key]);
  if (!row || row.value == null) return undefined;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return undefined;
  }
}

/** (Optional) Seed a few moves if DB is empty */
export async function ensureSeedMoves(): Promise<void> {
  await initRepository();
  const cnt = await one<Row>(`SELECT COUNT(*) AS n FROM moves`);
  if (Number(cnt?.n ?? 0) > 0) return;

  const now = new Date().toISOString();
  const base: T.Move[] = [
    { id: "atk-jab", name: "Quick Jab", category: "ATTACK", tier: 1, baseDamage: 6, baseHit: 0.85, staminaCost: 3, comboAffinity: 0.1 },
    { id: "atk-dropkick", name: "Dropkick", category: "ATTACK", tier: 1, baseDamage: 10, baseHit: 0.75, staminaCost: 5, comboAffinity: 0.15 },
    { id: "def-block", name: "High Guard", category: "DEFENSE", tier: 1, baseBlock: 0.45, baseHit: 1.0, staminaCost: 3 },
    { id: "fin-ddt", name: "DDT", category: "FINISHER", tier: 2, baseDamage: 24, baseHit: 0.6, staminaCost: 12 },
    { id: "ut-taunt", name: "Hype Taunt", category: "UTILITY", tier: 1, baseDamage: 0, baseHit: 1.0, staminaCost: 0 },
  ];
  for (const m of base) {
    await upsertMove({ ...m, levelCap: 10, unlockCost: 0, tags: [], image: undefined } as T.Move);
  }
}

/** Utility for dev: wipe all data (be careful!) */
export async function wipeAllData(): Promise<void> {
  await initRepository();
  await run(`DELETE FROM matches;`);
  await run(`DELETE FROM characters;`);
  await run(`DELETE FROM moves;`);
  await run(`DELETE FROM kv_settings;`);
  await persistDB();
}

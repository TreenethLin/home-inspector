import type { Report } from "./types";
import { isTauri } from "./tauri-bridge";

// ── Report row stored in SQLite ──
export interface ReportRow {
  id: string;
  client: string;
  project: string;
  location: string;
  inspector: string;
  date: string;
  data: string;       // full Report JSON (photos as base64)
  created_at: string;
  updated_at: string;
}

// ── Summary shown in document list ──
export interface ReportSummary {
  id: string;
  client: string;
  project: string;
  location: string;
  date: string;
  created_at: string;
  updated_at: string;
}

// Lazy-loaded DB connection
let _db: Awaited<ReturnType<typeof openDb>> | null = null;

async function openDb() {
  const { default: Database } = await import("@tauri-apps/plugin-sql");
  const db = await Database.load("sqlite:reports.db");
  await db.execute(`
    CREATE TABLE IF NOT EXISTS reports (
      id          TEXT PRIMARY KEY,
      client      TEXT NOT NULL DEFAULT '',
      project     TEXT NOT NULL DEFAULT '',
      location    TEXT NOT NULL DEFAULT '',
      inspector   TEXT NOT NULL DEFAULT '',
      date        TEXT NOT NULL DEFAULT '',
      data        TEXT NOT NULL,
      created_at  TEXT NOT NULL,
      updated_at  TEXT NOT NULL
    )
  `);
  return db;
}

async function db() {
  if (!_db) _db = await openDb();
  return _db;
}

// ── Photo serialization (ArrayBuffer ↔ base64 in JSON) ──

function bufToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  const CHUNK = 8192;
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

function base64ToBuf(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const buf = new ArrayBuffer(binary.length);
  const arr = new Uint8Array(buf);
  for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i);
  return buf;
}

function encodeReport(report: Report): object {
  return {
    ...report,
    zones: report.zones.map((z) => ({
      ...z,
      items: z.items.map((it) => ({
        ...it,
        photo: it.photo ? bufToBase64(it.photo) : undefined,
      })),
    })),
  };
}

function decodeReport(raw: object): Report {
  const r = raw as any;
  return {
    ...r,
    zones: r.zones.map((z: any) => ({
      ...z,
      items: z.items.map((it: any) => ({
        ...it,
        photo: it.photo ? base64ToBuf(it.photo) : undefined,
      })),
    })),
  };
}

function now() {
  return new Date().toISOString();
}

// ── CRUD ──

export async function createReport(report: Report, id: string): Promise<void> {
  if (!isTauri()) { lsCreate(id, report); return; }
  const ts = now();
  const conn = await db();
  await conn.execute(
    `INSERT INTO reports (id, client, project, location, inspector, date, data, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, report.meta.client, report.meta.project, report.meta.location,
     report.meta.inspector, report.meta.date, JSON.stringify(encodeReport(report)), ts, ts],
  );
}

export async function updateReport(report: Report, id: string): Promise<void> {
  if (!isTauri()) { lsUpdate(id, report); return; }
  const conn = await db();
  await conn.execute(
    `UPDATE reports SET client=?, project=?, location=?, inspector=?, date=?, data=?, updated_at=? WHERE id=?`,
    [report.meta.client, report.meta.project, report.meta.location,
     report.meta.inspector, report.meta.date, JSON.stringify(encodeReport(report)), now(), id],
  );
}

export async function loadReport(id: string): Promise<Report | null> {
  if (!isTauri()) return lsLoad(id);
  const conn = await db();
  const rows = await conn.select<ReportRow[]>("SELECT * FROM reports WHERE id = ?", [id]);
  if (!rows.length) return null;
  return decodeReport(JSON.parse(rows[0].data));
}

export async function listReports(): Promise<ReportSummary[]> {
  if (!isTauri()) return lsList();
  const conn = await db();
  return conn.select<ReportSummary[]>(
    "SELECT id, client, project, location, date, created_at, updated_at FROM reports ORDER BY updated_at DESC",
  );
}

export async function deleteReport(id: string): Promise<void> {
  if (!isTauri()) { lsDelete(id); return; }
  const conn = await db();
  await conn.execute("DELETE FROM reports WHERE id = ?", [id]);
}

export async function searchReports(q: string): Promise<ReportSummary[]> {
  if (!isTauri()) return lsSearch(q);
  const conn = await db();
  const like = `%${q}%`;
  return conn.select<ReportSummary[]>(
    `SELECT id, client, project, location, date, created_at, updated_at FROM reports
     WHERE client LIKE ? OR project LIKE ? OR location LIKE ?
     ORDER BY updated_at DESC`,
    [like, like, like],
  );
}

// ── localStorage fallback (web / dev mode) ──

const LS_KEY = "reports-index";

interface LsEntry { id: string; report: object; created_at: string; updated_at: string; }

function lsAll(): LsEntry[] {
  try { return JSON.parse(localStorage.getItem(LS_KEY) ?? "[]"); } catch { return []; }
}
function lsSave(entries: LsEntry[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(entries));
}
function lsCreate(id: string, report: Report) {
  const ts = now();
  lsSave([...lsAll(), { id, report: encodeReport(report), created_at: ts, updated_at: ts }]);
}
function lsUpdate(id: string, report: Report) {
  lsSave(lsAll().map((e) => e.id === id ? { ...e, report: encodeReport(report), updated_at: now() } : e));
}
function lsLoad(id: string): Report | null {
  const entry = lsAll().find((e) => e.id === id);
  return entry ? decodeReport(entry.report) : null;
}
function lsList(): ReportSummary[] {
  return lsAll().sort((a, b) => b.updated_at.localeCompare(a.updated_at)).map((e) => {
    const r = e.report as any;
    return {
      id: e.id,
      client: r.meta?.client ?? "",
      project: r.meta?.project ?? "",
      location: r.meta?.location ?? "",
      date: r.meta?.date ?? "",
      created_at: e.created_at,
      updated_at: e.updated_at,
    };
  });
}
function lsSearch(q: string): ReportSummary[] {
  const lq = q.toLowerCase();
  return lsList().filter((r) =>
    r.client.toLowerCase().includes(lq) ||
    r.project.toLowerCase().includes(lq) ||
    r.location.toLowerCase().includes(lq),
  );
}
function lsDelete(id: string) {
  lsSave(lsAll().filter((e) => e.id !== id));
}

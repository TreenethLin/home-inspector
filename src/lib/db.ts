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
  data: string;       // full Report JSON (photos stripped)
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

// ── Photos stored as files in appDataDir/photos/{reportId}/ ──
async function photosDir(reportId: string): Promise<string> {
  const { appDataDir } = await import("@tauri-apps/api/path");
  return `${await appDataDir()}photos/${reportId}`;
}

async function savePhotos(report: Report, reportId: string) {
  const { writeFile, mkdir } = await import("@tauri-apps/plugin-fs");
  const dir = await photosDir(reportId);
  await mkdir(dir, { recursive: true });
  for (const z of report.zones) {
    for (const it of z.items) {
      if (it.photo && it.photoType) {
        await writeFile(`${dir}/${z.id}-${it.id}.${it.photoType}`, new Uint8Array(it.photo));
      }
    }
  }
}

async function loadPhotos(report: Report, reportId: string): Promise<Report> {
  const { readFile, exists } = await import("@tauri-apps/plugin-fs");
  const dir = await photosDir(reportId);
  const zones = await Promise.all(report.zones.map(async (z) => ({
    ...z,
    items: await Promise.all(z.items.map(async (it) => {
      for (const ext of ["jpeg", "png"] as const) {
        const p = `${dir}/${z.id}-${it.id}.${ext}`;
        if (await exists(p)) {
          return { ...it, photo: (await readFile(p)).buffer as ArrayBuffer, photoType: ext };
        }
      }
      return it;
    })),
  })));
  return { ...report, zones };
}

function stripPhotos(report: Report): Report {
  return {
    ...report,
    zones: report.zones.map((z) => ({
      ...z,
      items: z.items.map((it) => ({ ...it, photo: undefined })),
    })),
  };
}

function now() {
  return new Date().toISOString();
}

// ── CRUD ──

export async function createReport(report: Report, id: string): Promise<void> {
  if (!isTauri()) { lsCreate(id, report); return; }
  await savePhotos(report, id);
  const ts = now();
  const conn = await db();
  await conn.execute(
    `INSERT INTO reports (id, client, project, location, inspector, date, data, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, report.meta.client, report.meta.project, report.meta.location,
     report.meta.inspector, report.meta.date, JSON.stringify(stripPhotos(report)), ts, ts],
  );
}

export async function updateReport(report: Report, id: string): Promise<void> {
  if (!isTauri()) { lsUpdate(id, report); return; }
  await savePhotos(report, id);
  const conn = await db();
  await conn.execute(
    `UPDATE reports SET client=?, project=?, location=?, inspector=?, date=?, data=?, updated_at=? WHERE id=?`,
    [report.meta.client, report.meta.project, report.meta.location,
     report.meta.inspector, report.meta.date, JSON.stringify(stripPhotos(report)), now(), id],
  );
}

export async function loadReport(id: string): Promise<Report | null> {
  if (!isTauri()) return lsLoad(id);
  const conn = await db();
  const rows = await conn.select<ReportRow[]>("SELECT * FROM reports WHERE id = ?", [id]);
  if (!rows.length) return null;
  const report = JSON.parse(rows[0].data) as Report;
  return loadPhotos(report, id);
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

// ── localStorage fallback (web / dev mode, photos not persisted) ──

const LS_KEY = "reports-index";

interface LsEntry { id: string; report: Report; created_at: string; updated_at: string; }

function lsAll(): LsEntry[] {
  try { return JSON.parse(localStorage.getItem(LS_KEY) ?? "[]"); } catch { return []; }
}
function lsSave(entries: LsEntry[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(entries));
}
function lsCreate(id: string, report: Report) {
  const ts = now();
  lsSave([...lsAll(), { id, report: stripPhotos(report), created_at: ts, updated_at: ts }]);
}
function lsUpdate(id: string, report: Report) {
  lsSave(lsAll().map((e) => e.id === id ? { ...e, report: stripPhotos(report), updated_at: now() } : e));
}
function lsLoad(id: string): Report | null {
  return lsAll().find((e) => e.id === id)?.report ?? null;
}
function lsList(): ReportSummary[] {
  return lsAll().sort((a, b) => b.updated_at.localeCompare(a.updated_at)).map((e) => ({
    id: e.id,
    client: e.report.meta.client,
    project: e.report.meta.project,
    location: e.report.meta.location,
    date: e.report.meta.date,
    created_at: e.created_at,
    updated_at: e.updated_at,
  }));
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

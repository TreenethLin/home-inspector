import * as ExcelJS from "exceljs";
import type { Report, RoomType } from "./types";
import { ROOM_SHEET, CATEGORIES } from "./constants";
import { ITEMS_PER_BLOCK, headerCell, itemCell, summaryCell } from "./template-map";
import { summaryRows } from "./summary";

const META_LABEL: Record<string, string> = {
  client: "ลูกค้า",
  project: "ชื่อโครงการ",
  location: "ที่ตั้งโครงการ",
  inspector: "ผู้ตรวจสอบ",
  date: "วันที่",
};

export const metaText = (field: keyof Report["meta"], value: string) =>
  `${META_LABEL[field]} : ${value}`;

// Photo size in pixels (col C ≈ 36.8 wide, item rows ≈ 185pt tall)
const PHOTO_EXT = { width: 250, height: 235 };

// ── Output: 1 worksheet per zone (exact template form), + Summary ──
export async function fillTemplate(report: Report, template: ArrayBuffer): Promise<ArrayBuffer> {
  const srcWb = new ExcelJS.Workbook();
  await srcWb.xlsx.load(template);

  const outWb = new ExcelJS.Workbook();

  for (const zone of report.zones) {
    const srcSheetName = ROOM_SHEET[zone.roomType as RoomType];
    const srcWs = srcWb.getWorksheet(srcSheetName);
    if (!srcWs) throw new Error(`template sheet not found: ${srcSheetName}`);

    const sheetName = safeSheetName(zone.name || zone.roomType);
    const dstWs = outWb.addWorksheet(sheetName);

    copyBlock(srcWs, dstWs);
    fillBlock(dstWs, 0, report, zone);
  }

  const rows = summaryRows(report);
  if (rows.length > 0) {
    const srcSummary = srcWb.getWorksheet("Summary 1st. (Form)");
    if (srcSummary) {
      const dstSummary = outWb.addWorksheet("Summary");
      copySheet(srcSummary, dstSummary);
      fillSummary(dstSummary, report);
    }
  }

  const out = await outWb.xlsx.writeBuffer();
  const bytes = new Uint8Array(out as unknown as ArrayBuffer);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

// ── Helpers ──

function safeSheetName(name: string): string {
  return name.replace(/[\\/*?:[\]]/g, "-").slice(0, 31);
}

function parseA1(addr: string): { row: number; col: number } | null {
  const m = addr.replace(/\$/g, "").match(/^([A-Z]+)(\d+)$/);
  if (!m) return null;
  const col = m[1].split("").reduce((n, ch) => n * 26 + (ch.charCodeAt(0) - 64), 0);
  return { row: parseInt(m[2]), col };
}

// Strip background fill, normalize font to Sarabun black — keep borders/bold/alignment
function plainStyle(src: Partial<ExcelJS.Style>): Partial<ExcelJS.Style> {
  const s = JSON.parse(JSON.stringify(src)) as Partial<ExcelJS.Style>;
  s.fill = { type: "pattern", pattern: "none" } as ExcelJS.Fill;
  s.font = { ...(s.font ?? {}), name: "Sarabun", color: { argb: "FF000000" } };
  return s;
}

// Uniform type scale for the 22-row form block — mirrors Summary sheet (16pt base)
const ROW_SCALE: Record<number, { size: number; bold?: boolean }> = {
  1:  { size: 16 },
  2:  { size: 20, bold: true },
  3:  { size: 18, bold: true },
  4:  { size: 16 },
  5:  { size: 16 },
  6:  { size: 16 },
  7:  { size: 16 },
  8:  { size: 15, bold: true },
  9:  { size: 15, bold: true },
  10: { size: 16 },
  11: { size: 16 },
  12: { size: 16, bold: true },
  13: { size: 16 }, 14: { size: 16 },
  15: { size: 16 }, 16: { size: 16 },
  17: { size: 16 }, 18: { size: 16 },
  19: { size: 16 }, 20: { size: 16 },
  21: { size: 16 },
  22: { size: 16 },
};

function applyTypeScale(ws: ExcelJS.Worksheet): void {
  for (let r = 1; r <= 22; r++) {
    const spec = ROW_SCALE[r] ?? { size: 11 };
    const row = ws.getRow(r);
    for (let c = 1; c <= 8; c++) {
      const cell = row.getCell(c);
      cell.font = {
        ...(cell.font ?? {}),
        size: spec.size,
        ...(spec.bold !== undefined ? { bold: spec.bold } : {}),
      };
    }
  }
}

// Copy block 0 layout (rows 1-22, cols 1-8) from template sheet → destination sheet
function copyBlock(srcWs: ExcelJS.Worksheet, dstWs: ExcelJS.Worksheet): void {
  const BLOCK_ROWS = 22;
  const BLOCK_COLS = 8;

  for (let c = 1; c <= BLOCK_COLS; c++) {
    const w = srcWs.getColumn(c).width;
    if (w) dstWs.getColumn(c).width = w;
  }
  for (let r = 1; r <= BLOCK_ROWS; r++) {
    const srcRow = srcWs.getRow(r);
    const dstRow = dstWs.getRow(r);
    if (srcRow.height) dstRow.height = srcRow.height;
    for (let c = 1; c <= BLOCK_COLS; c++) {
      const sc = srcRow.getCell(c);
      const dc = dstRow.getCell(c);
      dc.value = sc.value;
      dc.style = plainStyle(sc.style) as any;
    }
  }
  (srcWs.model.merges as string[] | undefined || []).forEach((m) => {
    const [from, to] = m.split(":");
    const f = parseA1(from);
    const t = parseA1(to);
    if (!f || !t) return;
    if (f.row >= 1 && t.row <= BLOCK_ROWS && f.col >= 1 && t.col <= BLOCK_COLS) {
      try { dstWs.mergeCells(f.row, f.col, t.row, t.col); } catch (_) {}
    }
  });

  dstWs.pageSetup.printArea = "A1:H22";
  dstWs.pageSetup.fitToPage = true;
  dstWs.pageSetup.fitToWidth = 1;
  dstWs.pageSetup.fitToHeight = 1;
  dstWs.pageSetup.orientation = "portrait";
  if (srcWs.pageSetup.margins) dstWs.pageSetup.margins = srcWs.pageSetup.margins;

  applyTypeScale(dstWs);
}

// Copy full sheet (for Summary)
function copySheet(srcWs: ExcelJS.Worksheet, dstWs: ExcelJS.Worksheet): void {
  const rows = srcWs.rowCount;
  const cols = srcWs.columnCount;
  for (let c = 1; c <= cols; c++) {
    const w = srcWs.getColumn(c).width;
    if (w) dstWs.getColumn(c).width = w;
  }
  for (let r = 1; r <= rows; r++) {
    const srcRow = srcWs.getRow(r);
    const dstRow = dstWs.getRow(r);
    if (srcRow.height) dstRow.height = srcRow.height;
    for (let c = 1; c <= cols; c++) {
      const sc = srcRow.getCell(c);
      const dc = dstRow.getCell(c);
      dc.value = sc.value;
      dc.style = plainStyle(sc.style) as any;
    }
  }
  (srcWs.model.merges as string[] | undefined || []).forEach((m) => {
    const [from, to] = m.split(":");
    const f = parseA1(from);
    const t = parseA1(to);
    if (!f || !t) return;
    try { dstWs.mergeCells(f.row, f.col, t.row, t.col); } catch (_) {}
  });
  dstWs.pageSetup = { ...srcWs.pageSetup };
}

const xy = (c: { row: number; col: number }): [number, number] => [c.row, c.col];

function cellAt(ws: ExcelJS.Worksheet, row: number, col: number) {
  return ws.getRow(row).getCell(col);
}

function set(ws: ExcelJS.Worksheet, row: number, col: number, value: unknown) {
  cellAt(ws, row, col).value = value as ExcelJS.CellValue;
}

function fillBlock(
  ws: ExcelJS.Worksheet,
  b: number,
  report: Report,
  zone: Report["zones"][number],
) {
  const m = report.meta;
  set(ws, ...xy(headerCell(b, "client")), metaText("client", m.client));
  set(ws, ...xy(headerCell(b, "project")), metaText("project", m.project));
  set(ws, ...xy(headerCell(b, "location")), metaText("location", m.location));
  set(ws, ...xy(headerCell(b, "zone")), `ZONE : ${zone.name}`);
  set(ws, ...xy(headerCell(b, "inspector")), metaText("inspector", m.inspector));
  set(ws, ...xy(headerCell(b, "date")), metaText("date", m.date));

  for (const c of CATEGORIES) {
    const [r, col] = xy(headerCell(b, c.code));
    const cell = cellAt(ws, r, col);
    cell.font = { ...(cell.font ?? {}), bold: zone.categories.includes(c.code) };
  }

  for (let i = 0; i < ITEMS_PER_BLOCK; i++) {
    const [nr, nc] = xy(itemCell(b, i, "no"));
    const [pr, pc] = xy(itemCell(b, i, "photo"));
    const [dr, dc] = xy(itemCell(b, i, "desc"));
    const [sr, sc] = xy(itemCell(b, i, "status"));
    const [otr, otc] = xy(itemCell(b, i, "note"));
    const it = zone.items[i];
    if (it) {
      set(ws, nr, nc, i + 1);
      set(ws, dr, dc, it.desc);
      set(ws, sr, sc, it.status);
      set(ws, otr, otc, it.note);
      if (it.photo && it.photoType) {
        const buf = Buffer.from(it.photo);
        const id = ws.workbook.addImage({ buffer: buf as any, extension: it.photoType });
        ws.addImage(id, { tl: { col: pc - 1, row: pr - 1 }, ext: PHOTO_EXT, editAs: "oneCell" });
      }
    } else {
      set(ws, nr, nc, null);
      set(ws, dr, dc, null);
      set(ws, sr, sc, null);
      set(ws, otr, otc, null);
    }
  }
}

function fillSummary(ws: ExcelJS.Worksheet, report: Report) {
  const m = report.meta;
  set(ws, 5, 2, metaText("client", m.client));
  set(ws, 6, 2, metaText("project", m.project));
  set(ws, 7, 2, metaText("location", m.location));
  set(ws, 9, 2, metaText("inspector", m.inspector));
  set(ws, 9, 9, metaText("date", m.date));

  const rows = summaryRows(report);
  rows.forEach((r, idx) => {
    const n = idx + 1;
    set(ws, ...xy(summaryCell(n, "no")), r.no);
    set(ws, ...xy(summaryCell(n, "zone")), r.zone);
    set(ws, ...xy(summaryCell(n, "desc")), r.desc);
    set(ws, ...xy(summaryCell(n, "cause")), r.cause);
    set(ws, ...xy(summaryCell(n, "status")), r.status);
    set(ws, ...xy(summaryCell(n, "fixer")), r.fixer);
    set(ws, ...xy(summaryCell(n, "notified")), r.notified);
    set(ws, ...xy(summaryCell(n, "due")), r.due);
    set(ws, ...xy(summaryCell(n, "note")), r.note);
  });
  for (let n = rows.length + 1; n <= 10; n++) {
    for (const f of ["no", "zone", "desc", "cause", "status", "fixer", "notified", "due", "note"] as const) {
      set(ws, ...xy(summaryCell(n, f)), null);
    }
  }
}

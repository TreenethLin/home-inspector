import * as ExcelJS from "exceljs";
import type { Report, RoomType } from "./types";
import { ROOM_SHEET, CATEGORIES } from "./constants";
import {
  BLOCKS_PER_SHEET,
  ITEMS_PER_BLOCK,
  headerCell,
  itemCell,
  summaryCell,
} from "./template-map";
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

// embedded photo size in pixels (photo cell ~ col C width, row height ~185pt). Tunable.
const PHOTO_EXT = { width: 250, height: 235 };

export async function fillTemplate(report: Report, template: ArrayBuffer): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(template);

  // per-sheet cursor of the next free block
  const cursor: Record<string, number> = {};
  (Object.keys(ROOM_SHEET) as RoomType[]).forEach((rt) => (cursor[rt] = 0));

  for (const zone of report.zones) {
    const sheetName = ROOM_SHEET[zone.roomType];
    const ws = wb.getWorksheet(sheetName);
    if (!ws) throw new Error(`sheet not found: ${sheetName}`);
    const b = cursor[zone.roomType];
    if (b >= BLOCKS_PER_SHEET) {
      throw new Error(`sheet full: ${sheetName} (max ${BLOCKS_PER_SHEET} zones)`);
    }
    cursor[zone.roomType] = b + 1;
    fillBlock(ws, b, report, zone);
  }

  // clear any blocks not used in every room sheet
  for (const rt of Object.keys(ROOM_SHEET) as RoomType[]) {
    clearRemaining(wb.getWorksheet(ROOM_SHEET[rt])!, cursor[rt]);
  }

  fillSummary(wb.getWorksheet("Summary 1st. (Form)")!, report);

  const out = await wb.xlsx.writeBuffer();
  const bytes = new Uint8Array(out as unknown as ArrayBuffer);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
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

  // categories: bold the selected ones (labels already in template)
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
        const buf =
          typeof Buffer !== "undefined" ? Buffer.from(it.photo) : (it.photo as unknown as Buffer);
        const id = ws.workbook.addImage({ buffer: buf, extension: it.photoType });
        ws.addImage(id, { tl: { col: pc - 1, row: pr - 1 }, ext: PHOTO_EXT, editAs: "oneCell" });
      }
    } else {
      // clear unused item row (template ships ● รอแก้ไข here)
      set(ws, nr, nc, null);
      set(ws, dr, dc, null);
      set(ws, sr, sc, null);
      set(ws, otr, otc, null);
    }
  }
}

function clearRemaining(ws: ExcelJS.Worksheet, fromBlock: number) {
  for (let b = fromBlock; b < BLOCKS_PER_SHEET; b++) {
    set(ws, ...xy(headerCell(b, "zone")), "ZONE :");
    for (let i = 0; i < ITEMS_PER_BLOCK; i++) {
      set(ws, ...xy(itemCell(b, i, "no")), null);
      set(ws, ...xy(itemCell(b, i, "desc")), null);
      set(ws, ...xy(itemCell(b, i, "status")), null);
      set(ws, ...xy(itemCell(b, i, "note")), null);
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
  // clear leftover numbered rows (template ships 1..10 with ● ผ่าน)
  for (let n = rows.length + 1; n <= 10; n++) {
    for (const f of [
      "no",
      "zone",
      "desc",
      "cause",
      "status",
      "fixer",
      "notified",
      "due",
      "note",
    ] as const) {
      set(ws, ...xy(summaryCell(n, f)), null);
    }
  }
}

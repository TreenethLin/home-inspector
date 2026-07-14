import { describe, it, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import ExcelJS from "exceljs";
import { fillTemplate } from "./excel";
import { newZone, newItem } from "./constants";
import type { Report } from "./types";

const _templateBuf = await readFile(join(process.cwd(), "public", "template.xlsx"));
const TEMPLATE: ArrayBuffer = _templateBuf.buffer.slice(_templateBuf.byteOffset, _templateBuf.byteOffset + _templateBuf.byteLength) as ArrayBuffer;

// minimal 1x1 red PNG (valid image bytes for addImage)
const PNG_1x1 = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="),
  (c) => c.charCodeAt(0),
).buffer;

const sample = (): Report => ({
  meta: {
    client: "คุณทดสอบ",
    project: "บ้าน 2 ชั้น",
    location: "กทม",
    inspector: "วศ. ตรวจ",
    date: "2026-07-14",
  },
  zones: [
    {
      ...newZone("bedroom"),
      name: "01) ห้องนอน-1",
      categories: ["ST", "EE"],
      items: [
        {
          ...newItem(),
          desc: "รอยร้าวผนัง",
          status: "● รอแก้ไข",
          note: "ตรวจโครงสร้าง",
          cause: "ฐานรองตัว",
          fixer: "ผู้รับเหมา",
          notified: "2026-07-14",
          due: "2026-07-20",
        },
        { ...newItem(), desc: "ไฟจาม", status: "● ผ่าน" },
      ],
    },
  ],
});

async function reopen(buf: ArrayBuffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  return wb.getWorksheet("Bedroom (Form)")!;
}

describe("fillTemplate", () => {
  it("writes meta + zone into block 0 header cells", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const ws = await reopen(out);
    expect(String(ws.getCell("B4").value)).toContain("คุณทดสอบ");
    expect(String(ws.getCell("B5").value)).toContain("บ้าน 2 ชั้น");
    expect(String(ws.getCell("E6").value)).toContain("01) ห้องนอน-1");
    expect(String(ws.getCell("B10").value)).toContain("วศ. ตรวจ");
  });

  it("writes item fields into the right rows", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const ws = await reopen(out);
    // item 0 (row 13)
    expect(ws.getCell("B13").value).toBe(1);
    expect(ws.getCell("D13").value).toBe("รอยร้าวผนัง");
    expect(ws.getCell("E13").value).toBe("● รอแก้ไข");
    expect(ws.getCell("F13").value).toBe("ตรวจโครงสร้าง");
    // item 1 (row 15) — a real item, NOT cleared
    expect(ws.getCell("B15").value).toBe(2);
    expect(ws.getCell("E15").value).toBe("● ผ่าน");
  });

  it("clears unused item rows in block 0 (rows beyond item count)", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const ws = await reopen(out);
    // sample has 2 items (rows 13, 15); rows 17/19/21 must be cleared
    for (const r of [17, 19, 21]) expect(ws.getCell(`E${r}`).value).toBe(null);
  });

  it("clears unused blocks (block 1 zone + statuses emptied)", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const ws = await reopen(out);
    // block 1 origin (row 2, col 9=I): zone cell L6, item-0 status cell L13
    expect(String(ws.getCell("L6").value ?? "")).not.toMatch(/ห้องนอน/);
    expect(ws.getCell("L13").value).toBe(null);
  });

  it("writes summary rows for non-pass items", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(out);
    const s = wb.getWorksheet("Summary 1st. (Form)")!;
    expect(s.getCell("B12").value).toBe(1);
    expect(s.getCell("C12").value).toBe("01) ห้องนอน-1");
    expect(s.getCell("D12").value).toBe("รอยร้าวผนัง");
    expect(s.getCell("E12").value).toBe("ฐานรองตัว");
    expect(s.getCell("F12").value).toBe("● รอแก้ไข");
  });

  it("embeds a photo image when an item has one", async () => {
    const rep = sample();
    rep.zones[0].items[0].photo = PNG_1x1;
    rep.zones[0].items[0].photoType = "png";
    const out = await fillTemplate(rep, TEMPLATE);
    const ws = await reopen(out);
    expect(ws.getImages().length).toBeGreaterThan(0);
  });
});

import { describe, it, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import ExcelJS from "exceljs";
import { fillTemplate } from "./excel";
import { newZone, newItem } from "./constants";
import type { Report } from "./types";

const _templateBuf = await readFile(join(process.cwd(), "public", "template.xlsx"));
const TEMPLATE: ArrayBuffer = _templateBuf.buffer.slice(_templateBuf.byteOffset, _templateBuf.byteOffset + _templateBuf.byteLength) as ArrayBuffer;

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

// Get first zone sheet (named after zone.name)
async function reopenZone(buf: ArrayBuffer, sheetName?: string) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  return sheetName ? wb.getWorksheet(sheetName)! : wb.worksheets[0];
}

describe("fillTemplate", () => {
  it("output has one sheet per zone + summary (non-pass items)", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(out);
    expect(wb.worksheets.length).toBe(2); // 1 zone + Summary
    expect(wb.worksheets[0].name).toBe("01) ห้องนอน-1");
    expect(wb.worksheets[1].name).toBe("Summary");
  });

  it("writes meta + zone into block 0 header cells", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const ws = await reopenZone(out);
    expect(String(ws.getCell("B4").value)).toContain("คุณทดสอบ");
    expect(String(ws.getCell("B5").value)).toContain("บ้าน 2 ชั้น");
    expect(String(ws.getCell("E6").value)).toContain("01) ห้องนอน-1");
    expect(String(ws.getCell("B10").value)).toContain("วศ. ตรวจ");
  });

  it("writes item fields into the right rows", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const ws = await reopenZone(out);
    expect(ws.getCell("B13").value).toBe(1);
    expect(ws.getCell("D13").value).toBe("รอยร้าวผนัง");
    expect(ws.getCell("E13").value).toBe("● รอแก้ไข");
    expect(ws.getCell("F13").value).toBe("ตรวจโครงสร้าง");
    expect(ws.getCell("B15").value).toBe(2);
    expect(ws.getCell("E15").value).toBe("● ผ่าน");
  });

  it("clears unused item rows in block 0 (rows beyond item count)", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const ws = await reopenZone(out);
    for (const r of [17, 19, 21]) expect(ws.getCell(`E${r}`).value).toBe(null);
  });

  it("no unused zones exported — one sheet per zone only", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(out);
    const zoneSheets = wb.worksheets.filter((s) => s.name !== "Summary");
    expect(zoneSheets).toHaveLength(1);
    expect(zoneSheets[0].name).toBe("01) ห้องนอน-1");
  });

  it("writes summary rows for non-pass items", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(out);
    const s = wb.getWorksheet("Summary")!;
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
    const ws = await reopenZone(out);
    expect(ws.getImages().length).toBeGreaterThan(0);
  });

  it("no summary sheet when all items pass", async () => {
    const rep = sample();
    rep.zones[0].items = [{ ...newItem(), desc: "ปกติ", status: "● ผ่าน" }];
    const out = await fillTemplate(rep, TEMPLATE);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(out);
    expect(wb.worksheets.length).toBe(1); // zone sheet only
  });
});

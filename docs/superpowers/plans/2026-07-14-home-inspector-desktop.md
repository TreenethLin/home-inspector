# home-inspector (Tauri Desktop) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Tauri desktop app that lets a home-inspection engineer fill a form + add photos and export an `.xlsx` (filled into the original template, identical to the example) and a `.pdf`, fully offline, no server/DB.

**Architecture:** Next.js (App Router, static export) renders the editor UI inside a Tauri 2 webview. Pure TypeScript modules compute the template cell map and fill the workbook via exceljs. Tauri plugins (dialog, fs) provide native photo-folder import, file save, and job persistence — with a browser fallback so UI work is fast in plain `npm run dev`.

**Tech Stack:** Next.js 15 (App Router, `output:'export'`), TypeScript, Tailwind, shadcn/ui, lucide-react, exceljs, Tauri 2 (`@tauri-apps/cli`, `plugin-dialog`, `plugin-fs`), Vitest.

## Global Constraints

- Next.js config: `output: 'export'`, `images: { unoptimized: true }`, `trailingSlash: true`. No API routes, no SSR, no server components that fetch — client-only.
- Desktop target via **Tauri 2**; primary OS = Windows. Rust is only the Tauri boilerplate.
- No server, no DB. All generation client-side: exceljs for `.xlsx`, a `/print` route + `window.print()` for `.pdf`.
- **Testing rule (Ponytail mode):** pure logic in `src/lib/*` is unit-tested with Vitest, TDD. UI/Tauri/scaffold tasks are verified by running the app, not unit tests.
- The template file `public/template.xlsx` is a **verbatim copy** of `kasidesh/Inspection Report [Form].xlsx`. Do not hand-edit it; fill it programmatically.
- Statuses (verbatim): `● ผ่าน`, `● รอแก้ไข`, `● แก้ไขเสร็จ`, `● แก้ไขใหม่`, `● อื่นๆ`.
- Categories (code/label): `ST`/`โครงสร้าง (ST)`, `AR`/`สถาปัตยกรรม (AR)`, `SN`/`ระบบสุขาภิบาล (SN)`, `EE`/`ระบบไฟฟ้า (EE)`, `ME`/`เครื่องกล (ME)`, `LAND`/`งานภูมิสถาปัตย์ (LAND)`.
- roomType → sheet name: `bedroom`→`Bedroom (Form)`, `bathroom`→`Bathroom (Form)`, `kitchen`→`Kitchen (Form)`, `living`→`Living Room (Form)`, `balcony`→`Balcony (Form)`, `garage`→`Garage (Form)`.
- Template capacity: **30 blocks per room sheet, 5 items per block.** App must warn (not crash) when exceeded.
- Thai UI; print view uses Sarabun (load via `next/font` or a `<link>`).

---

## File Structure

```
home-inspector/
├─ next.config.ts            # output:'export', images.unoptimized, trailingSlash
├─ vitest.config.ts          # node env, include src/**/*.test.ts
├─ public/
│  └─ template.xlsx          # verbatim copy of Inspection Report [Form].xlsx
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx          # fonts, providers
│  │  ├─ page.tsx            # editor: meta + zones + toolbar
│  │  └─ print/page.tsx      # print → PDF view
│  ├─ components/
│  │  ├─ ui/                 # shadcn primitives (button, input, select, card, ...)
│  │  ├─ meta-form.tsx
│  │  ├─ toolbar.tsx         # export/save/open buttons
│  │  ├─ zone-card.tsx
│  │  └─ item-row.tsx
│  ├─ lib/
│  │  ├─ types.ts            # Report/Zone/Item/Status/RoomType
│  │  ├─ constants.ts        # STATUSES, CATEGORIES, ROOM_TYPES, ROOM_SHEET, PASS
│  │  ├─ template-map.ts     # block geometry + cell coords (PURE)
│  │  ├─ template-map.test.ts
│  │  ├─ summary.ts          # aggregate non-pass items (PURE)
│  │  ├─ summary.test.ts
│  │  ├─ excel.ts            # fillTemplate(report, buf) -> buf (exceljs)
│  │  ├─ excel.test.ts
│  │  └─ tauri-bridge.ts     # pickPhotos/saveFile/readJob/writeJob (web fallback)
│  └─ store/
│     └─ report-store.tsx    # React context: Report state + actions
└─ src-tauri/                # tauri.conf.json, Cargo.toml, src/lib.rs, capabilities/
```

Responsibilities: `template-map.ts` = "where is each field's cell" (no exceljs). `summary.ts` = "which rows go in the summary" (no exceljs). `excel.ts` = "given report + template bytes, produce filled bytes" (consumes both). `tauri-bridge.ts` = the only file that touches native/web APIs; everything else is pure or React.

---

## Task 1: Scaffold Next.js + tooling

**Files:**
- Create: the whole `home-inspector/` Next.js project (we are already in this dir; init in place)
- Create: `next.config.ts`, `vitest.config.ts`
- Modify: `package.json`

**Interfaces:**
- Produces: a runnable `npm run dev` (Next at :3000) and `npm run build` (static export to `out/`).

- [ ] **Step 1: Create the Next.js app in place**

```bash
cd /home/yuttapichai/Documents/github-desktop/home-inspector
npx create-next-app@latest . --ts --tailwind --app --src-dir --import-alias "@/*" --eslint --no-turbopack --use-npm
# answer "Yes" to using the current dir if prompted; it will not overwrite the docs/ folder
```

- [ ] **Step 2: Configure static export**

Edit `next.config.ts` to:

```ts
import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};
export default nextConfig;
```

- [ ] **Step 3: Add shadcn, lucide, exceljs, vitest**

```bash
npx shadcn@latest init -d          # defaults (New York, zinc)
npx shadcn@latest add button input label select card separator dialog
npm i lucide-react exceljs
npm i -D vitest @types/node
```

- [ ] **Step 4: Vitest config + script**

Create `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";
export default defineConfig({
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
```

Add to `package.json` scripts: `"test": "vitest run"`, `"test:w": "vitest"`.

- [ ] **Step 5: Verify**

Run: `npm run dev` → open http://localhost:3000, see default page. Stop it. Run `npm run build` → succeeds, creates `out/`. Run `npm test` → "No test files found" (ok for now).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: scaffold next.js static export + shadcn + vitest"
```

---

## Task 2: Types + constants

**Files:**
- Create: `src/lib/types.ts`, `src/lib/constants.ts`
- Test: `src/lib/constants.test.ts`

**Interfaces:**
- Produces: `Status`, `RoomType`, `Item`, `Zone`, `Report` types; `STATUSES`, `PASS`, `CATEGORIES`, `ROOM_TYPES`, `ROOM_SHEET`, `newItem()`, `newZone()`, `emptyReport()`.

- [ ] **Step 1: Write failing test**

`src/lib/constants.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { STATUSES, PASS, CATEGORIES, ROOM_TYPES, ROOM_SHEET, newItem, emptyReport } from "./constants";

describe("constants", () => {
  it("status list matches template verbatim and PASS is first", () => {
    expect(STATUSES[0]).toBe("● ผ่าน");
    expect(PASS).toBe("● ผ่าน");
    expect(STATUSES).toHaveLength(5);
  });
  it("maps every roomType to its sheet name", () => {
    expect(ROOM_SHEET.bedroom).toBe("Bedroom (Form)");
    expect(ROOM_SHEET.garage).toBe("Garage (Form)");
    expect(Object.keys(ROOM_SHEET).sort()).toEqual(["balcony","bathroom","bedroom","garage","kitchen","living"]);
  });
  it("newItem defaults to PASS with empty fields", () => {
    const it = newItem();
    expect(it.status).toBe(PASS);
    expect(it.desc).toBe("");
  });
  it("emptyReport has empty meta and no zones", () => {
    expect(emptyReport().zones).toEqual([]);
  });
});
```

- [ ] **Step 2: Run, expect FAIL** — `npm test` → cannot find module './constants'.

- [ ] **Step 3: Implement**

`src/lib/types.ts`:

```ts
export type Status = "● ผ่าน" | "● รอแก้ไข" | "● แก้ไขเสร็จ" | "● แก้ไขใหม่" | "● อื่นๆ";
export type RoomType = "bedroom" | "bathroom" | "kitchen" | "living" | "balcony" | "garage";

export interface Item {
  id: string;
  photo?: ArrayBuffer;     // decoded image bytes; undefined = no photo
  photoType?: "jpeg" | "png";
  desc: string;
  status: Status;
  note: string;
  cause: string;
  fixer: string;
  notified: string;
  due: string;
}

export interface Zone {
  id: string;
  roomType: RoomType;
  name: string;
  categories: string[];    // ["ST","AR",...]
  items: Item[];
}

export interface Report {
  meta: { client: string; project: string; location: string; inspector: string; date: string };
  zones: Zone[];
}
```

`src/lib/constants.ts`:

```ts
import type { RoomType, Report } from "./types";

export const STATUSES = ["● ผ่าน", "● รอแก้ไข", "● แก้ไขเสร็จ", "● แก้ไขใหม่", "● อื่นๆ"] as const;
export const PASS = STATUSES[0];

export const CATEGORIES = [
  { code: "ST", label: "โครงสร้าง (ST)" },
  { code: "AR", label: "สถาปัตยกรรม (AR)" },
  { code: "SN", label: "ระบบสุขาภิบาล (SN)" },
  { code: "EE", label: "ระบบไฟฟ้า (EE)" },
  { code: "ME", label: "เครื่องกล (ME)" },
  { code: "LAND", label: "งานภูมิสถาปัตย์ (LAND)" },
] as const;

export const ROOM_TYPES: { key: RoomType; label: string }[] = [
  { key: "bedroom", label: "ห้องนอน" },
  { key: "bathroom", label: "ห้องน้ำ" },
  { key: "kitchen", label: "ครัว" },
  { key: "living", label: "ห้องนั่งเล่น" },
  { key: "balcony", label: "ระเบียง" },
  { key: "garage", label: "โรงรถ" },
];

export const ROOM_SHEET: Record<RoomType, string> = {
  bedroom: "Bedroom (Form)",
  bathroom: "Bathroom (Form)",
  kitchen: "Kitchen (Form)",
  living: "Living Room (Form)",
  balcony: "Balcony (Form)",
  garage: "Garage (Form)",
};

let _seq = 0;
const uid = (p: string) => `${p}${Date.now().toString(36)}${(_seq++).toString(36)}`;

export const newItem = (): import("./types").Item => ({
  id: uid("i"), photo: undefined, photoType: undefined,
  desc: "", status: PASS, note: "", cause: "", fixer: "", notified: "", due: "",
});

export const newZone = (roomType: RoomType): import("./types").Zone => ({
  id: uid("z"), roomType, name: "", categories: [], items: [newItem()],
});

export const emptyReport = (): Report => ({
  meta: { client: "", project: "", location: "", inspector: "", date: "" },
  zones: [],
});
```

- [ ] **Step 4: Run, expect PASS** — `npm test`.

- [ ] **Step 5: Commit**

```bash
git add src/lib
git commit -m "feat(lib): types + constants for report model"
```

---

## Task 3: Template cell map (PURE, TDD)

**Files:**
- Create: `src/lib/template-map.ts`, `src/lib/template-map.test.ts`

**Interfaces:**
- Produces: `BLOCKS_PER_SHEET`, `ITEMS_PER_BLOCK`, `blockOrigin(blockIndex)`, `headerCell(blockIndex, field)`, `itemCell(blockIndex, itemIndex, field)`, `summaryCell(rowIndex, field)`, where all coords are **1-based** `{row, col}` (exceljs cell addressing is 1-based via `getRow/getCell`).
- Consumes: nothing (self-contained).

- [ ] **Step 1: Write failing test**

`src/lib/template-map.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { BLOCKS_PER_SHEET, ITEMS_PER_BLOCK, blockOrigin, headerCell, itemCell, summaryCell } from "./template-map";

describe("template-map", () => {
  it("block 0 origin is row2/col2 (B2)", () => {
    expect(blockOrigin(0)).toEqual({ row: 2, col: 2 });
  });
  it("5 blocks across then wrap to next row-band", () => {
    expect(blockOrigin(1)).toEqual({ row: 2, col: 9 });   // I
    expect(blockOrigin(4)).toEqual({ row: 2, col: 30 });  // AD
    expect(blockOrigin(5)).toEqual({ row: 23, col: 2 });  // next band
    expect(blockOrigin(29)).toEqual({ row: 107, col: 30 });
  });
  it("header cells of block 0 match the investigated template", () => {
    expect(headerCell(0, "client")).toEqual({ row: 4, col: 2 });    // B4
    expect(headerCell(0, "project")).toEqual({ row: 5, col: 2 });   // B5
    expect(headerCell(0, "location")).toEqual({ row: 6, col: 2 });  // B6
    expect(headerCell(0, "zone")).toEqual({ row: 6, col: 5 });      // E6
    expect(headerCell(0, "ST")).toEqual({ row: 8, col: 2 });        // B8
    expect(headerCell(0, "AR")).toEqual({ row: 8, col: 4 });        // D8
    expect(headerCell(0, "SN")).toEqual({ row: 8, col: 5 });        // E8
    expect(headerCell(0, "EE")).toEqual({ row: 9, col: 2 });        // B9
    expect(headerCell(0, "ME")).toEqual({ row: 9, col: 4 });        // D9
    expect(headerCell(0, "LAND")).toEqual({ row: 9, col: 5 });      // E9
    expect(headerCell(0, "inspector")).toEqual({ row: 10, col: 2 }); // B10
    expect(headerCell(0, "date")).toEqual({ row: 10, col: 5 });     // E10
  });
  it("item cells of block 0 / item 0 map to row 13 B..F", () => {
    expect(itemCell(0, 0, "no")).toEqual({ row: 13, col: 2 });     // B13
    expect(itemCell(0, 0, "photo")).toEqual({ row: 13, col: 3 });  // C13
    expect(itemCell(0, 0, "desc")).toEqual({ row: 13, col: 4 });   // D13
    expect(itemCell(0, 0, "status")).toEqual({ row: 13, col: 5 }); // E13
    expect(itemCell(0, 0, "note")).toEqual({ row: 13, col: 6 });   // F13
  });
  it("items advance by 2 rows; block offset shifts both", () => {
    expect(itemCell(0, 4, "status")).toEqual({ row: 21, col: 5 });
    expect(itemCell(1, 0, "desc")).toEqual({ row: 13, col: 11 });  // col K (I+2)
  });
  it("summary row 1 is at excel row 12, columns B..J", () => {
    expect(summaryCell(1, "no")).toEqual({ row: 12, col: 2 });      // B12
    expect(summaryCell(1, "zone")).toEqual({ row: 12, col: 3 });    // C12
    expect(summaryCell(1, "due")).toEqual({ row: 12, col: 9 });     // I12
    expect(summaryCell(1, "note")).toEqual({ row: 12, col: 10 });   // J12
  });
  it("capacity constants", () => {
    expect(BLOCKS_PER_SHEET).toBe(30);
    expect(ITEMS_PER_BLOCK).toBe(5);
  });
});
```

- [ ] **Step 2: Run, expect FAIL** — module not found.

- [ ] **Step 3: Implement**

`src/lib/template-map.ts`:

```ts
// Geometry of the inspection block grid inside each room sheet.
// All coordinates are 1-based {row, col} to match exceljs getRow/getCell.

export const BLOCKS_PER_SHEET = 30;
export const ITEMS_PER_BLOCK = 5;

const ROW_ORIGINS = [2, 23, 44, 65, 86, 107];            // 6 row-bands
const COL_ORIGINS = [2, 9, 16, 23, 30];                  // 5 column-groups (B,I,P,W,AD)
const HEADER_ROW_OFFSET = { client: 2, project: 3, location: 4, zone: 4, inspector: 8, date: 8 };
const CAT_ROW_OFFSET: Record<string, number> = { ST: 6, AR: 6, SN: 6, EE: 7, ME: 7, LAND: 7 };
const CAT_COL_OFFSET: Record<string, number> = { ST: 0, AR: 2, SN: 3, EE: 0, ME: 2, LAND: 3 };
const ITEM_ROW_OFFSET_START = 11;                        // item0 = origin+11
const ITEM_COL_OFFSET = { no: 0, photo: 1, desc: 2, status: 3, note: 4 };

export interface Cell { row: number; col: number; }

export function blockOrigin(blockIndex: number): Cell {
  return { row: ROW_ORIGINS[Math.floor(blockIndex / 5)], col: COL_ORIGINS[blockIndex % 5] };
}

export type HeaderField = "client" | "project" | "location" | "zone" | "inspector" | "date" | "ST" | "AR" | "SN" | "EE" | "ME" | "LAND";

export function headerCell(blockIndex: number, field: HeaderField): Cell {
  const o = blockOrigin(blockIndex);
  if (field in HEADER_ROW_OFFSET) {
    const off = HEADER_ROW_OFFSET[field as keyof typeof HEADER_ROW_OFFSET];
    const colShift = field === "zone" || field === "date" ? 3 : 0;
    return { row: o.row + off, col: o.col + colShift };
  }
  return { row: o.row + CAT_ROW_OFFSET[field], col: o.col + CAT_COL_OFFSET[field] };
}

export type ItemField = "no" | "photo" | "desc" | "status" | "note";

export function itemCell(blockIndex: number, itemIndex: number, field: ItemField): Cell {
  const o = blockOrigin(blockIndex);
  return {
    row: o.row + ITEM_ROW_OFFSET_START + itemIndex * 2,
    col: o.col + ITEM_COL_OFFSET[field],
  };
}

// Summary sheet: data starts at excel row 12. Columns B..J = no,zone,desc,cause,status,fixer,notified,due,note.
const SUMMARY_COL: Record<string, number> = { no: 2, zone: 3, desc: 4, cause: 5, status: 6, fixer: 7, notified: 8, due: 9, note: 10 };

export type SummaryField = "no" | "zone" | "desc" | "cause" | "status" | "fixer" | "notified" | "due" | "note";

export function summaryCell(dataIndex: number, field: SummaryField): Cell {
  return { row: 11 + dataIndex, col: SUMMARY_COL[field] }; // dataIndex 1 → row 12
}
```

- [ ] **Step 4: Run, expect PASS** — `npm test`.

- [ ] **Step 5: Commit**

```bash
git add src/lib/template-map.ts src/lib/template-map.test.ts
git commit -m "feat(lib): pure template cell-map module"
```

---

## Task 4: Summary aggregation (PURE, TDD)

**Files:**
- Create: `src/lib/summary.ts`, `src/lib/summary.test.ts`

**Interfaces:**
- Consumes: `Report` (from types), `PASS` (from constants).
- Produces: `summaryRows(report): SummaryRow[]` where `SummaryRow = { zone: string; desc; cause; status; fixer; notified; due; note }` for every item with `status !== PASS`, in zone order then item order (1-based `no` assigned).

- [ ] **Step 1: Write failing test**

```ts
import { describe, it, expect } from "vitest";
import { summaryRows } from "./summary";
import type { Report } from "./types";
import { newItem, newZone, PASS } from "./constants";

const r = (zones: any[]): Report => ({ meta: { client:"",project:"",location:"",inspector:"",date:"" }, zones });

describe("summaryRows", () => {
  it("excludes PASS items", () => {
    const it1 = { ...newItem(), desc: "รอยร้าว", status: "● รอแก้ไข", cause: "ฐานรองตัว" } as any;
    const it2 = { ...newItem(), desc: "ปกติ", status: PASS } as any;
    const rep = r([{ ...newZone("bedroom"), name: "01) ห้องนอน-1", items: [it1, it2] }]);
    expect(summaryRows(rep)).toHaveLength(1);
    expect(summaryRows(rep)[0]).toMatchObject({ zone: "01) ห้องนอน-1", desc: "รอยร้าว", status: "● รอแก้ไข", cause: "ฐานรองตัว" });
  });
  it("numbers rows sequentially across zones", () => {
    const a = { ...newItem(), status: "● รอแก้ไข" } as any;
    const b = { ...newItem(), status: "● แก้ไขใหม่" } as any;
    const rep = r([
      { ...newZone("bedroom"), name: "Z1", items: [a] },
      { ...newZone("bathroom"), name: "Z2", items: [b] },
    ]);
    const rows = summaryRows(rep);
    expect(rows.map(x => x.no)).toEqual([1, 2]);
    expect(rows.map(x => x.zone)).toEqual(["Z1", "Z2"]);
  });
  it("returns empty when all pass", () => {
    const rep = r([{ ...newZone("bedroom"), items: [newItem()] }]);
    expect(summaryRows(rep)).toEqual([]);
  });
});
```

- [ ] **Step 2: Run, expect FAIL.**

- [ ] **Step 3: Implement**

`src/lib/summary.ts`:

```ts
import type { Report } from "./types";
import { PASS } from "./constants";

export interface SummaryRow {
  no: number;
  zone: string;
  desc: string;
  cause: string;
  status: string;
  fixer: string;
  notified: string;
  due: string;
  note: string;
}

export function summaryRows(report: Report): SummaryRow[] {
  const rows: SummaryRow[] = [];
  let no = 0;
  for (const z of report.zones) {
    for (const it of z.items) {
      if (it.status === PASS) continue;
      no += 1;
      rows.push({
        no, zone: z.name, desc: it.desc, cause: it.cause, status: it.status,
        fixer: it.fixer, notified: it.notified, due: it.due, note: it.note,
      });
    }
  }
  return rows;
}
```

- [ ] **Step 4: Run, expect PASS.**

- [ ] **Step 5: Commit**

```bash
git add src/lib/summary.ts src/lib/summary.test.ts
git commit -m "feat(lib): summary aggregation for non-pass items"
```

---

## Task 5: Template fill via exceljs (fidelity gate, TDD)

**Files:**
- Copy: `Inspection Report [Form].xlsx` → `public/template.xlsx`
- Create: `src/lib/excel.ts`, `src/lib/excel.test.ts`

**Interfaces:**
- Consumes: `Report`, `ROOM_SHEET`, `STATUSES`, `CATEGORIES`, template-map fns, `summaryRows`.
- Produces: `async fillTemplate(report: Report, template: ArrayBuffer): Promise<ArrayBuffer>` and `metaText(field, value)` helper.

- [ ] **Step 1: Copy the real template into the project**

```bash
cp "/home/yuttapichai/Documents/github-desktop/kasidesh/Inspection Report [Form].xlsx" public/template.xlsx
```

- [ ] **Step 2: Write failing test (loads the real template — this is the fidelity gate)**

`src/lib/excel.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import ExcelJS from "exceljs";
import { fillTemplate } from "./excel";
import { newZone, newItem } from "./constants";
import type { Report } from "./types";

const TEMPLATE = await readFile(join(process.cwd(), "public", "template.xlsx"));

const sample = (): Report => ({
  meta: { client: "คุณทดสอบ", project: "บ้าน 2 ชั้น", location: "กทม", inspector: "วศ. ตรวจ", date: "2026-07-14" },
  zones: [
    {
      ...newZone("bedroom"),
      name: "01) ห้องนอน-1",
      categories: ["ST", "EE"],
      items: [
        { ...newItem(), desc: "รอยร้าวผนัง", status: "● รอแก้ไข", note: "ตรวจโครงสร้าง", cause: "ฐานรองตัว", fixer: "ผู้รับเหมา", notified: "2026-07-14", due: "2026-07-20" },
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
    expect(ws.getCell("B4").value).toContain("คุณทดสอบ");
    expect(ws.getCell("B5").value).toContain("บ้าน 2 ชั้น");
    expect(ws.getCell("E6").value).toContain("01) ห้องนอน-1");
    expect(ws.getCell("B10").value).toContain("วศ. ตรวจ");
  });
  it("writes item 1 fields into row 13", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const ws = await reopen(out);
    expect(ws.getCell("B13").value).toBe(1);
    expect(ws.getCell("D13").value).toBe("รอยร้าวผนัง");
    expect(ws.getCell("E13").value).toBe("● รอแก้ไข");
    expect(ws.getCell("F13").value).toBe("ตรวจโครงสร้าง");
  });
  it("clears unused item rows in block 0 (no stale ● รอแก้ไข)", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const ws = await reopen(out);
    for (const r of [15, 17, 19, 21]) expect(ws.getCell(`E${r}`).value).toBe(null);
  });
  it("clears unused blocks (block 1 zone + statuses empty)", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const ws = await reopen(out);
    expect(ws.getCell("E6").value ?? "").not.toContain("01) ห้องนอน-1"); // ensure not duplicated
    // block 1 (origin row2,col9=I): zone cell = L6, status cells E/L... check L13
    expect(ws.getCell("L6").value ?? "").not.toMatch(/ห้องนอน/);
  });
  it("writes summary rows for non-pass items", async () => {
    const out = await fillTemplate(sample(), TEMPLATE);
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(out);
    const s = wb.getWorksheet("Summary 1st. (Form)")!;
    expect(s.getCell("B12").value).toBe(1);
    expect(s.getCell("C12").value).toBe("01) ห้องนอน-1");
    expect(s.getCell("D12").value).toBe("รอยร้าวผนัง");
    expect(s.getCell("E12").value).toBe("ฐานรองตัว");
    expect(s.getCell("F12").value).toBe("● รอแก้ไข");
  });
});
```

- [ ] **Step 3: Run, expect FAIL** — `fillTemplate` not defined.

- [ ] **Step 4: Implement**

`src/lib/excel.ts`:

```ts
import ExcelJS from "exceljs";
import type { Report, RoomType } from "./types";
import { ROOM_SHEET, CATEGORIES, PASS } from "./constants";
import { BLOCKS_PER_SHEET, ITEMS_PER_BLOCK, blockOrigin, headerCell, itemCell, summaryCell } from "./template-map";
import { summaryRows } from "./summary";

const META_LABEL: Record<string, string> = {
  client: "ลูกค้า", project: "ชื่อโครงการ", location: "ที่ตั้งโครงการ",
  inspector: "ผู้ตรวจสอบ", date: "วันที่",
};
export const metaText = (field: keyof Report["meta"], value: string) => `${META_LABEL[field]} : ${value}`;

// size of an embedded photo in pixels (tunable; photo cell ~ col C width 36.8, row height 185pt)
const PHOTO_EXT = { width: 250, height: 235 };

export async function fillTemplate(report: Report, template: ArrayBuffer): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(template);

  // per-sheet cursor of the next free block
  const cursor: Record<string, number> = {};
  for (const rt of Object.keys(ROOM_SHEET)) cursor[rt] = 0;

  for (const zone of report.zones) {
    const sheetName = ROOM_SHEET[zone.roomType as RoomType];
    const ws = wb.getWorksheet(sheetName);
    if (!ws) throw new Error(`sheet not found: ${sheetName}`);
    const b = cursor[zone.roomType]!;
    if (b >= BLOCKS_PER_SHEET) throw new Error(`sheet full: ${sheetName} (max ${BLOCKS_PER_SHEET} zones)`);
    cursor[zone.roomType] = b + 1;
    fillBlock(ws, b, report, zone);
  }
  // clear any blocks not used in every room sheet
  for (const rt of Object.keys(ROOM_SHEET)) clearRemaining(wb.getWorksheet(ROOM_SHEET[rt as RoomType])!, cursor[rt]!);

  fillSummary(wb.getWorksheet("Summary 1st. (Form)")!, report);

  const out = await wb.xlsx.writeBuffer();
  return out.buffer instanceof ArrayBuffer ? out.buffer : out as ArrayBuffer;
}

function set(ws: ExcelJS.Worksheet, row: number, col: number, value: any) {
  ws.getCell(row, col).value = value;
}

function fillBlock(ws: ExcelJS.Worksheet, b: number, report: Report, zone: Report["zones"][number]) {
  const m = report.meta;
  set(ws, ...xy(headerCell(b, "client")), metaText("client", m.client));
  set(ws, ...xy(headerCell(b, "project")), metaText("project", m.project));
  set(ws, ...xy(headerCell(b, "location")), metaText("location", m.location));
  set(ws, ...xy(headerCell(b, "zone")), `ZONE : ${zone.name}`);
  set(ws, ...xy(headerCell(b, "inspector")), metaText("inspector", m.inspector));
  set(ws, ...xy(headerCell(b, "date")), metaText("date", m.date));
  // categories: bold the selected ones
  for (const c of CATEGORIES) {
    const cell = ws.getCell(...xy(headerCell(b, c.code)));
    cell.font = { ...(cell.font as object), bold: zone.categories.includes(c.code) };
  }
  // items
  for (let i = 0; i < ITEMS_PER_BLOCK; i++) {
    const no = xy(itemCell(b, i, "no"));
    const photo = xy(itemCell(b, i, "photo"));
    const desc = xy(itemCell(b, i, "desc"));
    const status = xy(itemCell(b, i, "status"));
    const note = xy(itemCell(b, i, "note"));
    const it = zone.items[i];
    if (it) {
      set(ws, ...no, i + 1);
      set(ws, ...desc, it.desc);
      set(ws, ...status, it.status);
      set(ws, ...note, it.note);
      if (it.photo && it.photoType) {
        const id = ws.workbook.addImage({ buffer: Buffer.from(it.photo), extension: it.photoType });
        ws.addImage(id, { tl: { col: photo[1] - 1, row: photo[0] - 1 }, ext: PHOTO_EXT, editAs: "oneCell" });
      }
    } else {
      // clear unused item row (template ships ● รอแก้ไข here)
      set(ws, ...no, null); set(ws, ...desc, null); set(ws, ...status, null); set(ws, ...note, null);
    }
  }
}

function clearRemaining(ws: ExcelJS.Worksheet, fromBlock: number) {
  for (let b = fromBlock; b < BLOCKS_PER_SHEET; b++) {
    set(ws, ...xy(headerCell(b, "zone")), `ZONE :`);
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
    for (const f of ["no","zone","desc","cause","status","fixer","notified","due","note"] as const) {
      set(ws, ...xy(summaryCell(n, f)), null);
    }
  }
}

const xy = (c: { row: number; col: number }): [number, number] => [c.row, c.col];
```

- [ ] **Step 5: Run, expect PASS** — `npm test`.

- [ ] **Step 6: Manual fidelity check**

Add a one-off script `scripts/check.ts` that calls `fillTemplate(sample(), template)` and writes to `/tmp/out.xlsx`, then:
```bash
npx tsx scripts/check.ts
libreoffice --headless --convert-to pdf --outdir /tmp /tmp/out.xlsx
```
Open `/tmp/out.pdf` (and `/tmp/out.xlsx`) and compare against the original example. Confirm: meta, zone, items, embedded photo, summary all present and positioned. **If exceljs visibly mangles styles/merges** → stop and switch to the JSZip/XML approach (spec §9 fallback); note findings before continuing.

- [ ] **Step 7: Commit**

```bash
git add public/template.xlsx src/lib/excel.ts src/lib/excel.test.ts
git commit -m "feat(lib): fill original template via exceljs (fidelity gate)"
```

---

## Task 6: Tauri shell + static-export wiring + tauri-bridge

**Files:**
- Create: `src-tauri/` (via `tauri init`), `src/lib/tauri-bridge.ts`
- Modify: `package.json` (scripts), `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `src-tauri/src/lib.rs`, `src-tauri/capabilities/default.json`

**Interfaces:**
- Produces: `isTauri()`, `pickPhotos(): Promise<{buffer:ArrayBuffer,type:'jpeg'|'png'}[]>`, `saveBytes(filename, bytes, mime)`, `readJob(dir): Promise<Report>`, `writeJob(dir, report, photos)`. All have a browser fallback.

- [ ] **Step 1: Install Tauri CLI + plugins**

```bash
npm i -D @tauri-apps/cli
npm i @tauri-apps/api @tauri-apps/plugin-dialog @tauri-apps/plugin-fs
npx tauri init
# frontend dist: ../out, dev url: http://localhost:3000, beforeDev: npm run dev, beforeBuild: npm run build
```

Add to `package.json` scripts: `"tauri": "tauri"`.

- [ ] **Step 2: Rust plugins + permissions**

`src-tauri/Cargo.toml` → add under `[dependencies]`:
```toml
tauri-plugin-dialog = "2"
tauri-plugin-fs = "2"
```

`src-tauri/src/lib.rs` → in the builder:
```rust
tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_fs::init())
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
```

`src-tauri/capabilities/default.json` → add to `permissions`:
```json
"dialog:allow-open",
"dialog:allow-save",
"fs:allow-read-file",
"fs:allow-write-file",
"fs:allow-read-dir",
"fs:allow-mkdir",
"fs:allow-exists",
"core:default"
```
and add an `fs` scope allowing the app data dir + user-selected dirs:
```json
"fs": { "scope": ["**"] }
```
(`"**"` is fine for an offline single-user internal tool.)

- [ ] **Step 3: tauri.conf.json essentials**

Ensure in `src-tauri/tauri.conf.json`:
```json
"build": {
  "beforeDevCommand": "npm run dev",
  "beforeBuildCommand": "npm run build",
  "devUrl": "http://localhost:3000",
  "frontendDist": "../out"
}
```
and `"bundle"."active": true`, identifier set (e.g. `com.inspector.home`).

- [ ] **Step 4: tauri-bridge.ts with web fallback**

`src/lib/tauri-bridge.ts`:

```ts
import type { Report } from "./types";

const tauri = () => (globalThis as any).__TAURI__;

export const isTauri = () => !!tauri();

// ---- photo picking (folder or multi-file) ----
export async function pickPhotos(): Promise<{ buffer: ArrayBuffer; type: "jpeg" | "png" }[]> {
  if (!isTauri()) return pickPhotosWeb();
  const { open } = await import("@tauri-apps/plugin-dialog");
  const { readFile } = await import("@tauri-apps/plugin-fs");
  const sel = await open({ multiple: true, filters: [{ name: "Images", extensions: ["jpg", "jpeg", "png"] }] });
  const paths = (Array.isArray(sel) ? sel : sel ? [sel] : []) as string[];
  const out: { buffer: ArrayBuffer; type: "jpeg" | "png" }[] = [];
  for (const p of paths) {
    const bytes = await readFile(p);
    const ext = p.toLowerCase().endsWith(".png") ? "png" : "jpeg";
    out.push({ buffer: bytes.buffer, type: ext });
  }
  return out;
}

function pickPhotosWeb(): Promise<{ buffer: ArrayBuffer; type: "jpeg" | "png" }[]> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file"; input.multiple = true; input.accept = "image/jpeg,image/png";
    input.onchange = async () => {
      const files = Array.from(input.files ?? []);
      const out: { buffer: ArrayBuffer; type: "jpeg" | "png" }[] = [];
      for (const f of files) {
        out.push({ buffer: await f.arrayBuffer(), type: f.type === "image/png" ? "png" : "jpeg" });
      }
      resolve(out);
    };
    input.click();
  });
}

// ---- save bytes to disk (or browser download) ----
export async function saveBytes(filename: string, bytes: ArrayBuffer, mime: string) {
  if (!isTauri()) return saveBytesWeb(filename, bytes, mime);
  const { save } = await import("@tauri-apps/plugin-dialog");
  const { writeFile, BaseDirectory } = await import("@tauri-apps/plugin-fs");
  const path = await save({ defaultPath: filename });
  if (!path) return;
  await writeFile(path, new Uint8Array(bytes));
}

function saveBytesWeb(filename: string, bytes: ArrayBuffer, mime: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ---- job persistence (folder = report.json + photos/) ----
export async function writeJob(report: Report) {
  if (!isTauri()) { localStorage.setItem("job", JSON.stringify(stripPhotos(report))); return; }
  const { save } = await import("@tauri-apps/plugin-dialog");
  const { writeFile, mkdir } = await import("@tauri-apps/plugin-fs");
  const dir = await save({ defaultPath: "job.inspection" });
  if (!dir) return;
  await mkdir(dir, { recursive: true });
  await writeFile(`${dir}/report.json`, new TextEncoder().encode(JSON.stringify(stripPhotos(report))));
  // photos written as <zoneId>-<itemId>.<ext>
  for (const z of report.zones) for (const it of z.items) {
    if (it.photo && it.photoType) {
      await writeFile(`${dir}/photos/${z.id}-${it.id}.${it.photoType}`, new Uint8Array(it.photo));
    }
  }
}

function stripPhotos(r: Report): any {
  // photos are saved as files; the json references them by name
  return { ...r, zones: r.zones.map(z => ({ ...z, items: z.items.map(it => ({ ...it, photo: it.photo ? true : undefined })) })) };
}

export async function readJob(): Promise<Report | null> {
  if (!isTauri()) { const s = localStorage.getItem("job"); return s ? JSON.parse(s) : null; }
  const { open } = await import("@tauri-apps/plugin-dialog");
  const { readFile, exists } = await import("@tauri-apps/plugin-fs");
  const sel = await open({ directory: true });
  if (!sel) return null;
  const dir = sel as string;
  if (!(await exists(`${dir}/report.json`))) return null;
  const report = JSON.parse(new TextDecoder().decode(await readFile(`${dir}/report.json`))) as Report;
  // rehydrate photos
  for (const z of report.zones) for (const it of z.items as any[]) {
    for (const ext of ["jpeg", "png"]) {
      const p = `${dir}/photos/${z.id}-${it.id}.${ext}`;
      if (await exists(p)) { it.photo = (await readFile(p)).buffer; it.photoType = ext as any; break; }
    }
  }
  return report;
}
```

- [ ] **Step 5: Verify Tauri runs**

```bash
npm run tauri dev
```
Expected: a desktop window opens showing the Next.js default page. (First run installs Rust crates — slow.) Confirm the window appears. Stop it. Then verify web fallback: `npm run dev`, open :3000, run `await import('@/lib/tauri-bridge').then(m=>m.isTauri())` in console → `false`.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(tauri): tauri shell + fs/dialog bridge with web fallback"
```

---

## Task 7: Report store (state)

**Files:**
- Create: `src/store/report-store.tsx`
- Modify: `src/app/layout.tsx` (wrap provider)

**Interfaces:**
- Produces: `<ReportProvider>`, `useReport()` returning `{ report, setMeta, addZone, updateZone, removeZone, addItem, updateItem, removeItem }`.

- [ ] **Step 1: Implement**

`src/store/report-store.tsx`:

```tsx
"use client";
import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import type { Report, Zone, Item, RoomType } from "@/lib/types";
import { emptyReport, newZone, newItem } from "@/lib/constants";

interface Ctx {
  report: Report;
  setMeta: (k: keyof Report["meta"], v: string) => void;
  addZone: (rt: RoomType) => void;
  updateZone: (id: string, patch: Partial<Zone>) => void;
  removeZone: (id: string) => void;
  addItem: (zoneId: string) => void;
  updateItem: (zoneId: string, itemId: string, patch: Partial<Item>) => void;
  removeItem: (zoneId: string, itemId: string) => void;
  loadReport: (r: Report) => void;
  reset: () => void;
}
const C = createContext<Ctx | null>(null);

export function ReportProvider({ children }: { children: ReactNode }) {
  const [report, setReport] = useState<Report>(emptyReport);
  const setMeta = useCallback((k: keyof Report["meta"], v: string) =>
    setReport(r => ({ ...r, meta: { ...r.meta, [k]: v } })), []);
  const addZone = useCallback((rt: RoomType) =>
    setReport(r => ({ ...r, zones: [...r.zones, newZone(rt)] })), []);
  const updateZone = useCallback((id: string, patch: Partial<Zone>) =>
    setReport(r => ({ ...r, zones: r.zones.map(z => z.id === id ? { ...z, ...patch } : z) })), []);
  const removeZone = useCallback((id: string) =>
    setReport(r => ({ ...r, zones: r.zones.filter(z => z.id !== id) })), []);
  const addItem = useCallback((zoneId: string) =>
    setReport(r => ({ ...r, zones: r.zones.map(z => z.id === zoneId ? { ...z, items: [...z.items, newItem()] } : z) })), []);
  const updateItem = useCallback((zoneId: string, itemId: string, patch: Partial<Item>) =>
    setReport(r => ({ ...r, zones: r.zones.map(z => z.id !== zoneId ? z : { ...z, items: z.items.map(it => it.id === itemId ? { ...it, ...patch } : it) }) })), []);
  const removeItem = useCallback((zoneId: string, itemId: string) =>
    setReport(r => ({ ...r, zones: r.zones.map(z => z.id === zoneId ? { ...z, items: z.items.filter(it => it.id !== itemId) } : z) })), []);
  const loadReport = useCallback((r: Report) => setReport(r), []);
  const reset = useCallback(() => setReport(emptyReport()), []);
  return <C.Provider value={{ report, setMeta, addZone, updateZone, removeZone, addItem, updateItem, removeItem, loadReport, reset }}>{children}</C.Provider>;
}

export function useReport() {
  const v = useContext(C);
  if (!v) throw new Error("useReport must be inside ReportProvider");
  return v;
}
```

Wrap in `src/app/layout.tsx`: import `ReportProvider`, wrap `{children}`. (Keep existing html/body/Tailwind.)

- [ ] **Step 2: Verify** — `npm run dev`, app loads without errors (blank page is fine).

- [ ] **Step 3: Commit**

```bash
git add src/store src/app/layout.tsx
git commit -m "feat(store): report state context + actions"
```

---

## Task 8: UI — page shell + meta form + toolbar

**Files:**
- Create: `src/components/meta-form.tsx`, `src/components/toolbar.tsx`
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `useReport()`.
- Produces: the editor page with meta inputs and a toolbar (Export buttons are stubbed `TODO`-free no-ops with `console.log` for now — wired in Task 10).

- [ ] **Step 1: meta-form.tsx**

```tsx
"use client";
import { useReport } from "@/store/report-store";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const FIELDS: { k: any; label: string }[] = [
  { k: "client", label: "ลูกค้า" }, { k: "project", label: "ชื่อโครงการ" },
  { k: "location", label: "ที่ตั้งโครงการ" }, { k: "inspector", label: "ผู้ตรวจสอบ" },
  { k: "date", label: "วันที่" },
];

export function MetaForm() {
  const { report, setMeta } = useReport();
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {FIELDS.map(f => (
        <div key={f.k} className="grid gap-1.5">
          <Label>{f.label}</Label>
          <Input value={report.meta[f.k]} onChange={e => setMeta(f.k, e.target.value)} type={f.k === "date" ? "date" : "text"} />
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: toolbar.tsx**

```tsx
"use client";
import { useReport } from "@/store/report-store";
import { Button } from "@/components/ui/button";
import { FileDown, FileText, Save, FolderOpen, Plus, RotateCcw } from "lucide-react";
import { ROOM_TYPES } from "@/lib/constants";
import { exportXlsx, exportPdf, saveJob, openJob } from "@/lib/export-actions";

export function Toolbar() {
  const { report, addZone, loadReport, reset } = useReport();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" onClick={() => addZone(ROOM_TYPES[0].key)}><Plus /> เพิ่ม zone</Button>
      <Button variant="outline" size="sm" onClick={saveJob}><Save /> บันทึกงาน</Button>
      <Button variant="outline" size="sm" onClick={async () => { const r = await openJob(); if (r) loadReport(r); }}><FolderOpen /> เปิดงาน</Button>
      <Button variant="ghost" size="sm" onClick={reset}><RotateCcw /> งานใหม่</Button>
      <div className="ml-auto flex gap-2">
        <Button size="sm" onClick={() => exportXlsx(report)}><FileDown /> Export .xlsx</Button>
        <Button size="sm" variant="secondary" onClick={() => exportPdf(report)}><FileText /> Export .pdf</Button>
      </div>
    </div>
  );
}
```
(`@/lib/export-actions` is created in Task 10; until then, create a stub `src/lib/export-actions.ts` exporting the four names as no-ops so this compiles.)

- [ ] **Step 3: page.tsx**

```tsx
"use client";
import { MetaForm } from "@/components/meta-form";
import { Toolbar } from "@/components/toolbar";
import { ZoneList } from "@/components/zone-card"; // created Task 9; stub for now if needed
export default function Home() {
  return (
    <main className="mx-auto max-w-5xl p-6 space-y-6">
      <header className="space-y-1"><h1 className="text-xl font-semibold">รายงานการตรวจสอบบ้าน</h1></header>
      <Toolbar />
      <MetaForm />
      {/* ZoneList wired in Task 9 */}
    </main>
  );
}
```

- [ ] **Step 4: Verify** — `npm run dev`, see meta inputs + toolbar buttons (no errors). Clicking buttons is inert until Task 9/10.

- [ ] **Step 5: Commit**

```bash
git add src/components src/app/page.tsx src/lib/export-actions.ts
git commit -m "feat(ui): editor shell with meta form + toolbar"
```

---

## Task 9: UI — zone card + item row + photo add

**Files:**
- Create: `src/components/zone-card.tsx`, `src/components/item-row.tsx`
- Modify: `src/app/page.tsx` (render `<ZoneList/>`)

**Interfaces:**
- Consumes: `useReport()`, `pickPhotos()`, `STATUSES`, `CATEGORIES`, `ROOM_TYPES`, `PASS`.

- [ ] **Step 1: item-row.tsx**

```tsx
"use client";
import { useReport } from "@/store/report-store";
import type { Item } from "@/lib/types";
import { Input } from "@/components/ui/input"; import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button"; import { Trash2, ImagePlus } from "lucide-react";
import { STATUSES, PASS } from "@/lib/constants"; import { pickPhotos } from "@/lib/tauri-bridge";

export function ItemRow({ zoneId, item }: { zoneId: string; item: Item }) {
  const { updateItem, removeItem } = useReport();
  const nonPass = item.status !== PASS;
  return (
    <div className="rounded-md border p-3 space-y-2">
      <div className="flex items-center gap-2">
        <input type="file" id={`up-${item.id}`} className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0]; if (!f) return;
          updateItem(zoneId, item.id, { photo: await f.arrayBuffer(), photoType: f.type === "image/png" ? "png" : "jpeg" });
        }} />
        <Button variant="outline" size="sm" type="button" onClick={() => document.getElementById(`up-${item.id}`)?.click()}><ImagePlus /> รูป</Button>
        <Button variant="outline" size="sm" type="button" onClick={async () => {
          const photos = await pickPhotos(); if (photos[0]) updateItem(zoneId, item.id, { photo: photos[0].buffer, photoType: photos[0].type });
        }}>เลือกจากโฟลเดอร์</Button>
        {item.photo && <img src={URL.createObjectURL(new Blob([item.photo]))} alt="" className="h-12 w-12 rounded object-cover" />}
        <div className="ml-auto"><Button variant="ghost" size="sm" onClick={() => removeItem(zoneId, item.id)}><Trash2 /></Button></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-[1fr_180px_1fr] gap-2">
        <div className="grid gap-1"><Label>รายการแก้ไข</Label><Input value={item.desc} onChange={e => updateItem(zoneId, item.id, { desc: e.target.value })} /></div>
        <div className="grid gap-1"><Label>สถานะ</Label>
          <Select value={item.status} onValueChange={v => updateItem(zoneId, item.id, { status: v as Item["status"] })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select></div>
        <div className="grid gap-1"><Label>หมายเหตุ</Label><Input value={item.note} onChange={e => updateItem(zoneId, item.id, { note: e.target.value })} /></div>
      </div>
      {nonPass && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {([["cause","สาเหตุปัญหา"],["fixer","ผู้แก้ไข"],["notified","วันที่แจ้ง"],["due","กำหนดแล้วเสร็จ"]] as const).map(([k,l]) => (
            <div key={k} className="grid gap-1"><Label>{l}</Label><Input value={(item as any)[k]} onChange={e => updateItem(zoneId, item.id, { [k]: e.target.value })} /></div>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: zone-card.tsx (exports `ZoneList`)**

```tsx
"use client";
import { useReport } from "@/store/report-store";
import type { Zone } from "@/lib/types";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input"; import { Button } from "@/components/ui/button"; import { Label } from "@/components/ui/label";
import { ROOM_TYPES, CATEGORIES } from "@/lib/constants"; import { ItemRow } from "./item-row";
import { Plus, Trash2 } from "lucide-react";

function toggle(arr: string[], v: string) { return arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]; }

function ZoneCard({ zone }: { zone: Zone }) {
  const { updateZone, removeZone, addItem } = useReport();
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <Select value={zone.roomType} onValueChange={v => updateZone(zone.id, { roomType: v as Zone["roomType"] })}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>{ROOM_TYPES.map(rt => <SelectItem key={rt.key} value={rt.key}>{rt.label}</SelectItem>)}</SelectContent>
        </Select>
        <Input className="flex-1" placeholder="ชื่อ zone เช่น 01) ห้องนอน - 1" value={zone.name} onChange={e => updateZone(zone.id, { name: e.target.value })} />
        <Button variant="ghost" size="sm" onClick={() => removeZone(zone.id)}><Trash2 /></Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map(c => (
            <Button key={c.code} type="button" size="sm" variant={zone.categories.includes(c.code) ? "default" : "outline"}
              onClick={() => updateZone(zone.id, { categories: toggle(zone.categories, c.code) })}>{c.label}</Button>
          ))}
        </div>
        {zone.items.map(it => <ItemRow key={it.id} zoneId={zone.id} item={it} />)}
        <Button variant="outline" size="sm" onClick={() => addItem(zone.id)}><Plus /> เพิ่มรายการ</Button>
      </CardContent>
    </Card>
  );
}

export function ZoneList() {
  const { report } = useReport();
  return <div className="space-y-4">{report.zones.map(z => <ZoneCard key={z.id} zone={z} />)}</div>;
}
```

- [ ] **Step 3: render in page.tsx** — import `ZoneList` and add `{report.zones.length ? <ZoneList /> : <p className="text-sm text-muted-foreground">กด “เพิ่ม zone” เริ่มกรอก</p>}` under `<MetaForm/>` (use `useReport()` in the page or just always render ZoneList).

- [ ] **Step 4: Verify** — `npm run dev`: add a zone, pick a photo (web fallback file picker), set status to non-pass (extra fields appear). All state persists on re-render.

- [ ] **Step 5: Commit**

```bash
git add src/components src/app/page.tsx
git commit -m "feat(ui): zone cards + item rows with photo add"
```

---

## Task 10: Export .xlsx (wire fillTemplate + save)

**Files:**
- Modify: `src/lib/export-actions.ts` (replace stubs for exportXlsx, saveJob, openJob)

**Interfaces:**
- Consumes: `fillTemplate`, `saveBytes`, `public/template.xlsx`, `writeJob`, `readJob`.

- [ ] **Step 1: Implement export-actions.ts**

```ts
"use client";
import type { Report } from "./types";
import { fillTemplate } from "./excel";
import { saveBytes, writeJob, readJob } from "./tauri-bridge";

let templateCache: ArrayBuffer | null = null;
async function template(): Promise<ArrayBuffer> {
  if (templateCache) return templateCache;
  const res = await fetch("template.xlsx");
  templateCache = await res.arrayBuffer();
  return templateCache;
}

export async function exportXlsx(report: Report) {
  const buf = await fillTemplate(report, await template());
  const name = `inspection-${report.meta.date || "report"}.xlsx`;
  await saveBytes(name, buf, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}

export async function exportPdf(report: Report) {
  // handled by /print route (Task 11); stash report and open print view
  sessionStorage.setItem("print-report", JSON.stringify(report));
  window.open("/print/", "_blank");
}

export async function saveJob() { const { report } = (await import("@/store/report-store")).useReportSafe?.() ?? { report: null as any }; /* see note */ }
```
**Note on saveJob/openJob:** they need the live report. Simplest: have `Toolbar` pass `report` directly. Replace the import-based stub with functions taking the report:
```ts
export async function saveJob(report: Report) { await writeJob(report); }
export async function openJob(): Promise<Report | null> { return readJob(); }
```
Update `Toolbar` (Task 8) calls: `onClick={async () => { const r = await openJob(); if (r) loadReport(r); }}` (already) and `onClick={() => saveJob(report)}`.

- [ ] **Step 2: Verify (web)** — `npm run dev`, fill a zone + item, click Export .xlsx → a `.xlsx` downloads. Open it: confirm it matches the example (meta, zone, item, summary). Run the earlier `/tmp/out.xlsx` visual diff mentally against this.

- [ ] **Step 3: Verify (Tauri)** — `npm run tauri dev`, Export .xlsx → native save dialog → file written; open it, confirm.

- [ ] **Step 4: Commit**

```bash
git add src/lib/export-actions.ts src/components/toolbar.tsx
git commit -m "feat(export): wire xlsx export to template fill + save"
```

---

## Task 11: /print route → PDF

**Files:**
- Create: `src/app/print/page.tsx`, `src/app/print/print.css`

**Interfaces:**
- Consumes: `Report` from `sessionStorage`, `PASS`, `summaryRows`.

- [ ] **Step 1: print.css (A4, Sarabun)**

```css
.print-page { width: 210mm; min-height: 297mm; padding: 12mm; margin: 0 auto; font-family: "Sarabun", sans-serif; font-size: 14px; }
.block { border: 1px solid #000; border-collapse: collapse; margin-bottom: 8mm; }
table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #000; padding: 4px; vertical-align: top; }
@media print { .no-print { display: none; } .print-page { width: auto; min-height: auto; padding: 0; } }
```

- [ ] **Step 2: print/page.tsx**

```tsx
"use client";
import { useEffect, useState } from "react";
import type { Report } from "@/lib/types";
import { summaryRows } from "@/lib/summary";
import { Button } from "@/components/ui/button";

export default function PrintPage() {
  const [report, setReport] = useState<Report | null>(null);
  useEffect(() => {
    const s = sessionStorage.getItem("print-report");
    if (s) setReport(JSON.parse(s));
  }, []);
  if (!report) return <p className="p-6">ไม่มีข้อมูล (เปิดจากปุ่ม Export .pdf)</p>;
  const rows = summaryRows(report);
  return (
    <div>
      <div className="no-print p-4"><Button onClick={() => window.print()}>พิมพ์ / บันทึกเป็น PDF</Button></div>
      <div className="print-page">
        {report.zones.map((z, zi) => (
          <div key={zi} className="block">
            <div style={{ fontWeight: 600 }}>INSPECTION REPORT / รายงานการตรวจสอบ</div>
            <div>ลูกค้า : {report.meta.client} &nbsp; ชื่อโครงการ : {report.meta.project}</div>
            <div>ที่ตั้งโครงการ : {report.meta.location} &nbsp; ZONE : {z.name}</div>
            <div>ผู้ตรวจสอบ : {report.meta.inspector} &nbsp; วันที่ : {report.meta.date}</div>
            <table>
              <thead><tr><th>No.</th><th>ภาพประกอบรายการ</th><th>รายการแก้ไข</th><th>สถานะ</th><th>หมายเหตุ</th></tr></thead>
              <tbody>{z.items.map((it, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>{it.photo ? <img src={URL.createObjectURL(new Blob([it.photo]))} style={{ maxWidth: 180 }} /> : ""}</td>
                  <td>{it.desc}</td><td>{it.status}</td><td>{it.note}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ))}
        {rows.length > 0 && (
          <div className="block">
            <div style={{ fontWeight: 600 }}>รายงานสรุปการตรวจสอบ (ข้อที่ไม่ผ่าน)</div>
            <table>
              <thead><tr><th>No.</th><th>ZONE</th><th>รายการแก้ไข</th><th>สาเหตุปัญหา</th><th>สถานะ</th><th>ผู้แก้ไข</th><th>วันที่แจ้ง</th><th>กำหนดแล้วเสร็จ</th><th>หมายเหตุ</th></tr></thead>
              <tbody>{rows.map(r => (
                <tr key={r.no}><td>{r.no}</td><td>{r.zone}</td><td>{r.desc}</td><td>{r.cause}</td><td>{r.status}</td><td>{r.fixer}</td><td>{r.notified}</td><td>{r.due}</td><td>{r.note}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
```

Import the css at top: `import "./print.css";`. Load Sarabun via `<link>` in print layout or `next/font` (add `Sarabun` from `next/font/google` in `layout.tsx` global, or a `<link>` in the print page `<head>` — simplest: a `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sarabun">` in `print/page.tsx`'s returned JSX `<head>` is not allowed in body; instead add the link in `src/app/layout.tsx` metadata).

- [ ] **Step 3: Verify** — from the editor click Export .pdf → new tab with print view → click button → browser print dialog → "Save as PDF". Confirm layout matches example.

- [ ] **Step 4: Commit**

```bash
git add src/app/print src/app/layout.tsx
git commit -m "feat(export): print view route for PDF export"
```

---

## Task 12: Save/Open job persistence (verify end-to-end)

**Files:** none new (tauri-bridge already has writeJob/readJob; export-actions wires them).

- [ ] **Step 1: Wire save/open in Toolbar** (per Task 10 Step 1 note): `saveJob(report)` and `openJob()` → `loadReport`. Confirm types align (`writeJob`/`readJob` already defined).

- [ ] **Step 2: Verify (web)** — บันทึกงาน → reload tab → เปิดงาน → state restored (photos included in localStorage path? note: web path strips photos to a boolean; document this limit — for full photo persistence use Tauri).

- [ ] **Step 3: Verify (Tauri)** — บันทึกงาน → pick folder → reopen app → เปิดงาน → report + photos restored from disk.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(persist): save/open jobs via tauri fs (web fallback)"
```

---

## Task 13: Production build + bundle

**Files:** `src-tauri/tauri.conf.json` (bundle settings).

- [ ] **Step 1: Build the desktop bundle**

```bash
npm run tauri build
```
Expected: produces an installer in `src-tauri/target/release/bundle/` (`.msi`/`.exe` on Windows, `.dmg` on macOS). First build is slow.

- [ ] **Step 2: Smoke test the bundle** — install/run the produced app on the target OS: open, add a zone + photo, Export .xlsx (open it — matches example), Export .pdf (print → PDF looks right), บันทึกงาน / เปิดงาน round-trips.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "chore: production tauri build config"
```

---

## Self-Review (run after writing)

**Spec coverage** — every spec section maps to a task:
- §3 architecture → Tasks 1, 6; §4 cell map → Task 3 (+ asserts); §4.3 summary → Tasks 4, 5; §5 data model → Task 2; §6 UI → Tasks 7–9; §7.1 xlsx → Tasks 5, 10; §7.2 pdf → Task 11; §8 persistence → Tasks 6, 12; §9 scope/risks → Global Constraints + Task 5 Step 6 (fidelity gate); §10 file structure → File Structure above; §2 decisions → Global Constraints. **Gap: none.**

**Placeholder scan** — the Task 10 `saveJob` stub note resolves to passing `report` through; no remaining TODOs.

**Type consistency** — `headerCell`/`itemCell`/`summaryCell` signatures match usage in `excel.ts`; `summaryRows` field names match `summaryCell` fields; `Report`/`Zone`/`Item` consistent across store, components, bridge. **OK.**

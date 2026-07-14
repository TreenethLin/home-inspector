# Design Spec — home-inspector (Tauri desktop app)

วันที่: 2026-07-14
สาขา: `feat/inspection-report-generator`

## 1. เป้าหมาย

เครื่องมือ desktop app สำหรับเพื่อนที่ทำธุรกิจรับตรวจบ้าน: กรอกฟอร์ม + ใส่รูป → export เป็นเอกสารรายงานตรวจบ้าน
**ที่เหมือนกับเทมเพลตเดิมเป๊ะ** (`Inspection Report [Form].xlsx`) ทั้ง `.xlsx` และ `.pdf` ใช้งานง่าย ออฟไลน์ได้ ไม่มี server/DB

เป็นการ rewrite โปรเจกต์ `kasidesh` (เดิม Streamlit + python-docx → .docx/.pdf) มาเป็น desktop app สแตกใหม่

## 2. การตัดสินใจหลัก

| หัวข้อ | ตัดสินใจ |
|---|---|
| รูปแบบแอป | **Desktop app (Tauri 2)** — ออฟไลน์, อิมพอร์ตรูปเป็นโฟลเดอร์, ดับเบิ้ลคลิกรัน ไม่ต้องลง runtime |
| ความเหมือนเอกสาร | **เอา template เดิมมาเติมข้อมูล** — โหลด `Inspection Report [Form].xlsx` แล้วเขียนลง cell เดิม → เหมือนเป๊ะ 100% |
| ไฟล์ที่ export | **`.xlsx` + `.pdf`** |
| ภายในแอป | Next.js (static export) + TypeScript + Tailwind + shadcn/ui + lucide-react |
| การ generate | client-side ทั้งหมด (exceljs สำหรับ xlsx, print view สำหรับ pdf) |

## 3. สถาปัตยกรรม

```
┌─────────────────────────────────────────────┐
│  Tauri 2 shell (Rust boilerplate เท่านั้น)    │
│  ┌───────────────────────────────────────┐  │
│  │  Next.js static export (webview)       │  │
│  │  - UI (shadcn/lucide), form state      │  │
│  │  - exceljs: fill template → .xlsx      │  │
│  │  - /print route → window.print() → PDF │  │
│  └───────────────┬───────────────────────┘  │
│                  │ @tauri-apps/plugin-fs     │
│                  │ @tauri-apps/plugin-dialog │
│  native: เลือกโฟลเดอร์รูป / save file / เก็บงาน │
└─────────────────────────────────────────────┘
```

- Frontend = static export ล้วน (`output: 'export'`) ไม่มี API route/SSR
- Tauri เปิด native capability ผ่าน JS plugin ไม่ต้องเขียน Rust command เอง (fs, dialog)
- `next/image` ใช้ `unoptimized` (static export constraint)

## 4. โครงสร้าง template (cell map) — ข้อมูลอ้างอิงตอน implement

ไฟล์ `Inspection Report [Form].xlsx` (export จาก Apple Numbers) มีชีต:

| # | ชีต | v1 จัดการ |
|---|---|---|
| 0 | Export Summary | ไม่แตะ |
| 1 | Floor Plan (Form) | ไม่แตะ (v1) |
| 2 | Bedroom (Form) | กรอก |
| 3 | Bathroom (Form) | กรอก |
| 4 | Kitchen (Form) | กรอก |
| 5 | Living Room (Form) | กรอก |
| 6 | Balcony (Form) | กรอก |
| 7 | Garage (Form) | กรอก |
| 8 | Summary 1st. (Form) | กรอก |

### 4.1 ชีตห้อง — grid ของ "block ตรวจ"

แต่ละชีตห้อง = grid ของ block: **5 block กว้าง × 6 block ลึก = 30 block/ชีต**

- column-group เริ่มที่คอลัมน์ **B, I, P, W, AD** (ห่างกัน 7 คอลัมน์; แต่ละ group = No. | ภาพ | รายการแก้ไข | สถานะ | หมายเหตุ)
- block-row เริ่มที่แถว **2, 23, 44, 65, 86, 107** (สูง block ละ 21 แถว)

### 4.2 ภายใน 1 block (อ้างอิงจาก origin `r0`, `c0`; เช่น block แรก r0=2, c0=B)

| ตำแหน่ง | เนื้อหา | กรอกจาก |
|---|---|---|
| `r0+0` | `INSPECTION REPORT` (merge) | — |
| `r0+1` | `รายงานการตรวจสอบ` | — |
| `r0+2` | `ลูกค้า : …` | meta.client |
| `r0+3` | `ชื่อโครงการ : …` | meta.project |
| `r0+4` (c0) | `ที่ตั้งโครงการ : …` | meta.location |
| `r0+4` (c0+3) | `ZONE : …` | zone.name |
| `r0+6` (c0, c0+2, c0+3) | หมวด: ST, AR, SN | ทำเครื่องหมายที่เลือก (bold) |
| `r0+7` (c0, c0+2, c0+3) | หมวด: EE, ME, LAND | ทำเครื่องหมายที่เลือก (bold) |
| `r0+8` (c0) | `ผู้ตรวจสอบ : …` | meta.inspector |
| `r0+8` (c0+3) | `วันที่ : …` | meta.date |
| `r0+10` | หัวตาราง No./ภาพ/รายการแก้ไข/สถานะ/หมายเหตุ | — |
| `r0+11, +13, +15, +17, +19` | รายการที่ 1–5 | items[0..4] |

**cell ของแต่ละรายการ** (แถว `ir`, group origin `c0`):

| คอลัมน์ | ความหมาย | กรอกจาก |
|---|---|---|
| c0 | No. (1–5) | index |
| c0+1 | ภาพประกอบรายการ | item.photo (embed image, anchor ที่ cell; แถวสูง ~185pt) |
| c0+2 | รายการแก้ไข | item.desc |
| c0+3 | สถานะ | item.status |
| c0+4 | หมายเหตุ | item.note |

แถวรายการสูง 185pt (รองรับรูป) มี spacer 10pt คั่น

### 4.3 ชีต Summary 1st. (Form)

- `B2` INSPECTION REPORT SUMMARY / `B3` รายงานสรุปการตรวจสอบ
- `B5` ลูกค้า / `B6` ชื่อโครงการ / `B7` ที่ตั้ง / `B9`(merge B9:D9) ผู้ตรวจสอบ / `I9` วันที่
- หัวตาราง `B11:J11`: No. | ZONE | รายการแก้ไข | สาเหตุปัญหา | สถานะ | ผู้แก้ไข | วันที่แจ้ง | กำหนดแล้วเสร็จ | หมายเหตุ
- เริ่ม `B12`: รวมเฉพาะรายการ **status ≠ ● ผ่าน** จากทุก zone

### 4.4 ค่าคงที่

- **สถานะ**: `● ผ่าน` / `● รอแก้ไข` / `● แก้ไขเสร็จ` / `● แก้ไขใหม่` / `● อื่นๆ`
- **หมวด**: โครงสร้าง(ST) สถาปัตยกรรม(AR) ระบบสุขาภิบาล(SN) ระบบไฟฟ้า(EE) เครื่องกล(ME) งานภูมิสถาปัตย์(LAND)
- **ประเภทห้อง → ชีต**: bedroom→Bedroom, bathroom→Bathroom, kitchen→Kitchen, living→Living Room, balcony→Balcony, garage→Garage

## 5. Data model

```ts
type Status = "● ผ่าน" | "● รอแก้ไข" | "● แก้ไขเสร็จ" | "● แก้ไขใหม่" | "● อื่นๆ"
type RoomType = "bedroom" | "bathroom" | "kitchen" | "living" | "balcony" | "garage"

interface Item {
  id: string
  photo?: ArrayBuffer | string   // ข้อมูลรูป (embed ลง xlsx / แสดงใน UI)
  desc: string                   // รายการแก้ไข
  status: Status
  note: string
  // ใช้ตอน status !== "● ผ่าน" → ไป Summary
  cause: string                  // สาเหตุปัญหา
  fixer: string                  // ผู้แก้ไข
  notified: string               // วันที่แจ้ง
  due: string                    // กำหนดแล้วเสร็จ
}

interface Zone {
  id: string
  roomType: RoomType
  name: string                   // เช่น "01) ห้องนอน - 1" → cell ZONE
  categories: string[]           // ["ST","AR",...]
  items: Item[]                  // ≤ 5 ต่อ block
}

interface Report {
  meta: { client: string; project: string; location: string; inspector: string; date: string }
  zones: Zone[]
}
```

(โมเดลตรงกับ `kasidesh/config.yaml` + `app.py` เดิม เพียงแปลงเป็น TS)

## 6. UI (หน้าเดียว, minimal)

- **แถบบน**: meta 5 ช่อง (ลูกค้า/ชื่อโครงการ/ที่ตั้ง/ผู้ตรวจสอบ/วันที่) + ปุ่ม งานใหม่ / บันทึกงาน / เปิดงาน
- **รายการ zone**: การ์ด collapsible แต่ละ zone
  - เลือกประเภทห้อง (select) + ชื่อ zone + หมวดที่ตรวจ (multi-select)
  - รายการย่อย: อัปรูป (ปุ่ม "เลือกโฟลเดอร์" ดึงหลายรูป), รายการแก้ไข, สถานะ, หมายเหตุ
  - เมื่อ status ≠ ผ่าน → แสดงช่อง สาเหตุ/ผู้แก้ไข/วันที่แจ้ง/กำหนด
- **แถบล่าง**: ปุ่ม `Export .xlsx` / `Export .pdf`

## 7. Export flow

### 7.1 `.xlsx`
1. โหลด template จาก bundled resource (ArrayBuffer)
2. exceljs `workbook.xlsx.load` → clone
3. วนแต่ละ zone → หา block ว่างถัดไปในชีตของ roomType → เขียน meta/zone/categories/items + `worksheet.addImage` ฝังรูป anchor ที่ cell ภาพ
4. **เคลียร์ที่ไม่ใช้** (template เดิมใส่ `● รอแก้ไข` ค้างไว้ทุกแถว ต้องล้างไม่งั้นรั่วเข้า Summary):
   - แถวรายการที่ไม่มีข้อมูลใน block ที่กรอก → ล้างค่าว่าง (ไม่มีสถานะ/รายการ)
   - block ที่ไม่ได้ใช้ในแต่ละชีต → ล้าง `ZONE` + สถานะของทุกแถวใน block นั้น
5. รวมรายการไม่ผ่าน → เขียน Summary ชีต
6. `workbook.xlsx.writeBuffer` → Tauri save dialog → เขียนลง disk

### 7.2 `.pdf`
- เปิด route `/print?job=<id>` render report ตามรูปแบบ template (หัว + ตารางต่อ zone + summary) ด้วย CSS print
- `window.print()` → ผู้ใช้ Save as PDF (หรือสั่งพิมพ์)

## 8. การเก็บงาน (Save/Open)

- "บันทึกงาน" → Tauri เขียนโฟลเดอร์ job ใน app data dir: `report.json` + `photos/<zoneId>-<itemId>.jpg`
- "เปิดงาน" → อ่านกลับมา (เลือกโฟลเดอร์ หรือ list จาก app data dir)
- เหตุผล: localStorage มี limit ~5–10MB ไม่พอเก็บรูป → ใช้ filesystem

## 9. ขอบเขต v1 / ข้อจำกัด / ความเสี่ยง

**ขอบเขต**
- สูงสุด **30 zone/ประเภทห้อง** (ตาม template), **5 รายการ/zone** — เกินแจ้งเตือน
- ชีต **Floor Plan** v1 ไม่กรอกอัตโนมัติ
- ไม่มี 2nd inspection (เทมเพลตมีแค่ Summary 1st.)

**ความเสี่ยง**
- **fidelity ของ exceljs**: load+save template ที่ซับซ้อน (merge/style/row height) อาจเพี้ยนบางส่วน
  - บรรเทา: ตรวจ output เทียบต้นฉบับหลัง implement; ถ้าเพี้ยนมาก เปลี่ยนไปแก้ XML ในไฟล์ template โดยตรง (unzip → แก้ `xl/worksheets/sheetN.xml` + `sharedStrings` + เพิ่ม `xl/media` & drawing → rezip ด้วย JSZip) เพื่อรักษา 100% fidelity
- **Next.js static export ใน Tauri**: มี gotcha เรื่อง asset path/basePath — ตั้งตอน scaffold

## 10. Stack & โครงสร้างไฟล์คร่าว

```
home-inspector/
├─ src-tauri/                 # Tauri (Rust shell + tauri.conf.json)
├─ src/
│  ├─ app/                    # Next.js App Router (page + /print)
│  ├─ components/             # shadcn/ui + zone/item cards
│  ├─ lib/
│  │  ├─ types.ts             # Report/Zone/Item
│  │  ├─ template.ts          # cell map constants + fillTemplate()
│  │  ├─ excel.ts             # exceljs fill → ArrayBuffer
│  │  └─ tauri.ts             # wrap plugin-fs/dialog (with web fallback)
│  └─ state/                  # report state (React state/context)
├─ public/
│  └─ template.xlsx           # bundled template (copy ของ Inspection Report [Form].xlsx)
└─ docs/superpowers/specs/    # spec นี้
```

dependency เพิ่ม: `exceljs`, `@tauri-apps/api`, `@tauri-apps/plugin-fs`, `@tauri-apps/plugin-dialog` (+ JSZip ถ้าต้องใช้ทางเลือก XML)

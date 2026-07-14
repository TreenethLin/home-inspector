# Home Inspector

แอปพลิเคชันสร้างรายงานการตรวจสอบบ้าน รองรับการเพิ่มโซน รายการแก้ไข รูปภาพ และ export เป็น Excel / PDF

---

## Features

- **จัดการเอกสาร** — สร้าง ดู แก้ไข และลบเอกสารตรวจสอบ เก็บข้อมูลใน SQLite
- **จัดการโซน** — เพิ่มห้องต่างๆ (ห้องนอน, ห้องน้ำ, ครัว ฯลฯ) พร้อมกำหนดหมวดงาน (โครงสร้าง, สถาปัตย์, ไฟฟ้า ฯลฯ)
- **รายการแก้ไข** — บันทึกรายการ สถานะ สาเหตุ ผู้แก้ไข วันที่แจ้ง และกำหนดแล้วเสร็จ
- **แนบรูปภาพ** — อัพโหลดรูปต่อรายการ เก็บเป็น base64 ใน SQLite พร้อม lightbox ดูรูปขนาดเต็ม
- **Export .xlsx** — ออก Excel 1 sheet ต่อ 1 โซน + Summary sheet ใช้ font Sarabun (16pt)
- **Export .pdf** — ออก PDF พร้อม print preview ผ่าน browser
- **ตั้งค่า** — จัดการรายชื่อผู้ตรวจสอบและผู้แก้ไข (ใช้เป็น suggestion dropdown ในฟอร์ม)
- **DatePicker ภาษาไทย** — เลือกวันที่ผ่าน calendar ที่แสดงชื่อเดือน/วันเป็นภาษาไทย

---

## Download

| Platform | ไฟล์ |
|---|---|
| macOS (Apple Silicon) | [Home.Inspector_0.1.0_aarch64.dmg](https://github.com/TreenethLin/home-inspector/releases/download/v0.1.0/Home.Inspector_0.1.0_aarch64.dmg) |
| macOS (Intel) | [Home.Inspector_0.1.0_x64.dmg](https://github.com/TreenethLin/home-inspector/releases/download/v0.1.0/Home.Inspector_0.1.0_x64.dmg) |
| Windows | [Home.Inspector_0.1.0_x64-setup.exe](https://github.com/TreenethLin/home-inspector/releases/download/v0.1.0/Home.Inspector_0.1.0_x64-setup.exe) |
| Linux (AppImage) | [Home.Inspector_0.1.0_amd64.AppImage](https://github.com/TreenethLin/home-inspector/releases/download/v0.1.0/Home.Inspector_0.1.0_amd64.AppImage) |
| Linux (deb) | [Home.Inspector_0.1.0_amd64.deb](https://github.com/TreenethLin/home-inspector/releases/download/v0.1.0/Home.Inspector_0.1.0_amd64.deb) |

> **macOS**: ต้องใช้ **macOS 13.3 (Ventura) ขึ้นไป** — เวอร์ชันเก่ากว่านี้จะเปิดไม่ได้เพราะ UI (Tailwind v4) ต้องใช้ WebKit ใหม่ (Safari 16.4+)
>
> ครั้งแรกที่เปิดต้อง right-click → Open เพื่อ bypass Gatekeeper (app ยังไม่ได้ sign)

---

## Tech Stack

- [Next.js 15](https://nextjs.org/) — UI (static export)
- [Tauri 2](https://tauri.app/) — desktop shell
- [ExcelJS](https://github.com/exceljs/exceljs) — xlsx generation
- [Sarabun](https://fonts.google.com/specimen/Sarabun) — Thai font
- [shadcn/ui](https://ui.shadcn.com/) + Tailwind CSS

---

## Development

**Prerequisites:** Node.js 20+, Rust (stable), platform build tools

```bash
# Linux
sudo apt-get install libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf

# macOS
xcode-select --install
```

```bash
git clone https://github.com/TreenethLin/home-inspector.git
cd home-inspector
npm install
npm run tauri dev
```

---

## Release

```bash
git tag v1.x.x
git push origin v1.x.x
```

GitHub Actions จะ build อัตโนมัติสำหรับ macOS (Intel + Apple Silicon), Linux, และ Windows แล้วสร้าง Release draft ใน GitHub

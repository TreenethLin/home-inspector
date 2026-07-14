// Scratch fidelity-check script: fill the template with a realistic report + photo,
// write /tmp/out.xlsx for inspection. Run: npx --yes tsx scripts/check.ts
import { readFile, writeFile } from "node:fs/promises";
import { fillTemplate } from "../src/lib/excel";
import { newZone, newItem } from "../src/lib/constants";
import type { Report } from "../src/lib/types";

const ab = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

async function main() {
  const template = await readFile("public/template.xlsx");
  const photo = await readFile(
    "/home/yuttapichai/Documents/github-desktop/kasidesh/sample_data/photos/1.jpeg",
  );
  const report: Report = {
    meta: {
      client: "คุณทดสอบ รับตรวจบ้าน",
      project: "บ้านพักอาศัย 2 ชั้น",
      location: "กรุงเทพมหานคร",
      inspector: "วิศวกร ตรวจสอบ",
      date: "2026-07-14",
    },
    zones: [
      {
        ...newZone("bedroom"),
        name: "01) ห้องนอน - 1",
        categories: ["ST", "EE"],
        items: [
          {
            ...newItem(),
            desc: "รอยร้าวบริเวณผนังห้องนอน",
            status: "● รอแก้ไข",
            note: "ตรวจสอบโครงสร้าง",
            cause: "ฐานรองตัว",
            fixer: "ผู้รับเหมา",
            notified: "2026-07-14",
            due: "2026-07-20",
            photo: ab(photo),
            photoType: "jpeg",
          },
          { ...newItem(), desc: "ประตูเปิดปิดปกติ", status: "● ผ่าน" },
        ],
      },
      {
        ...newZone("bathroom"),
        name: "02) ห้องน้ำ - 1",
        categories: ["SN"],
        items: [
          {
            ...newItem(),
            desc: "ก๊อกน้ำหยด",
            status: "● แก้ไขเสร็จ",
            cause: "แหวนยางเสื่อม",
            fixer: "ช่างประปา",
            notified: "2026-07-14",
            due: "2026-07-18",
          },
        ],
      },
    ],
  };
  const out = await fillTemplate(report, ab(template));
  await writeFile("/tmp/out.xlsx", Buffer.from(out));
  console.log("wrote /tmp/out.xlsx:", out.byteLength, "bytes");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});

"use client";
import { useReport } from "@/store/report-store";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Report } from "@/lib/types";

const FIELDS: { k: keyof Report["meta"]; label: string }[] = [
  { k: "client", label: "ลูกค้า" },
  { k: "project", label: "ชื่อโครงการ" },
  { k: "location", label: "ที่ตั้งโครงการ" },
  { k: "inspector", label: "ผู้ตรวจสอบ" },
  { k: "date", label: "วันที่" },
];

export function MetaForm() {
  const { report, setMeta } = useReport();
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {FIELDS.map((f) => (
        <div key={f.k} className="grid gap-1.5">
          <Label>{f.label}</Label>
          <Input
            value={report.meta[f.k]}
            onChange={(e) => setMeta(f.k, e.target.value)}
            type={f.k === "date" ? "date" : "text"}
          />
        </div>
      ))}
    </div>
  );
}

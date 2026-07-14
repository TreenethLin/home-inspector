"use client";
import { useReport } from "@/store/report-store";
import { useSettings } from "@/store/settings-store";
import { Input } from "@/components/ui/input";
import { ComboInput } from "@/components/combo-input";
import { DatePicker } from "@/components/date-picker";
import type { Report } from "@/lib/types";

const FIELDS: { k: keyof Report["meta"]; label: string; span?: boolean }[] = [
  { k: "client",    label: "ลูกค้า" },
  { k: "project",   label: "ชื่อโครงการ" },
  { k: "location",  label: "ที่ตั้งโครงการ", span: true },
  { k: "inspector", label: "ผู้ตรวจสอบ" },
  { k: "date",      label: "วันที่ตรวจสอบ" },
];

export function MetaForm() {
  const { report, setMeta } = useReport();
  const { settings } = useSettings();

  return (
    <div className="rounded-lg border" style={{ borderColor: "var(--border)" }}>
      <div
        className="px-4 py-2 flex items-center gap-3"
        style={{ background: "var(--primary)", color: "#fff" }}
      >
        <div
          className="w-6 h-6 rounded border border-white/30 flex items-center justify-center text-xs opacity-70"
          aria-hidden
        >
          ☑
        </div>
        <div>
          <div className="text-xs tracking-widest uppercase opacity-70">Inspection Report</div>
          <div className="text-sm font-semibold leading-tight">ข้อมูลโครงการ</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-0" style={{ background: "#fff" }}>
        {FIELDS.map((f) => (
          <div
            key={f.k}
            className={`flex items-center border-b ${f.span ? "md:col-span-2" : ""}`}
            style={{ borderColor: "var(--border)" }}
          >
            <span
              className="shrink-0 w-36 px-3 py-2 text-xs font-semibold border-r"
              style={{ background: "var(--secondary)", color: "var(--primary)", borderColor: "var(--border)" }}
            >
              {f.label}
            </span>

            {f.k === "inspector" ? (
              <ComboInput
                value={report.meta.inspector}
                onChange={(v) => setMeta("inspector", v)}
                options={settings.inspectors}
                placeholder="ชื่อผู้ตรวจสอบ"
              />
            ) : f.k === "date" ? (
              <DatePicker
                value={report.meta.date}
                onChange={(v) => setMeta("date", v)}
                inline
              />
            ) : (
              <Input
                value={report.meta[f.k]}
                onChange={(e) => setMeta(f.k, e.target.value)}
                className="rounded-none border-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 text-sm"
                style={{ background: "#fff" }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

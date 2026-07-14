"use client";
import { MetaForm } from "@/components/meta-form";
import { Toolbar } from "@/components/toolbar";
import { ZoneList } from "@/components/zone-card";
import { useReport } from "@/store/report-store";
import { exportXlsx, exportPdf } from "@/lib/export-actions";
import { FileDown, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { report } = useReport();
  return (
    <div className="min-h-screen flex flex-col">
      {/* ── App header nav ── */}
      <header
        className="sticky top-0 z-20 flex items-center gap-4 px-6 py-3 shadow-sm"
        style={{ background: "var(--primary)", color: "#fff" }}
      >
        <div className="flex flex-col leading-tight">
          <span className="text-xs tracking-widest opacity-70 uppercase">Inspector</span>
          <span className="font-semibold text-sm">รายงานการตรวจสอบบ้าน</span>
        </div>
        <div className="ml-auto flex gap-2">
          <Button
            size="sm"
            onClick={() => exportXlsx(report)}
            style={{ background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.3)" }}
            className="hover:bg-white/25"
          >
            <FileDown className="h-4 w-4" />
            Export .xlsx
          </Button>
          <Button
            size="sm"
            onClick={() => exportPdf(report)}
            style={{ background: "rgba(255,255,255,0.1)", color: "#fff", border: "1px solid rgba(255,255,255,0.3)" }}
            className="hover:bg-white/20"
          >
            <FileText className="h-4 w-4" />
            Export .pdf
          </Button>
        </div>
      </header>

      {/* ── Editor area ── */}
      <main className="mx-auto w-full max-w-5xl px-6 py-5 space-y-5">
        <Toolbar />
        <MetaForm />
        {report.zones.length > 0 ? (
          <ZoneList />
        ) : (
          <div
            className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16 text-center"
            style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}
          >
            <div className="text-4xl mb-3 opacity-30">📋</div>
            <p className="text-sm font-medium">ยังไม่มี zone ในรายงานนี้</p>
            <p className="text-xs mt-1 opacity-70">กด "เพิ่ม zone" เพื่อเริ่มกรอกข้อมูล</p>
          </div>
        )}
      </main>
    </div>
  );
}

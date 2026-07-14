"use client";
import { useState } from "react";
import { MetaForm } from "@/components/meta-form";
import { Toolbar } from "@/components/toolbar";
import { ZoneList } from "@/components/zone-card";
import { useReport } from "@/store/report-store";
import { exportXlsx, exportPdf } from "@/lib/export-actions";
import { FileDown, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function Home() {
  const { report } = useReport();
  const [xlsxLoading, setXlsxLoading] = useState(false);

  const handleXlsx = async () => {
    setXlsxLoading(true);
    const id = toast.loading("กำลังสร้างไฟล์ Excel...");
    try {
      await exportXlsx(report);
      toast.success("บันทึก .xlsx สำเร็จ", { id });
    } catch {
      toast.error("สร้างไฟล์ไม่สำเร็จ กรุณาลองใหม่", { id });
    } finally {
      setXlsxLoading(false);
    }
  };

  const handlePdf = () => {
    exportPdf(report);
    toast.success("เปิดหน้าพิมพ์ PDF แล้ว");
  };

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
            disabled={xlsxLoading}
            onClick={handleXlsx}
            style={{
              background: "rgba(255,255,255,0.15)",
              color: "#fff",
              border: "1px solid rgba(255,255,255,0.3)",
              opacity: xlsxLoading ? 0.6 : 1,
            }}
            className="hover:bg-white/25"
          >
            <FileDown className="h-4 w-4" />
            Export .xlsx
          </Button>
          <Button
            size="sm"
            onClick={handlePdf}
            style={{
              background: "rgba(255,255,255,0.1)",
              color: "#fff",
              border: "1px solid rgba(255,255,255,0.3)",
            }}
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
        <ZoneList />
      </main>
    </div>
  );
}

"use client";
import { useState } from "react";
import { useNav } from "@/store/nav-store";
import { useReport } from "@/store/report-store";
import { createReport, updateReport } from "@/lib/db";
import { exportXlsx, exportPdf } from "@/lib/export-actions";
import { MetaForm } from "@/components/meta-form";
import { ZoneList } from "@/components/zone-card";
import { Sidebar } from "@/components/sidebar";
import { DocumentList } from "@/components/document-list";
import { Button } from "@/components/ui/button";
import { FileDown, FileText, Save, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { nanoid } from "@/lib/utils";

export default function Home() {
  const { view, activeReportId, goEditor } = useNav();
  const { report, reportId, loadReport } = useReport();
  const [xlsxLoading, setXlsxLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const isSaved = reportId !== null;

  async function handleCreate() {
    setSaving(true);
    try {
      const id = nanoid();
      await createReport(report, id);
      loadReport(report, id);
      goEditor(id);
      toast.success("สร้างเอกสารสำเร็จ");
    } catch {
      toast.error("บันทึกไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdate() {
    if (!reportId) return;
    setSaving(true);
    try {
      await updateReport(report, reportId);
      toast.success("บันทึกแล้ว");
    } catch {
      toast.error("บันทึกไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setSaving(false);
    }
  }

  async function handleXlsx() {
    setXlsxLoading(true);
    const id = toast.loading("กำลังสร้างไฟล์ Excel...");
    try { await exportXlsx(report); toast.success("บันทึก .xlsx สำเร็จ", { id }); }
    catch { toast.error("สร้างไฟล์ไม่สำเร็จ", { id }); }
    finally { setXlsxLoading(false); }
  }

  function handlePdf() {
    exportPdf(report);
    toast.success("เปิดหน้าพิมพ์ PDF แล้ว");
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "var(--background)" }}>
      <Sidebar />

      <div className="flex flex-col flex-1 min-w-0">
        {/* Top bar */}
        <header
          className="shrink-0 flex items-center gap-3 px-6 py-3 border-b"
          style={{ background: "#fff", borderColor: "var(--border)" }}
        >
          <span className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>
            {view === "documents" ? "เอกสารทั้งหมด"
              : isSaved ? (report.meta.project || report.meta.client || "เอกสาร")
              : "สร้างเอกสารใหม่"}
          </span>

          <div className="ml-auto flex items-center gap-2">
            {/* Export — only when saved */}
            {isSaved && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={xlsxLoading}
                  onClick={handleXlsx}
                  className="h-8 text-xs gap-1.5"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Export .xlsx
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handlePdf}
                  className="h-8 text-xs gap-1.5"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Export .pdf
                </Button>
              </>
            )}

            {/* Save / Create — only in editor views */}
            {view !== "documents" && (
              isSaved ? (
                <Button size="sm" onClick={handleUpdate} disabled={saving} className="h-8 text-xs gap-1.5">
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "กำลังบันทึก..." : "บันทึก"}
                </Button>
              ) : (
                <Button size="sm" onClick={handleCreate} disabled={saving} className="h-8 text-xs gap-1.5">
                  <CheckCircle className="h-3.5 w-3.5" />
                  {saving ? "กำลังสร้าง..." : "สร้างเอกสาร"}
                </Button>
              )
            )}
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          {view === "documents" ? (
            <DocumentList />
          ) : (
            <div className="mx-auto w-full max-w-4xl px-6 py-5 space-y-5">
              <MetaForm />
              <ZoneList />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

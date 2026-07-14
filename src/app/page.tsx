"use client";
import { useState, useEffect } from "react";
import { useNav } from "@/store/nav-store";
import { useReport } from "@/store/report-store";
import { createReport, updateReport } from "@/lib/db";
import { exportXlsx, exportPdf } from "@/lib/export-actions";
import { MetaForm } from "@/components/meta-form";
import { ZoneList } from "@/components/zone-card";
import { Sidebar } from "@/components/sidebar";
import { DocumentList } from "@/components/document-list";
import { SettingsPage } from "@/components/settings-page";
import { Button } from "@/components/ui/button";
import { FileDown, FileText, Save, CheckCircle, ArrowLeft, Eraser } from "lucide-react";
import { toast } from "sonner";
import { nanoid } from "@/lib/utils";

export default function Home() {
  const { view, goDocuments } = useNav();
  const { report, reportId, loadReport, reset } = useReport();
  const [xlsxLoading, setXlsxLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const isSaved = reportId !== null;

  const { client, project, location, inspector, date } = report.meta;
  const isMetaComplete = Boolean(client && project && location && inspector && date);

  // reset to view-only whenever a document is opened
  useEffect(() => { if (view === "editor") setIsEditing(false); }, [view]);

  async function handleCreate() {
    setSaving(true);
    try {
      const id = nanoid();
      await createReport(report, id);
      loadReport(report, id);
      setShowSuccessModal(true);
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
      setIsEditing(false);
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

        {/* ── Header: editor (saved doc) ── */}
        {view === "editor" && (
          <header className="shrink-0 flex items-center gap-3 px-4 py-3 border-b" style={{ background: "#fff", borderColor: "var(--border)" }}>
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={goDocuments}>
              <ArrowLeft className="h-3.5 w-3.5" />
              ย้อนกลับ
            </Button>
            <div className="w-px h-4 bg-border" />
            <span className="font-semibold text-sm truncate" style={{ color: "var(--foreground)" }}>
              {[report.meta.client, report.meta.project].filter(Boolean).join(" - ") || "เอกสาร"}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <Button size="sm" variant="outline" disabled={xlsxLoading} onClick={handleXlsx} className="h-8 text-xs gap-1.5">
                <FileDown className="h-3.5 w-3.5" />
                Export .xlsx
              </Button>
              <Button size="sm" variant="outline" onClick={handlePdf} className="h-8 text-xs gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                Export .pdf
              </Button>
              {isEditing ? (
                <Button size="sm" onClick={handleUpdate} disabled={saving} className="h-8 text-xs gap-1.5">
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "กำลังบันทึก..." : "บันทึก"}
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setIsEditing(true)} className="h-8 text-xs gap-1.5">
                  แก้ไข
                </Button>
              )}
            </div>
          </header>
        )}

        {/* ── Header: create (draft) ── */}
        {view === "create" && (
          <header className="shrink-0 flex items-center gap-3 px-6 py-3 border-b" style={{ background: "#fff", borderColor: "var(--border)" }}>
            <span className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>สร้างเอกสารใหม่</span>
            <div className="ml-auto flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={reset} className="h-8 text-xs gap-1.5" style={{ color: "var(--muted-foreground)" }}>
                <Eraser className="h-3.5 w-3.5" />
                ล้างข้อมูล
              </Button>
              <Button size="sm" onClick={handleCreate} disabled={saving || !isMetaComplete} className="h-8 text-xs gap-1.5">
                <CheckCircle className="h-3.5 w-3.5" />
                {saving ? "กำลังสร้าง..." : "สร้างเอกสาร"}
              </Button>
            </div>
          </header>
        )}

        {/* ── Header: settings ── */}
        {view === "settings" && (
          <header className="shrink-0 flex items-center gap-3 px-6 py-3 border-b" style={{ background: "#fff", borderColor: "var(--border)" }}>
            <span className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>ตั้งค่า</span>
          </header>
        )}

        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          {view === "documents" ? (
            <DocumentList />
          ) : view === "settings" ? (
            <SettingsPage />
          ) : (
            <fieldset disabled={view === "editor" && !isEditing} className="contents">
              <div className="mx-auto w-full max-w-4xl px-6 py-5 space-y-5">
                <MetaForm />
                <ZoneList />
              </div>
            </fieldset>
          )}
        </main>
      </div>
      {/* ── Success modal ── */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.55)" }}>
          <div className="rounded-xl shadow-2xl p-8 flex flex-col items-center gap-5 w-80" style={{ background: "#fff" }}>
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center"
              style={{ background: "var(--primary)" }}
            >
              <CheckCircle className="h-8 w-8 text-white" />
            </div>
            <div className="text-center">
              <div className="font-bold text-base">สร้างเอกสารสำเร็จ</div>
              <div className="text-sm mt-0.5" style={{ color: "var(--muted-foreground)" }}>
                {report.meta.project || report.meta.client}
              </div>
            </div>
            <div className="flex gap-2 w-full">
              <Button variant="outline" size="sm" disabled={xlsxLoading} onClick={handleXlsx} className="flex-1 h-9 gap-1.5">
                <FileDown className="h-3.5 w-3.5" />
                Export .xlsx
              </Button>
              <Button variant="outline" size="sm" onClick={handlePdf} className="flex-1 h-9 gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                Export .pdf
              </Button>
            </div>
            <Button className="w-full" onClick={() => { reset(); setShowSuccessModal(false); }}>
              Done — สร้างเอกสารต่อไป
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

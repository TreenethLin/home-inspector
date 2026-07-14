"use client";
import { useEffect, useState, useCallback } from "react";
import { useNav } from "@/store/nav-store";
import { useReport } from "@/store/report-store";
import { listReports, loadReport, deleteReport, searchReports, type ReportSummary } from "@/lib/db";
import { exportXlsx, exportPdf } from "@/lib/export-actions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FileDown, FileText, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

export function DocumentList() {
  const { goEditor } = useNav();
  const { loadReport: loadIntoStore } = useReport();
  const [rows, setRows] = useState<ReportSummary[]>([]);
  const [query, setQuery] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setRows(query.trim() ? await searchReports(query) : await listReports());
  }, [query]);

  useEffect(() => { refresh(); }, [refresh]);

  async function open(id: string) {
    const report = await loadReport(id);
    if (!report) return;
    loadIntoStore(report, id);
    goEditor(id);
  }

  async function remove(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setConfirmId(id);
  }

  async function confirmDelete() {
    if (!confirmId) return;
    await deleteReport(confirmId);
    setConfirmId(null);
    refresh();
    toast.success("ลบเอกสารแล้ว");
  }

  async function handleExportXlsx(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    const report = await loadReport(id);
    if (!report) return;
    const tid = toast.loading("กำลังสร้างไฟล์ Excel...");
    try { await exportXlsx(report); toast.success("บันทึก .xlsx สำเร็จ", { id: tid }); }
    catch { toast.error("สร้างไฟล์ไม่สำเร็จ", { id: tid }); }
  }

  async function handleExportPdf(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    const report = await loadReport(id);
    if (!report) return;
    exportPdf(report);
    toast.success("เปิดหน้าพิมพ์ PDF แล้ว");
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b flex items-center gap-3" style={{ borderColor: "var(--border)" }}>
        <h1 className="text-base font-semibold" style={{ color: "var(--foreground)" }}>เอกสารทั้งหมด</h1>
        <div className="ml-auto relative w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: "var(--muted-foreground)" }} />
          <Input
            className="pl-8 h-8 text-sm"
            placeholder="ค้นหาลูกค้า โครงการ..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2" style={{ color: "var(--muted-foreground)" }}>
            <FolderOpen className="h-10 w-10 opacity-30" />
            <span className="text-sm">{query ? "ไม่พบเอกสาร" : "ยังไม่มีเอกสาร"}</span>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs font-semibold" style={{ borderColor: "var(--border)", color: "var(--muted-foreground)", background: "var(--secondary)" }}>
                <th className="px-6 py-2">ลูกค้า</th>
                <th className="px-4 py-2">โครงการ</th>
                <th className="px-4 py-2">ที่ตั้ง</th>
                <th className="px-4 py-2">วันที่</th>
                <th className="px-4 py-2">แก้ไขล่าสุด</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => open(r.id)}
                  className="border-b cursor-pointer transition-colors hover:bg-secondary/60"
                  style={{ borderColor: "var(--border)" }}
                >
                  <td className="px-6 py-3 font-medium">{r.client || "—"}</td>
                  <td className="px-4 py-3">{r.project || "—"}</td>
                  <td className="px-4 py-3 text-xs" style={{ color: "var(--muted-foreground)" }}>{r.location || "—"}</td>
                  <td className="px-4 py-3 text-xs" style={{ color: "var(--muted-foreground)" }}>{r.date || "—"}</td>
                  <td className="px-4 py-3 text-xs" style={{ color: "var(--muted-foreground)" }}>
                    {new Date(r.updated_at).toLocaleDateString("th-TH")}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={(e) => handleExportXlsx(r.id, e)} title="Export .xlsx">
                        <FileDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={(e) => handleExportPdf(r.id, e)} title="Export .pdf">
                        <FileText className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={(e) => remove(r.id, e)} title="ลบ" style={{ color: "var(--muted-foreground)" }}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Delete confirm modal ── */}
      {confirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.55)" }}>
          <div className="rounded-xl shadow-2xl p-8 flex flex-col items-center gap-5 w-80" style={{ background: "#fff" }}>
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center"
              style={{ background: "#fee2e2" }}
            >
              <Trash2 className="h-7 w-7" style={{ color: "#dc2626" }} />
            </div>
            <div className="text-center">
              <div className="font-bold text-base">ลบเอกสารนี้?</div>
              <div className="text-sm mt-1" style={{ color: "var(--muted-foreground)" }}>
                การดำเนินการนี้ไม่สามารถย้อนกลับได้
              </div>
            </div>
            <div className="flex gap-2 w-full">
              <Button variant="outline" className="flex-1" onClick={() => setConfirmId(null)}>
                ยกเลิก
              </Button>
              <Button className="flex-1" style={{ background: "#dc2626" }} onClick={confirmDelete}>
                ลบ
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FolderOpen({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9.75h16.5m-16.5 0A2.25 2.25 0 0 1 6 7.5h3.879a2.25 2.25 0 0 1 1.59.659l.659.659A2.25 2.25 0 0 0 13.719 9.5H18a2.25 2.25 0 0 1 2.25 2.25v6.75A2.25 2.25 0 0 1 18 20.75H6a2.25 2.25 0 0 1-2.25-2.25V9.75Z" />
    </svg>
  );
}

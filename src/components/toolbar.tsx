"use client";
import { useReport } from "@/store/report-store";
import { Button } from "@/components/ui/button";
import { FileDown, FileText, Save, FolderOpen, Plus, RotateCcw } from "lucide-react";
import { ROOM_TYPES } from "@/lib/constants";
import { exportXlsx, exportPdf, saveJob, openJob } from "@/lib/export-actions";

export function Toolbar() {
  const { report, addZone, loadReport, reset } = useReport();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" onClick={() => addZone(ROOM_TYPES[0].key)}>
        <Plus /> เพิ่ม zone
      </Button>
      <Button variant="outline" size="sm" onClick={() => saveJob(report)}>
        <Save /> บันทึกงาน
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={async () => {
          const r = await openJob();
          if (r) loadReport(r);
        }}
      >
        <FolderOpen /> เปิดงาน
      </Button>
      <Button variant="ghost" size="sm" onClick={reset}>
        <RotateCcw /> งานใหม่
      </Button>
      <div className="ml-auto flex gap-2">
        <Button size="sm" onClick={() => exportXlsx(report)}>
          <FileDown /> Export .xlsx
        </Button>
        <Button size="sm" variant="secondary" onClick={() => exportPdf(report)}>
          <FileText /> Export .pdf
        </Button>
      </div>
    </div>
  );
}

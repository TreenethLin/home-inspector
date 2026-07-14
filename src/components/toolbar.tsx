"use client";
import { useReport } from "@/store/report-store";
import { Button } from "@/components/ui/button";
import { Save, FolderOpen, RotateCcw } from "lucide-react";
import { saveJob, openJob } from "@/lib/export-actions";

export function Toolbar() {
  const { report, loadReport, reset } = useReport();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        className="h-8 bg-card"
        onClick={async () => {
          const r = await openJob();
          if (r) loadReport(r);
        }}
      >
        <FolderOpen className="h-3.5 w-3.5" />
        เปิดงาน
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="h-8 bg-card"
        onClick={() => saveJob(report)}
      >
        <Save className="h-3.5 w-3.5" />
        บันทึกงาน
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="h-8"
        style={{ color: "var(--muted-foreground)" }}
        onClick={reset}
      >
        <RotateCcw className="h-3.5 w-3.5" />
        งานใหม่
      </Button>
    </div>
  );
}

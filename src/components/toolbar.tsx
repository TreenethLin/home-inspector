"use client";
import { useState } from "react";
import { useReport } from "@/store/report-store";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Save, FolderOpen, Plus, RotateCcw } from "lucide-react";
import { ROOM_TYPES } from "@/lib/constants";
import type { RoomType } from "@/lib/types";
import { saveJob, openJob } from "@/lib/export-actions";

export function Toolbar() {
  const { report, addZone, loadReport, reset } = useReport();
  const [newRoom, setNewRoom] = useState<RoomType>(ROOM_TYPES[0].key);

  return (
    <div
      className="flex flex-wrap items-center gap-2 rounded-lg border px-4 py-2.5"
      style={{ background: "var(--secondary)", borderColor: "var(--border)" }}
    >
      {/* Add zone — primary action */}
      <Select value={newRoom} onValueChange={(v) => setNewRoom(v as RoomType)}>
        <SelectTrigger
          className="h-8 w-36 text-sm"
          style={{ background: "#fff", borderColor: "var(--border)" }}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ROOM_TYPES.map((rt) => (
            <SelectItem key={rt.key} value={rt.key}>
              {rt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button size="sm" className="h-8" onClick={() => addZone(newRoom)}>
        <Plus className="h-3.5 w-3.5" />
        เพิ่ม zone
      </Button>

      <div className="w-px h-5 self-center" style={{ background: "var(--border)" }} />

      {/* File operations */}
      <Button
        variant="outline"
        size="sm"
        className="h-8 bg-white"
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
        className="h-8 bg-white"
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

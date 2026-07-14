"use client";
import { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { useReport } from "@/store/report-store";
import type { Item } from "@/lib/types";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Trash2, ImagePlus, ZoomIn, X } from "lucide-react";
import { STATUSES, PASS } from "@/lib/constants";
import { pickPhotos } from "@/lib/tauri-bridge";
import { useSettings } from "@/store/settings-store";
import { ComboInput } from "@/components/combo-input";
import { DatePicker } from "@/components/date-picker";

function statusBorderClass(s: string) {
  if (s.includes("ผ่าน"))        return "item-pass";
  if (s.includes("รอแก้ไข"))     return "item-wait";
  if (s.includes("แก้ไขเสร็จ"))  return "item-done";
  if (s.includes("แก้ไขใหม่"))   return "item-redo";
  return "item-other";
}

const STATUS_COLOR: Record<string, string> = {
  "● ผ่าน":        "var(--status-pass)",
  "● รอแก้ไข":    "var(--status-wait)",
  "● แก้ไขเสร็จ": "var(--status-done)",
  "● แก้ไขใหม่":  "var(--status-redo)",
  "● อื่นๆ":      "var(--muted-foreground)",
};

export function ItemRow({
  zoneId,
  item,
  itemIndex,
}: {
  zoneId: string;
  item: Item;
  itemIndex: number;
}) {
  const { updateItem, removeItem } = useReport();
  const { settings } = useSettings();
  const nonPass = item.status !== PASS;
  const [lightbox, setLightbox] = useState(false);

  // Stable object URL — recreated only when photo data changes
  const photoUrl = useMemo(
    () =>
      item.photo
        ? URL.createObjectURL(
            new Blob([item.photo], { type: `image/${item.photoType ?? "jpeg"}` }),
          )
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [item.photo],
  );

  // Close lightbox on Escape
  useEffect(() => {
    if (!lightbox) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") setLightbox(false); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [lightbox]);

  return (
    <div className={`px-4 py-3 ${statusBorderClass(item.status)}`} style={{ background: "#fff" }}>
      {/* Row 1: index + photo + fields + delete */}
      <div className="flex items-start gap-3">

        {/* Item number */}
        <span
          className="shrink-0 mt-1.5 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
          style={{ background: "var(--secondary)", color: "var(--primary)" }}
        >
          {itemIndex + 1}
        </span>

        {/* ── Photo column ── */}
        <div className="shrink-0 flex flex-col items-center gap-1">
          {photoUrl ? (
            /* Thumbnail: click → lightbox */
            <div className="relative group cursor-pointer" onClick={() => setLightbox(true)}>
              <img
                src={photoUrl}
                alt="photo"
                className="h-20 w-20 rounded border object-cover"
                style={{ borderColor: "var(--border)" }}
              />
              <div className="absolute inset-0 rounded bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <ZoomIn className="h-6 w-6 text-white drop-shadow" />
              </div>
            </div>
          ) : (
            /* Empty state upload button */
            <button
              type="button"
              onClick={async () => {
                const photos = await pickPhotos();
                if (photos[0]) updateItem(zoneId, item.id, { photo: photos[0].buffer, photoType: photos[0].type });
              }}
              className="h-20 w-20 rounded border border-dashed flex flex-col items-center justify-center gap-1 transition-colors hover:bg-secondary"
              style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}
            >
              <ImagePlus className="h-5 w-5" />
              <span className="text-[10px]">อัพโหลดรูป</span>
            </button>
          )}

          {/* Change photo link (only when photo exists) */}
          {photoUrl && (
            <button
              type="button"
              onClick={async () => {
                const photos = await pickPhotos();
                if (photos[0]) updateItem(zoneId, item.id, { photo: photos[0].buffer, photoType: photos[0].type });
              }}
              className="text-[10px] underline"
              style={{ color: "var(--muted-foreground)" }}
            >
              เปลี่ยนรูป
            </button>
          )}
        </div>

        {/* Main fields */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-[1fr_160px_1fr] gap-2">
          <div className="grid gap-1">
            <label className="text-xs font-semibold" style={{ color: "var(--muted-foreground)" }}>
              รายการแก้ไข
            </label>
            <Input
              value={item.desc}
              onChange={(e) => updateItem(zoneId, item.id, { desc: e.target.value })}
              className="h-8 text-sm"
              style={{ borderColor: "var(--border)" }}
            />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-semibold" style={{ color: "var(--muted-foreground)" }}>
              สถานะ
            </label>
            <Select
              value={item.status}
              onValueChange={(v) => updateItem(zoneId, item.id, { status: v as Item["status"] })}
            >
              <SelectTrigger
                className="h-8 text-sm font-medium"
                style={{ color: STATUS_COLOR[item.status] ?? "inherit", borderColor: "var(--border)" }}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s} style={{ color: STATUS_COLOR[s] ?? "inherit" }}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-semibold" style={{ color: "var(--muted-foreground)" }}>
              หมายเหตุ
            </label>
            <Input
              value={item.note}
              onChange={(e) => updateItem(zoneId, item.id, { note: e.target.value })}
              className="h-8 text-sm"
              style={{ borderColor: "var(--border)" }}
            />
          </div>
        </div>

        {/* Delete */}
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 mt-5 shrink-0"
          style={{ color: "var(--muted-foreground)" }}
          onClick={() => removeItem(zoneId, item.id)}
          aria-label="ลบรายการ"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      {/* Row 2: non-pass extra fields */}
      {nonPass && (
        <div
          className="mt-3 ml-9 grid grid-cols-2 md:grid-cols-4 gap-2 pt-2.5 border-t"
          style={{ borderColor: "var(--border)" }}
        >
          {/* cause */}
          <div className="grid gap-1">
            <label className="text-xs font-semibold" style={{ color: "var(--muted-foreground)" }}>สาเหตุปัญหา</label>
            <Input
              value={item.cause}
              onChange={(e) => updateItem(zoneId, item.id, { cause: e.target.value })}
              className="h-8 text-sm"
              style={{ borderColor: "var(--border)" }}
            />
          </div>

          {/* fixer — combobox */}
          <div className="grid gap-1">
            <label className="text-xs font-semibold" style={{ color: "var(--muted-foreground)" }}>ผู้แก้ไข</label>
            <div className="rounded-md border text-sm" style={{ borderColor: "var(--border)" }}>
              <ComboInput
                value={item.fixer}
                onChange={(v) => updateItem(zoneId, item.id, { fixer: v })}
                options={settings.fixers}
                placeholder="ชื่อผู้แก้ไข"
              />
            </div>
          </div>

          {/* notified */}
          <div className="grid gap-1">
            <label className="text-xs font-semibold" style={{ color: "var(--muted-foreground)" }}>วันที่แจ้ง</label>
            <DatePicker
              value={item.notified}
              onChange={(v) => updateItem(zoneId, item.id, { notified: v })}
            />
          </div>

          {/* due */}
          <div className="grid gap-1">
            <label className="text-xs font-semibold" style={{ color: "var(--muted-foreground)" }}>กำหนดแล้วเสร็จ</label>
            <DatePicker
              value={item.due}
              onChange={(v) => updateItem(zoneId, item.id, { due: v })}
            />
          </div>
        </div>
      )}

      {/* ── Lightbox overlay — portal to body so fieldset disabled doesn't block it ── */}
      {lightbox && photoUrl && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.85)" }}
          onClick={() => setLightbox(false)}
        >
          <button
            className="absolute top-4 right-4 rounded-full p-1.5 transition-colors"
            style={{ background: "rgba(255,255,255,0.2)", color: "#fff" }}
            onClick={() => setLightbox(false)}
            aria-label="ปิด"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={photoUrl}
            alt="photo full size"
            className="max-w-[90vw] max-h-[90vh] object-contain rounded shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>,
        document.body,
      )}
    </div>
  );
}

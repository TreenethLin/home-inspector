"use client";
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
import { Trash2, ImagePlus } from "lucide-react";
import { STATUSES, PASS } from "@/lib/constants";
import { pickPhotos } from "@/lib/tauri-bridge";

function statusBorderClass(s: string) {
  if (s.includes("ผ่าน"))        return "item-pass";
  if (s.includes("รอแก้ไข"))     return "item-wait";
  if (s.includes("แก้ไขเสร็จ"))  return "item-done";
  if (s.includes("แก้ไขใหม่"))   return "item-redo";
  return "item-other";
}

const STATUS_COLOR: Record<string, string> = {
  "● ผ่าน":         "var(--status-pass)",
  "● รอแก้ไข":     "var(--status-wait)",
  "● แก้ไขเสร็จ":  "var(--status-done)",
  "● แก้ไขใหม่":   "var(--status-redo)",
  "● อื่นๆ":       "var(--muted-foreground)",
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
  const nonPass = item.status !== PASS;

  return (
    <div className={`px-4 py-3 ${statusBorderClass(item.status)}`} style={{ background: "#fff" }}>
      {/* Row 1: index + photo + desc + status + note + delete */}
      <div className="flex items-start gap-3">
        {/* Item number */}
        <span
          className="shrink-0 mt-1.5 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
          style={{ background: "var(--secondary)", color: "var(--primary)" }}
        >
          {itemIndex + 1}
        </span>

        {/* Photo */}
        <div className="shrink-0 flex flex-col items-center gap-1">
          <input
            type="file"
            id={`up-${item.id}`}
            className="hidden"
            accept="image/jpeg,image/png"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              updateItem(zoneId, item.id, {
                photo: await f.arrayBuffer(),
                photoType: f.type === "image/png" ? "png" : "jpeg",
              });
            }}
          />
          {item.photo ? (
            <button
              type="button"
              onClick={() => document.getElementById(`up-${item.id}`)?.click()}
              className="block rounded overflow-hidden border"
              style={{ borderColor: "var(--border)" }}
            >
              <img
                src={URL.createObjectURL(new Blob([item.photo]))}
                alt="photo"
                className="h-14 w-14 object-cover"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => document.getElementById(`up-${item.id}`)?.click()}
              className="h-14 w-14 rounded border border-dashed flex flex-col items-center justify-center gap-0.5 transition-colors hover:bg-secondary"
              style={{ borderColor: "var(--border)", color: "var(--muted-foreground)" }}
            >
              <ImagePlus className="h-4 w-4" />
              <span className="text-[10px]">รูป</span>
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              const photos = await pickPhotos();
              if (photos[0])
                updateItem(zoneId, item.id, {
                  photo: photos[0].buffer,
                  photoType: photos[0].type,
                });
            }}
            className="text-[10px] underline"
            style={{ color: "var(--muted-foreground)" }}
          >
            โฟลเดอร์
          </button>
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
                style={{
                  color: STATUS_COLOR[item.status] ?? "inherit",
                  borderColor: "var(--border)",
                }}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem
                    key={s}
                    value={s}
                    style={{ color: STATUS_COLOR[s] ?? "inherit" }}
                  >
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
          {(
            [
              ["cause",     "สาเหตุปัญหา",    "text"],
              ["fixer",     "ผู้แก้ไข",        "text"],
              ["notified",  "วันที่แจ้ง",      "date"],
              ["due",       "กำหนดแล้วเสร็จ", "date"],
            ] as const
          ).map(([k, l, t]) => (
            <div key={k} className="grid gap-1">
              <label className="text-xs font-semibold" style={{ color: "var(--muted-foreground)" }}>
                {l}
              </label>
              <Input
                type={t}
                value={item[k]}
                onChange={(e) => updateItem(zoneId, item.id, { [k]: e.target.value })}
                className="h-8 text-sm"
                style={{ borderColor: "var(--border)" }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

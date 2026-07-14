"use client";
import { useReport } from "@/store/report-store";
import type { Item } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export function ItemRow({ zoneId, item }: { zoneId: string; item: Item }) {
  const { updateItem, removeItem } = useReport();
  const nonPass = item.status !== PASS;

  return (
    <div className="rounded-md border p-3 space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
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
        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={() => document.getElementById(`up-${item.id}`)?.click()}
        >
          <ImagePlus /> รูป
        </Button>
        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={async () => {
            const photos = await pickPhotos();
            if (photos[0]) updateItem(zoneId, item.id, { photo: photos[0].buffer, photoType: photos[0].type });
          }}
        >
          เลือกจากโฟลเดอร์
        </Button>
        {item.photo && (
          <img
            src={URL.createObjectURL(new Blob([item.photo]))}
            alt=""
            className="h-12 w-12 rounded object-cover"
          />
        )}
        <div className="ml-auto">
          <Button variant="ghost" size="sm" onClick={() => removeItem(zoneId, item.id)}>
            <Trash2 />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_180px_1fr] gap-2">
        <div className="grid gap-1">
          <Label>รายการแก้ไข</Label>
          <Input
            value={item.desc}
            onChange={(e) => updateItem(zoneId, item.id, { desc: e.target.value })}
          />
        </div>
        <div className="grid gap-1">
          <Label>สถานะ</Label>
          <Select
            value={item.status}
            onValueChange={(v) => updateItem(zoneId, item.id, { status: v as Item["status"] })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1">
          <Label>หมายเหตุ</Label>
          <Input
            value={item.note}
            onChange={(e) => updateItem(zoneId, item.id, { note: e.target.value })}
          />
        </div>
      </div>

      {nonPass && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {(
            [
              ["cause", "สาเหตุปัญหา"],
              ["fixer", "ผู้แก้ไข"],
              ["notified", "วันที่แจ้ง"],
              ["due", "กำหนดแล้วเสร็จ"],
            ] as const
          ).map(([k, l]) => (
            <div key={k} className="grid gap-1">
              <Label>{l}</Label>
              <Input
                value={item[k]}
                onChange={(e) => updateItem(zoneId, item.id, { [k]: e.target.value })}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

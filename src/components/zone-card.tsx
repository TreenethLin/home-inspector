"use client";
import { useState } from "react";
import { useReport } from "@/store/report-store";
import type { Zone, RoomType } from "@/lib/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ROOM_TYPES, CATEGORIES } from "@/lib/constants";
import { ItemRow } from "./item-row";
import { Plus, Trash2 } from "lucide-react";

function toggle(arr: string[], v: string) {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
}

// Radix SelectValue doesn't resolve label text until SelectContent mounts (SSR mismatch).
// Render the label ourselves and skip SelectValue to guarantee correct Thai display.
function RoomTypeSelect({
  value,
  onChange,
}: {
  value: Zone["roomType"];
  onChange: (v: Zone["roomType"]) => void;
}) {
  const label = ROOM_TYPES.find((rt) => rt.key === value)?.label ?? value;
  return (
    <Select value={value} onValueChange={(v) => onChange(v as Zone["roomType"])}>
      <SelectTrigger
        className="w-36 h-8 text-sm font-medium"
        style={{ background: "#fff", borderColor: "var(--border)" }}
      >
        <span className="truncate">{label}</span>
      </SelectTrigger>
      <SelectContent>
        {ROOM_TYPES.map((rt) => (
          <SelectItem key={rt.key} value={rt.key}>
            {rt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function ZoneCard({ zone, index }: { zone: Zone; index: number }) {
  const { updateZone, removeZone, addItem } = useReport();
  const zoneNum = String(index + 1).padStart(2, "0");

  return (
    <div
      className="rounded-lg border overflow-hidden"
      style={{ borderColor: "var(--border)", borderLeft: "3px solid var(--primary)" }}
    >
      {/* Zone header */}
      <div
        className="flex items-center gap-3 px-4 py-2.5"
        style={{ background: "var(--secondary)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="zone-tab" aria-label={`Zone ${zoneNum}`}>Z{zoneNum}</div>

        <RoomTypeSelect
          value={zone.roomType}
          onChange={(v) => updateZone(zone.id, { roomType: v })}
        />

        <Input
          className="flex-1 h-8 text-sm"
          style={{ background: "#fff", borderColor: "var(--border)" }}
          placeholder={`เช่น ${zoneNum}) ห้องนอน - 1`}
          value={zone.name}
          onChange={(e) => updateZone(zone.id, { name: e.target.value })}
        />

        {zone.items.length > 0 && (
          <span
            className="shrink-0 text-xs px-2 py-0.5 rounded-full font-medium"
            style={{ background: "var(--primary)", color: "#fff", opacity: 0.85 }}
          >
            {zone.items.length} รายการ
          </span>
        )}

        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 shrink-0"
          style={{ color: "var(--muted-foreground)" }}
          onClick={() => removeZone(zone.id)}
          aria-label="ลบ zone"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      {/* Category toggles */}
      <div
        className="flex flex-wrap gap-1.5 px-4 py-2.5"
        style={{ borderBottom: "1px solid var(--border)", background: "#fafcff" }}
      >
        <span className="text-xs font-semibold self-center mr-1" style={{ color: "var(--muted-foreground)" }}>
          หมวดงาน:
        </span>
        {CATEGORIES.map((c) => {
          const active = zone.categories.includes(c.code);
          return (
            <button
              key={c.code}
              type="button"
              onClick={() => updateZone(zone.id, { categories: toggle(zone.categories, c.code) })}
              className="text-xs px-2.5 py-0.5 rounded-full border transition-colors"
              style={{
                background: active ? "var(--primary)" : "#fff",
                color: active ? "#fff" : "var(--primary)",
                borderColor: "var(--primary)",
                fontWeight: active ? 700 : 400,
              }}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {/* Items */}
      <div className="divide-y divide-border">
        {zone.items.map((it, i) => (
          <ItemRow key={it.id} zoneId={zone.id} item={it} itemIndex={i} />
        ))}
      </div>

      {/* Add item */}
      <div
        className="px-4 py-2.5"
        style={{
          borderTop: zone.items.length > 0 ? "1px solid var(--border)" : "none",
          background: "#fafcff",
        }}
      >
        <Button
          variant="outline"
          size="sm"
          className="h-7 text-xs"
          style={{ background: "#fff", borderColor: "var(--border)" }}
          onClick={() => addItem(zone.id)}
        >
          <Plus className="h-3 w-3" />
          เพิ่มรายการ
        </Button>
      </div>
    </div>
  );
}

// Add-zone control shown below all zone cards
function AddZoneRow() {
  const { addZone } = useReport();
  const [newRoom, setNewRoom] = useState<RoomType>(ROOM_TYPES[0].key);
  const label = ROOM_TYPES.find((rt) => rt.key === newRoom)?.label ?? newRoom;

  return (
    <div
      className="flex items-center gap-3 rounded-lg border-2 border-dashed px-4 py-3"
      style={{ borderColor: "var(--border)" }}
    >
      <Select value={newRoom} onValueChange={(v) => setNewRoom(v as RoomType)}>
        <SelectTrigger
          className="h-9 w-40 text-sm"
          style={{ background: "var(--card)", borderColor: "var(--border)" }}
        >
          <span className="truncate">{label}</span>
        </SelectTrigger>
        <SelectContent>
          {ROOM_TYPES.map((rt) => (
            <SelectItem key={rt.key} value={rt.key}>
              {rt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button size="sm" className="h-9 px-4" onClick={() => addZone(newRoom)}>
        <Plus className="h-4 w-4" />
        เพิ่ม zone
      </Button>

      <span className="text-xs" style={{ color: "var(--muted-foreground)" }}>
        เลือกประเภทห้อง แล้วกดเพิ่ม
      </span>
    </div>
  );
}

export function ZoneList() {
  const { report } = useReport();
  return (
    <div className="space-y-4">
      {report.zones.map((z, i) => (
        <ZoneCard key={z.id} zone={z} index={i} />
      ))}
      <AddZoneRow />
    </div>
  );
}

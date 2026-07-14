"use client";
import { useReport } from "@/store/report-store";
import type { Zone } from "@/lib/types";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ROOM_TYPES, CATEGORIES } from "@/lib/constants";
import { ItemRow } from "./item-row";
import { Plus, Trash2 } from "lucide-react";

function toggle(arr: string[], v: string) {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
}

function ZoneCard({ zone }: { zone: Zone }) {
  const { updateZone, removeZone, addItem } = useReport();
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2 space-y-0 pb-3">
        <Select
          value={zone.roomType}
          onValueChange={(v) => updateZone(zone.id, { roomType: v as Zone["roomType"] })}
        >
          <SelectTrigger className="w-40">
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
        <Input
          className="flex-1"
          placeholder="ชื่อ zone เช่น 01) ห้องนอน - 1"
          value={zone.name}
          onChange={(e) => updateZone(zone.id, { name: e.target.value })}
        />
        <Button variant="ghost" size="sm" onClick={() => removeZone(zone.id)}>
          <Trash2 />
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <Label className="text-xs text-muted-foreground mb-2 block">หมวดงาน</Label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <Button
                key={c.code}
                type="button"
                size="sm"
                variant={zone.categories.includes(c.code) ? "default" : "outline"}
                onClick={() => updateZone(zone.id, { categories: toggle(zone.categories, c.code) })}
              >
                {c.label}
              </Button>
            ))}
          </div>
        </div>
        {zone.items.map((it) => (
          <ItemRow key={it.id} zoneId={zone.id} item={it} />
        ))}
        <Button variant="outline" size="sm" onClick={() => addItem(zone.id)}>
          <Plus /> เพิ่มรายการ
        </Button>
      </CardContent>
    </Card>
  );
}

export function ZoneList() {
  const { report } = useReport();
  return (
    <div className="space-y-4">
      {report.zones.map((z) => (
        <ZoneCard key={z.id} zone={z} />
      ))}
    </div>
  );
}

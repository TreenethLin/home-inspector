"use client";
import { useState } from "react";
import { CalendarIcon } from "lucide-react";
import { th } from "date-fns/locale/th";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  value: string;             // "YYYY-MM-DD" or ""
  onChange: (v: string) => void;
  className?: string;
  inline?: boolean;          // true = fill cell (no border, transparent bg)
}

function toDate(iso: string): Date | undefined {
  if (!iso) return undefined;
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function display(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function DatePicker({ value, onChange, className, inline }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        className={
          inline
            ? cn("flex items-center gap-2 w-full h-9 px-3 text-sm text-left", !value && "text-muted-foreground", className)
            : cn(buttonVariants({ variant: "outline" }), "justify-start text-left font-normal gap-2 h-8 text-sm w-full", !value && "text-muted-foreground", className)
        }
        style={inline ? { background: "transparent" } : undefined}
      >
        <CalendarIcon className="h-3.5 w-3.5 shrink-0 opacity-50" />
        {value ? display(value) : "เลือกวันที่"}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={toDate(value)}
          onSelect={(date) => {
            onChange(date ? toIso(date) : "");
            setOpen(false);
          }}
          locale={th}
        />
      </PopoverContent>
    </Popover>
  );
}

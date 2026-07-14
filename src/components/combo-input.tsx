"use client";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface Props {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
}

export function ComboInput({ value, onChange, options, placeholder, className, style }: Props) {
  const [open, setOpen] = useState(false);
  const filtered = options.filter((o) => o.toLowerCase().includes((value || "").toLowerCase()));
  const show = open && filtered.length > 0;

  return (
    <div className={cn("relative w-full", className)} style={style}>
      <Input
        value={value}
        onChange={(e) => { onChange(e.target.value); setOpen(true); }}
        onFocus={() => { if (options.length > 0) setOpen(true); }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        placeholder={placeholder}
        className="rounded-none border-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 text-sm h-9"
        style={{ background: "transparent" }}
      />
      {show && (
        <div
          className="absolute left-0 right-0 z-50 mt-0.5 rounded-md border shadow-lg overflow-hidden"
          style={{ top: "100%", background: "#fff", borderColor: "var(--border)" }}
        >
          {filtered.map((opt) => (
            <button
              key={opt}
              type="button"
              className="w-full text-left px-3 py-1.5 text-sm transition-colors hover:bg-accent"
              onMouseDown={(e) => { e.preventDefault(); onChange(opt); setOpen(false); }}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

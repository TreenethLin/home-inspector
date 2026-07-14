"use client";
import { useState } from "react";
import { useSettings } from "@/store/settings-store";
import { pickPhotos } from "@/lib/tauri-bridge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Plus, Upload } from "lucide-react";

function bufToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  const CHUNK = 8192;
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK)
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return btoa(binary);
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border overflow-hidden" style={{ borderColor: "var(--border)" }}>
      <div className="px-4 py-2" style={{ background: "var(--primary)", color: "#fff" }}>
        <div className="text-sm font-semibold">{title}</div>
      </div>
      <div className="p-4" style={{ background: "#fff" }}>{children}</div>
    </section>
  );
}

function PersonList({
  items,
  onAdd,
  onRemove,
}: {
  items: string[];
  onAdd: (v: string) => void;
  onRemove: (v: string) => void;
}) {
  const [val, setVal] = useState("");
  function add() { if (!val.trim()) return; onAdd(val); setVal(""); }
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          className="h-8 text-sm"
          placeholder="ชื่อ..."
        />
        <Button size="sm" variant="outline" onClick={add} className="h-8 gap-1">
          <Plus className="h-3.5 w-3.5" /> เพิ่ม
        </Button>
      </div>
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {items.map((name) => (
            <span
              key={name}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
              style={{ background: "var(--secondary)", color: "var(--foreground)" }}
            >
              {name}
              <button
                type="button"
                onClick={() => onRemove(name)}
                className="rounded-full hover:opacity-70"
                style={{ color: "var(--muted-foreground)" }}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function SettingsPage() {
  const { settings, setCompany, addInspector, removeInspector, addFixer, removeFixer } = useSettings();

  async function uploadLogo() {
    const photos = await pickPhotos();
    if (photos[0]) {
      setCompany({ logo: bufToBase64(photos[0].buffer), logoType: photos[0].type });
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-5 space-y-5">

      {/* Company */}
      <Section title="บริษัท">
        <div className="space-y-4">
          <div
            className="text-xs px-3 py-2 rounded-md"
            style={{ background: "var(--secondary)", color: "var(--muted-foreground)" }}
          >
            ข้อมูลส่วนบริษัทยังไม่แสดงในเอกสาร PDF และ Excel ในขณะนี้
          </div>
          {/* Logo */}
          <div className="flex items-center gap-4">
            <div
              className="w-28 h-16 rounded border flex items-center justify-center overflow-hidden shrink-0"
              style={{ borderColor: "var(--border)", background: "var(--secondary)" }}
            >
              {settings.company.logo ? (
                <img
                  src={`data:image/${settings.company.logoType ?? "jpeg"};base64,${settings.company.logo}`}
                  alt="logo"
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <span className="text-xs" style={{ color: "var(--muted-foreground)" }}>ไม่มี Logo</span>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={uploadLogo} className="gap-1.5">
                <Upload className="h-3.5 w-3.5" />
                {settings.company.logo ? "เปลี่ยน Logo" : "อัพโหลด Logo"}
              </Button>
              {settings.company.logo && (
                <Button variant="ghost" size="sm" onClick={() => setCompany({ logo: undefined, logoType: undefined })}
                  style={{ color: "var(--muted-foreground)" }}>
                  ลบ
                </Button>
              )}
            </div>
          </div>

          {/* Fields */}
          {([
            ["name",    "ชื่อบริษัท"],
            ["address", "ที่อยู่"],
            ["phone",   "เบอร์ติดต่อ"],
          ] as const).map(([k, label]) => (
            <div key={k} className="flex items-center gap-3">
              <span className="text-xs font-semibold w-24 shrink-0" style={{ color: "var(--muted-foreground)" }}>
                {label}
              </span>
              <Input
                value={settings.company[k]}
                onChange={(e) => setCompany({ [k]: e.target.value })}
                className="h-8 text-sm"
              />
            </div>
          ))}
        </div>
      </Section>

      {/* Inspectors */}
      <Section title="ผู้ตรวจสอบ">
        <PersonList items={settings.inspectors} onAdd={addInspector} onRemove={removeInspector} />
      </Section>

      {/* Fixers */}
      <Section title="ผู้แก้ไข">
        <PersonList items={settings.fixers} onAdd={addFixer} onRemove={removeFixer} />
      </Section>

    </div>
  );
}

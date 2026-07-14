"use client";
import { useNav } from "@/store/nav-store";
import { FilePlus2, FolderOpen, Settings } from "lucide-react";

export function Sidebar() {
  const { view, goCreate, goDocuments, goSettings } = useNav();

  function navBtn(
    label: string,
    Icon: React.ElementType,
    active: boolean,
    onClick: () => void,
  ) {
    return (
      <button
        key={label}
        type="button"
        onClick={onClick}
        className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium text-left transition-colors"
        style={{
          background: active ? "var(--primary)" : "transparent",
          color: active ? "#fff" : "var(--foreground)",
        }}
      >
        <Icon className="h-4 w-4 shrink-0" />
        {label}
      </button>
    );
  }

  return (
    <aside
      className="flex flex-col w-44 shrink-0 border-r h-full"
      style={{ background: "var(--secondary)", borderColor: "var(--border)" }}
    >
      {/* Logo */}
      <div
        className="px-4 py-4 border-b"
        style={{ borderColor: "var(--border)", background: "var(--primary)" }}
      >
        <span className="text-xs tracking-widest text-white/60 uppercase block">Inspector</span>
        <span className="text-sm font-semibold text-white leading-tight">รายงานตรวจสอบบ้าน</span>
      </div>

      {/* Main nav */}
      <nav className="flex flex-col gap-1 p-2 flex-1">
        {navBtn("สร้าง",   FilePlus2,  view === "create", goCreate)}
        {navBtn("เอกสาร", FolderOpen, view === "documents" || view === "editor",
          goDocuments)}
      </nav>

      {/* Bottom: settings */}
      <div className="p-2 border-t" style={{ borderColor: "var(--border)" }}>
        {navBtn("ตั้งค่า", Settings, view === "settings", goSettings)}
      </div>
    </aside>
  );
}

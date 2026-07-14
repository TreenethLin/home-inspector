"use client";
import { useNav } from "@/store/nav-store";
import { useReport } from "@/store/report-store";
import { FilePlus2, FolderOpen } from "lucide-react";

const NAV = [
  { id: "create",    label: "สร้าง",    icon: FilePlus2 },
  { id: "documents", label: "เอกสาร",   icon: FolderOpen },
] as const;

export function Sidebar() {
  const { view, goCreate, goDocuments } = useNav();
  const { reset } = useReport();

  function navigate(id: typeof NAV[number]["id"]) {
    if (id === "create") { reset(); goCreate(); }
    else goDocuments();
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

      {/* Nav items */}
      <nav className="flex flex-col gap-1 p-2 flex-1">
        {NAV.map(({ id, label, icon: Icon }) => {
          const active = view === id || (view === "editor" && id === "documents");
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigate(id)}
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
        })}
      </nav>
    </aside>
  );
}

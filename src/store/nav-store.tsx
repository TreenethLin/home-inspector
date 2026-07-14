"use client";
import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

export type View = "create" | "documents" | "editor" | "settings";

interface NavCtx {
  view: View;
  activeReportId: string | null; // null = draft
  goCreate: () => void;
  goDocuments: () => void;
  goEditor: (id: string) => void;
  goSettings: () => void;
}

const C = createContext<NavCtx | null>(null);

export function NavProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View>("create");
  const [activeReportId, setActiveReportId] = useState<string | null>(null);

  const goCreate    = useCallback(() => { setView("create");    setActiveReportId(null); }, []);
  const goDocuments = useCallback(() => { setView("documents"); setActiveReportId(null); }, []);
  const goEditor    = useCallback((id: string) => { setView("editor"); setActiveReportId(id); }, []);
  const goSettings  = useCallback(() => { setView("settings"); setActiveReportId(null); }, []);

  return <C.Provider value={{ view, activeReportId, goCreate, goDocuments, goEditor, goSettings }}>{children}</C.Provider>;
}

export function useNav() {
  const v = useContext(C);
  if (!v) throw new Error("useNav must be inside NavProvider");
  return v;
}

"use client";
import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import type { Report, Zone, Item, RoomType } from "@/lib/types";
import { emptyReport, newZone, newItem } from "@/lib/constants";

interface Ctx {
  report: Report;
  setMeta: (k: keyof Report["meta"], v: string) => void;
  addZone: (rt: RoomType) => void;
  updateZone: (id: string, patch: Partial<Zone>) => void;
  removeZone: (id: string) => void;
  addItem: (zoneId: string) => void;
  updateItem: (zoneId: string, itemId: string, patch: Partial<Item>) => void;
  removeItem: (zoneId: string, itemId: string) => void;
  loadReport: (r: Report) => void;
  reset: () => void;
}

const C = createContext<Ctx | null>(null);

export function ReportProvider({ children }: { children: ReactNode }) {
  const [report, setReport] = useState<Report>(emptyReport);

  const setMeta = useCallback((k: keyof Report["meta"], v: string) =>
    setReport((r) => ({ ...r, meta: { ...r.meta, [k]: v } })), []);

  const addZone = useCallback((rt: RoomType) =>
    setReport((r) => ({ ...r, zones: [...r.zones, newZone(rt)] })), []);

  const updateZone = useCallback((id: string, patch: Partial<Zone>) =>
    setReport((r) => ({ ...r, zones: r.zones.map((z) => z.id === id ? { ...z, ...patch } : z) })), []);

  const removeZone = useCallback((id: string) =>
    setReport((r) => ({ ...r, zones: r.zones.filter((z) => z.id !== id) })), []);

  const addItem = useCallback((zoneId: string) =>
    setReport((r) => ({
      ...r,
      zones: r.zones.map((z) => z.id === zoneId ? { ...z, items: [...z.items, newItem()] } : z),
    })), []);

  const updateItem = useCallback((zoneId: string, itemId: string, patch: Partial<Item>) =>
    setReport((r) => ({
      ...r,
      zones: r.zones.map((z) =>
        z.id !== zoneId ? z : { ...z, items: z.items.map((it) => it.id === itemId ? { ...it, ...patch } : it) }
      ),
    })), []);

  const removeItem = useCallback((zoneId: string, itemId: string) =>
    setReport((r) => ({
      ...r,
      zones: r.zones.map((z) =>
        z.id === zoneId ? { ...z, items: z.items.filter((it) => it.id !== itemId) } : z
      ),
    })), []);

  const loadReport = useCallback((r: Report) => setReport(r), []);
  const reset = useCallback(() => setReport(emptyReport()), []);

  return (
    <C.Provider value={{ report, setMeta, addZone, updateZone, removeZone, addItem, updateItem, removeItem, loadReport, reset }}>
      {children}
    </C.Provider>
  );
}

export function useReport() {
  const v = useContext(C);
  if (!v) throw new Error("useReport must be inside ReportProvider");
  return v;
}

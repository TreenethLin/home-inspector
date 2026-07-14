"use client";
import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

export interface Settings {
  company: {
    name: string;
    address: string;
    phone: string;
    logo?: string;           // base64 (no data: prefix)
    logoType?: "jpeg" | "png";
  };
  inspectors: string[];
  fixers: string[];
}

const DEFAULT: Settings = {
  company: { name: "", address: "", phone: "" },
  inspectors: [],
  fixers: [],
};

const LS_KEY = "app-settings";

function load(): Settings {
  if (typeof window === "undefined") return DEFAULT;
  try {
    const s = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}");
    return {
      ...DEFAULT,
      ...s,
      company: { ...DEFAULT.company, ...(s.company ?? {}) },
    };
  } catch { return DEFAULT; }
}

function persist(s: Settings) {
  localStorage.setItem(LS_KEY, JSON.stringify(s));
}

interface Ctx {
  settings: Settings;
  setCompany: (patch: Partial<Settings["company"]>) => void;
  addInspector: (name: string) => void;
  removeInspector: (name: string) => void;
  addFixer: (name: string) => void;
  removeFixer: (name: string) => void;
}

const C = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load);

  function upd(fn: (prev: Settings) => Settings) {
    setSettings((prev) => { const next = fn(prev); persist(next); return next; });
  }

  const setCompany = useCallback((patch: Partial<Settings["company"]>) =>
    upd((p) => ({ ...p, company: { ...p.company, ...patch } })), []);

  const addInspector = useCallback((name: string) => {
    name = name.trim();
    upd((p) => p.inspectors.includes(name) ? p : { ...p, inspectors: [...p.inspectors, name] });
  }, []);

  const removeInspector = useCallback((name: string) =>
    upd((p) => ({ ...p, inspectors: p.inspectors.filter((n) => n !== name) })), []);

  const addFixer = useCallback((name: string) => {
    name = name.trim();
    upd((p) => p.fixers.includes(name) ? p : { ...p, fixers: [...p.fixers, name] });
  }, []);

  const removeFixer = useCallback((name: string) =>
    upd((p) => ({ ...p, fixers: p.fixers.filter((n) => n !== name) })), []);

  return (
    <C.Provider value={{ settings, setCompany, addInspector, removeInspector, addFixer, removeFixer }}>
      {children}
    </C.Provider>
  );
}

export function useSettings() {
  const v = useContext(C);
  if (!v) throw new Error("useSettings must be inside SettingsProvider");
  return v;
}

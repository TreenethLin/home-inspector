"use client";
import type { Report } from "./types";
import { fillTemplate } from "./excel";
import { saveBytes, writeJob, readJob, openPrint } from "./tauri-bridge";

let templateCache: ArrayBuffer | null = null;

async function template(): Promise<ArrayBuffer> {
  if (templateCache) return templateCache;
  const res = await fetch("/template.xlsx");
  templateCache = await res.arrayBuffer();
  return templateCache;
}

export async function exportXlsx(report: Report) {
  const buf = await fillTemplate(report, await template());
  const name = `inspection-${report.meta.date || "report"}.xlsx`;
  await saveBytes(name, buf, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}

// ArrayBuffer → base64 data URL for JSON-safe localStorage serialization
function photoToDataUrl(buf: ArrayBuffer, type: "jpeg" | "png"): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return `data:image/${type};base64,${btoa(binary)}`;
}

export async function exportPdf(report: Report) {
  const payload = {
    ...report,
    zones: report.zones.map((z) => ({
      ...z,
      items: z.items.map((it) => ({
        ...it,
        photo: it.photo && it.photoType ? photoToDataUrl(it.photo, it.photoType) : undefined,
      })),
    })),
  };
  // localStorage (not sessionStorage): shared across the Tauri print webview
  localStorage.setItem("print-report", JSON.stringify(payload));
  await openPrint();
}

export async function saveJob(report: Report) {
  await writeJob(report);
}

export async function openJob(): Promise<Report | null> {
  return readJob();
}

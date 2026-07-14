"use client";
import type { Report } from "./types";
import { fillTemplate } from "./excel";
import { saveBytes, writeJob, readJob } from "./tauri-bridge";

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

// ArrayBuffer → base64 data URL for JSON-safe sessionStorage serialization
function photoToDataUrl(buf: ArrayBuffer, type: "jpeg" | "png"): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return `data:image/${type};base64,${btoa(binary)}`;
}

export async function exportPdf(report: Report) {
  // ArrayBuffer is not JSON-serializable — convert photos to data URLs first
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
  sessionStorage.setItem("print-report", JSON.stringify(payload));
  window.open("/print/", "_blank");
}

export async function saveJob(report: Report) {
  await writeJob(report);
}

export async function openJob(): Promise<Report | null> {
  return readJob();
}

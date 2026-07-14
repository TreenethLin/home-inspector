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

export async function exportPdf(report: Report) {
  sessionStorage.setItem("print-report", JSON.stringify(report));
  window.open("/print/", "_blank");
}

export async function saveJob(report: Report) {
  await writeJob(report);
}

export async function openJob(): Promise<Report | null> {
  return readJob();
}

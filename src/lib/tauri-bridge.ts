import type { Report } from "./types";

// Tauri v2 always injects `window.isTauri` (unlike `__TAURI__`, which only
// exists when `withGlobalTauri: true`). Matches @tauri-apps/api/core isTauri().
export const isTauri = () => !!(globalThis as any).isTauri;

// Open the print/PDF preview. In the browser a new tab inherits sessionStorage;
// a Tauri WebviewWindow does not, so the payload travels via localStorage.
export async function openPrint() {
  if (!isTauri()) { window.open("/print/", "_blank"); return; }
  const { WebviewWindow } = await import("@tauri-apps/api/webviewWindow");
  // ponytail: unique label avoids "label already exists" races on re-export;
  // stale windows just linger, which is harmless.
  new WebviewWindow(`print-${Date.now()}`, {
    url: "/print/",
    title: "พิมพ์ / บันทึก PDF",
    width: 900,
    height: 1000,
  });
}

// ---- photo picking ----
export async function pickPhotos(): Promise<{ buffer: ArrayBuffer; type: "jpeg" | "png" }[]> {
  if (!isTauri()) return pickPhotosWeb();
  const { open } = await import("@tauri-apps/plugin-dialog");
  const { readFile } = await import("@tauri-apps/plugin-fs");
  const sel = await open({ multiple: true, filters: [{ name: "Images", extensions: ["jpg", "jpeg", "png"] }] });
  const paths = (Array.isArray(sel) ? sel : sel ? [sel] : []) as string[];
  const out: { buffer: ArrayBuffer; type: "jpeg" | "png" }[] = [];
  for (const p of paths) {
    const bytes = await readFile(p);
    const ext = p.toLowerCase().endsWith(".png") ? "png" : "jpeg";
    out.push({ buffer: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), type: ext });
  }
  return out;
}

function pickPhotosWeb(): Promise<{ buffer: ArrayBuffer; type: "jpeg" | "png" }[]> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file"; input.multiple = true; input.accept = "image/jpeg,image/png";
    input.onchange = async () => {
      const files = Array.from(input.files ?? []);
      const out: { buffer: ArrayBuffer; type: "jpeg" | "png" }[] = [];
      for (const f of files) {
        out.push({ buffer: await f.arrayBuffer(), type: f.type === "image/png" ? "png" : "jpeg" });
      }
      resolve(out);
    };
    input.click();
  });
}

// ---- save bytes to disk (or browser download) ----
export async function saveBytes(filename: string, bytes: ArrayBuffer, mime: string) {
  if (!isTauri()) return saveBytesWeb(filename, bytes, mime);
  const { save } = await import("@tauri-apps/plugin-dialog");
  const { writeFile } = await import("@tauri-apps/plugin-fs");
  const path = await save({ defaultPath: filename });
  if (!path) return;
  await writeFile(path, new Uint8Array(bytes));
}

function saveBytesWeb(filename: string, bytes: ArrayBuffer, _mime: string) {
  const url = URL.createObjectURL(new Blob([bytes]));
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ---- job persistence ----
export async function writeJob(report: Report) {
  if (!isTauri()) {
    localStorage.setItem("job", JSON.stringify(stripPhotos(report)));
    return;
  }
  const { save } = await import("@tauri-apps/plugin-dialog");
  const { writeFile, mkdir } = await import("@tauri-apps/plugin-fs");
  const dir = await save({ defaultPath: "job.inspection" });
  if (!dir) return;
  await mkdir(dir, { recursive: true });
  await writeFile(`${dir}/report.json`, new TextEncoder().encode(JSON.stringify(stripPhotos(report))));
  for (const z of report.zones) {
    for (const it of z.items) {
      if (it.photo && it.photoType) {
        await mkdir(`${dir}/photos`, { recursive: true });
        await writeFile(`${dir}/photos/${z.id}-${it.id}.${it.photoType}`, new Uint8Array(it.photo));
      }
    }
  }
}

function stripPhotos(r: Report): unknown {
  return {
    ...r,
    zones: r.zones.map((z) => ({
      ...z,
      items: z.items.map((it) => ({ ...it, photo: undefined })),
    })),
  };
}

export async function readJob(): Promise<Report | null> {
  if (!isTauri()) {
    const s = localStorage.getItem("job");
    return s ? JSON.parse(s) : null;
  }
  const { open } = await import("@tauri-apps/plugin-dialog");
  const { readFile, exists } = await import("@tauri-apps/plugin-fs");
  const sel = await open({ directory: true });
  if (!sel) return null;
  const dir = sel as string;
  if (!(await exists(`${dir}/report.json`))) return null;
  const report = JSON.parse(new TextDecoder().decode(await readFile(`${dir}/report.json`))) as Report;
  for (const z of report.zones) {
    for (const it of z.items as any[]) {
      for (const ext of ["jpeg", "png"] as const) {
        const p = `${dir}/photos/${z.id}-${it.id}.${ext}`;
        if (await exists(p)) {
          const data = await readFile(p);
          it.photo = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
          it.photoType = ext;
          break;
        }
      }
    }
  }
  return report;
}

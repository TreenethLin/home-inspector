import type { Report } from "./types";
import { PASS } from "./constants";

export interface SummaryRow {
  no: number;
  zone: string;
  desc: string;
  cause: string;
  status: string;
  fixer: string;
  notified: string;
  due: string;
  note: string;
}

export function summaryRows(report: Report): SummaryRow[] {
  const rows: SummaryRow[] = [];
  let no = 0;
  for (const z of report.zones) {
    for (const it of z.items) {
      if (it.status === PASS) continue;
      no += 1;
      rows.push({
        no,
        zone: z.name,
        desc: it.desc,
        cause: it.cause,
        status: it.status,
        fixer: it.fixer,
        notified: it.notified,
        due: it.due,
        note: it.note,
      });
    }
  }
  return rows;
}

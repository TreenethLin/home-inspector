"use client";
import { useEffect, useState } from "react";
import type { Report, Zone } from "@/lib/types";
import { CATEGORIES } from "@/lib/constants";
import { summaryRows } from "@/lib/summary";
import "./print.css";

const ITEMS_PER_PAGE = 5;

function statusClass(s: string) {
  if (s.includes("ผ่าน")) return "status-pass";
  if (s.includes("รอแก้ไข")) return "status-wait";
  if (s.includes("แก้ไขเสร็จ") || s.includes("แก้ไขใหม่")) return "status-done";
  return "status-other";
}

function ZoneForm({
  report,
  zone,
  pageStart,
}: {
  report: Report;
  zone: Zone;
  pageStart: number; // 1-based item index for this page
}) {
  const m = report.meta;
  const items = zone.items.slice(pageStart - 1, pageStart - 1 + ITEMS_PER_PAGE);
  const empties = ITEMS_PER_PAGE - items.length;

  return (
    <div className="form-page">
      {/* Header */}
      <div className="form-header">
        <div className="logo-cell">
          <div style={{ fontSize: "7pt", color: "#333" }}>LOGO</div>
        </div>
        <div className="title-cell">
          <div className="title-th">รายงานการตรวจสอบ</div>
          <div className="title-en">INSPECTION REPORT</div>
        </div>
        <div className="doc-cell">
          <div>วันที่</div>
          <div style={{ fontWeight: 600 }}>{m.date}</div>
          <div style={{ marginTop: "1mm", fontSize: "7pt" }}>หน้า {pageStart === 1 ? "1" : Math.ceil(pageStart / ITEMS_PER_PAGE) + ""}</div>
        </div>
      </div>

      {/* Meta */}
      <div className="meta-grid">
        <div className="meta-row">
          <div className="meta-cell">
            <span className="meta-label">ลูกค้า : </span>{m.client}
          </div>
          <div className="meta-cell">
            <span className="meta-label">ชื่อโครงการ : </span>{m.project}
          </div>
        </div>
        <div className="meta-row">
          <div className="meta-cell">
            <span className="meta-label">ที่ตั้งโครงการ : </span>{m.location}
          </div>
          <div className="meta-cell">
            <span className="meta-label">ZONE : </span>{zone.name}
          </div>
        </div>
        <div className="meta-row">
          <div className="meta-cell">
            <span className="meta-label">ผู้ตรวจสอบ : </span>{m.inspector}
          </div>
          <div className="meta-cell">
            <span className="meta-label">วันที่ตรวจ : </span>{m.date}
          </div>
        </div>
      </div>

      {/* Categories */}
      <div className="cat-row">
        <span style={{ fontWeight: 700, marginRight: "2mm" }}>ประเภท :</span>
        {CATEGORIES.map((c) => (
          <span
            key={c.code}
            className={`cat-badge${zone.categories.includes(c.code) ? " active" : ""}`}
          >
            {c.label}
          </span>
        ))}
      </div>

      {/* Items table */}
      <table className="items-table">
        <thead>
          <tr>
            <th className="col-no">ที่</th>
            <th className="col-photo">ภาพประกอบรายการ</th>
            <th className="col-desc">รายการแก้ไข</th>
            <th className="col-stat">สถานะ</th>
            <th className="col-note">หมายเหตุ</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it, i) => (
            <tr key={i}>
              <td className="col-no">{pageStart + i}</td>
              <td className="col-photo">
                {it.photo && it.photoType ? (
                  <img
                    className="item-photo"
                    src={URL.createObjectURL(
                      new Blob([it.photo], { type: `image/${it.photoType}` }),
                    )}
                    alt=""
                  />
                ) : null}
              </td>
              <td className="col-desc">{it.desc}</td>
              <td className={`col-stat ${statusClass(it.status)}`}>{it.status}</td>
              <td className="col-note">{it.note}</td>
            </tr>
          ))}
          {Array.from({ length: empties }).map((_, i) => (
            <tr key={`e${i}`} className="empty-row">
              <td className="col-no" />
              <td className="col-photo" />
              <td className="col-desc" />
              <td className="col-stat" />
              <td className="col-note" />
            </tr>
          ))}
        </tbody>
      </table>

      {/* Signature */}
      <div className="sig-row">
        <div className="sig-cell">ลายมือชื่อผู้ตรวจสอบ : ................................................</div>
        <div className="sig-cell">ลายมือชื่อผู้รับมอบ : ................................................</div>
      </div>
    </div>
  );
}

export default function PrintPage() {
  const [report, setReport] = useState<Report | null>(null);

  useEffect(() => {
    const s = sessionStorage.getItem("print-report");
    if (s) setReport(JSON.parse(s));
  }, []);

  if (!report) {
    return <p style={{ padding: "24px" }}>ไม่มีข้อมูล (เปิดจากปุ่ม Export .pdf)</p>;
  }

  const rows = summaryRows(report);

  return (
    <div>
      <div className="no-print">
        <h2>ตัวอย่างรายงาน — กด Ctrl+P เพื่อพิมพ์/บันทึก PDF</h2>
        <button
          onClick={() => window.print()}
          style={{
            background: "#1c3566", color: "#fff", border: "none",
            padding: "6px 16px", borderRadius: "4px", cursor: "pointer",
          }}
        >
          พิมพ์ / บันทึกเป็น PDF
        </button>
      </div>

      <div className="print-body">
        {/* Zone pages — one form per 5 items */}
        {report.zones.map((zone, zi) => {
          const pages: number[] = [];
          for (let s = 1; s <= Math.max(zone.items.length, 1); s += ITEMS_PER_PAGE) {
            pages.push(s);
          }
          return pages.map((start, pi) => (
            <ZoneForm key={`${zi}-${pi}`} report={report} zone={zone} pageStart={start} />
          ));
        })}

        {/* Summary page */}
        {rows.length > 0 && (
          <div className="form-page">
            <div className="sum-header">
              รายงานสรุปการตรวจสอบ / INSPECTION SUMMARY REPORT
            </div>
            <div className="meta-grid" style={{ marginBottom: "2mm" }}>
              <div className="meta-row">
                <div className="meta-cell">
                  <span className="meta-label">ลูกค้า : </span>{report.meta.client}
                </div>
                <div className="meta-cell">
                  <span className="meta-label">ชื่อโครงการ : </span>{report.meta.project}
                </div>
              </div>
              <div className="meta-row">
                <div className="meta-cell">
                  <span className="meta-label">ที่ตั้งโครงการ : </span>{report.meta.location}
                </div>
                <div className="meta-cell">
                  <span className="meta-label">วันที่ : </span>{report.meta.date}
                </div>
              </div>
            </div>
            <table className="summary-table">
              <thead>
                <tr>
                  <th style={{ width: "7mm" }}>ที่</th>
                  <th style={{ width: "30mm" }}>ZONE</th>
                  <th>รายการแก้ไข</th>
                  <th style={{ width: "28mm" }}>สาเหตุปัญหา</th>
                  <th style={{ width: "22mm" }}>สถานะ</th>
                  <th style={{ width: "16mm" }}>ผู้แก้ไข</th>
                  <th style={{ width: "16mm" }}>วันที่แจ้ง</th>
                  <th style={{ width: "18mm" }}>แล้วเสร็จ</th>
                  <th style={{ width: "22mm" }}>หมายเหตุ</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.no}>
                    <td style={{ textAlign: "center" }}>{r.no}</td>
                    <td>{r.zone}</td>
                    <td>{r.desc}</td>
                    <td>{r.cause}</td>
                    <td className={statusClass(r.status)}>{r.status}</td>
                    <td>{r.fixer}</td>
                    <td>{r.notified}</td>
                    <td>{r.due}</td>
                    <td>{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

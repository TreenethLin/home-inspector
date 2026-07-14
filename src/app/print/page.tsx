"use client";
import { useEffect, useState } from "react";
import type { Report } from "@/lib/types";
import { summaryRows } from "@/lib/summary";
import { Button } from "@/components/ui/button";
import "./print.css";

export default function PrintPage() {
  const [report, setReport] = useState<Report | null>(null);

  useEffect(() => {
    const s = sessionStorage.getItem("print-report");
    if (s) setReport(JSON.parse(s));
  }, []);

  if (!report) {
    return <p className="p-6">ไม่มีข้อมูล (เปิดจากปุ่ม Export .pdf)</p>;
  }

  const rows = summaryRows(report);

  return (
    <div>
      <div className="no-print p-4">
        <Button onClick={() => window.print()}>พิมพ์ / บันทึกเป็น PDF</Button>
      </div>
      <div className="print-page">
        {report.zones.map((z, zi) => (
          <div key={zi} className="block">
            <div style={{ fontWeight: 600 }}>
              INSPECTION REPORT / รายงานการตรวจสอบ
            </div>
            <div>ลูกค้า : {report.meta.client} &nbsp; ชื่อโครงการ : {report.meta.project}</div>
            <div>ที่ตั้งโครงการ : {report.meta.location} &nbsp; ZONE : {z.name}</div>
            <div>ผู้ตรวจสอบ : {report.meta.inspector} &nbsp; วันที่ : {report.meta.date}</div>
            <table>
              <thead>
                <tr>
                  <th>No.</th>
                  <th>ภาพประกอบรายการ</th>
                  <th>รายการแก้ไข</th>
                  <th>สถานะ</th>
                  <th>หมายเหตุ</th>
                </tr>
              </thead>
              <tbody>
                {z.items.map((it, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>
                      {it.photo && (
                        <img
                          src={URL.createObjectURL(new Blob([it.photo]))}
                          style={{ maxWidth: 180 }}
                          alt=""
                        />
                      )}
                    </td>
                    <td>{it.desc}</td>
                    <td>{it.status}</td>
                    <td>{it.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

        {rows.length > 0 && (
          <div className="block">
            <div style={{ fontWeight: 600 }}>
              รายงานสรุปการตรวจสอบ (ข้อที่ไม่ผ่าน)
            </div>
            <table>
              <thead>
                <tr>
                  <th>No.</th>
                  <th>ZONE</th>
                  <th>รายการแก้ไข</th>
                  <th>สาเหตุปัญหา</th>
                  <th>สถานะ</th>
                  <th>ผู้แก้ไข</th>
                  <th>วันที่แจ้ง</th>
                  <th>กำหนดแล้วเสร็จ</th>
                  <th>หมายเหตุ</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.no}>
                    <td>{r.no}</td>
                    <td>{r.zone}</td>
                    <td>{r.desc}</td>
                    <td>{r.cause}</td>
                    <td>{r.status}</td>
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

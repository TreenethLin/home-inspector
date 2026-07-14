"use client";
import { MetaForm } from "@/components/meta-form";
import { Toolbar } from "@/components/toolbar";
import { ZoneList } from "@/components/zone-card";
import { useReport } from "@/store/report-store";

export default function Home() {
  const { report } = useReport();
  return (
    <main className="mx-auto max-w-5xl p-6 space-y-6">
      <header>
        <h1 className="text-xl font-semibold">รายงานการตรวจสอบบ้าน</h1>
      </header>
      <Toolbar />
      <MetaForm />
      {report.zones.length > 0 ? (
        <ZoneList />
      ) : (
        <p className="text-sm text-muted-foreground">กด "เพิ่ม zone" เพื่อเริ่มกรอกข้อมูล</p>
      )}
    </main>
  );
}

import { describe, it, expect } from "vitest";
import { summaryRows } from "./summary";
import type { Report } from "./types";
import { newItem, newZone, PASS } from "./constants";

const r = (zones: Report["zones"]): Report => ({
  meta: { client: "", project: "", location: "", inspector: "", date: "" },
  zones,
});

describe("summaryRows", () => {
  it("excludes PASS items", () => {
    const it1 = { ...newItem(), desc: "รอยร้าว", status: "● รอแก้ไข" as const, cause: "ฐานรองตัว" };
    const it2 = { ...newItem(), desc: "ปกติ", status: PASS };
    const rep = r([{ ...newZone("bedroom"), name: "01) ห้องนอน-1", items: [it1, it2] }]);
    expect(summaryRows(rep)).toHaveLength(1);
    expect(summaryRows(rep)[0]).toMatchObject({
      zone: "01) ห้องนอน-1",
      desc: "รอยร้าว",
      status: "● รอแก้ไข",
      cause: "ฐานรองตัว",
    });
  });
  it("numbers rows sequentially across zones", () => {
    const a = { ...newItem(), status: "● รอแก้ไข" as const };
    const b = { ...newItem(), status: "● แก้ไขใหม่" as const };
    const rep = r([
      { ...newZone("bedroom"), name: "Z1", items: [a] },
      { ...newZone("bathroom"), name: "Z2", items: [b] },
    ]);
    const rows = summaryRows(rep);
    expect(rows.map((x) => x.no)).toEqual([1, 2]);
    expect(rows.map((x) => x.zone)).toEqual(["Z1", "Z2"]);
  });
  it("returns empty when all pass", () => {
    const rep = r([{ ...newZone("bedroom"), items: [newItem()] }]);
    expect(summaryRows(rep)).toEqual([]);
  });
});

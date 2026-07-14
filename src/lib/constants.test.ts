import { describe, it, expect } from "vitest";
import { STATUSES, PASS, ROOM_TYPES, ROOM_SHEET, newItem, emptyReport } from "./constants";

describe("constants", () => {
  it("status list matches template verbatim and PASS is first", () => {
    expect(STATUSES[0]).toBe("● ผ่าน");
    expect(PASS).toBe("● ผ่าน");
    expect(STATUSES).toHaveLength(5);
  });
  it("maps every roomType to its sheet name", () => {
    expect(ROOM_SHEET.bedroom).toBe("Bedroom (Form)");
    expect(ROOM_SHEET.garage).toBe("Garage (Form)");
    expect(Object.keys(ROOM_SHEET).sort()).toEqual([
      "balcony", "bathroom", "bedroom", "garage", "kitchen", "living",
    ]);
  });
  it("newItem defaults to PASS with empty fields", () => {
    const it = newItem();
    expect(it.status).toBe(PASS);
    expect(it.desc).toBe("");
  });
  it("emptyReport has empty meta and no zones", () => {
    expect(emptyReport().zones).toEqual([]);
  });
  it("ROOM_TYPES has all six keys", () => {
    expect(ROOM_TYPES.map((r) => r.key).sort()).toEqual([
      "balcony", "bathroom", "bedroom", "garage", "kitchen", "living",
    ]);
  });
});

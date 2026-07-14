import { describe, it, expect } from "vitest";
import {
  BLOCKS_PER_SHEET,
  ITEMS_PER_BLOCK,
  blockOrigin,
  headerCell,
  itemCell,
  summaryCell,
} from "./template-map";

describe("template-map", () => {
  it("block 0 origin is row2/col2 (B2)", () => {
    expect(blockOrigin(0)).toEqual({ row: 2, col: 2 });
  });
  it("5 blocks across then wrap to next row-band", () => {
    expect(blockOrigin(1)).toEqual({ row: 2, col: 9 }); // I
    expect(blockOrigin(4)).toEqual({ row: 2, col: 30 }); // AD
    expect(blockOrigin(5)).toEqual({ row: 23, col: 2 }); // next band
    expect(blockOrigin(29)).toEqual({ row: 107, col: 30 });
  });
  it("header cells of block 0 match the investigated template", () => {
    expect(headerCell(0, "client")).toEqual({ row: 4, col: 2 }); // B4
    expect(headerCell(0, "project")).toEqual({ row: 5, col: 2 }); // B5
    expect(headerCell(0, "location")).toEqual({ row: 6, col: 2 }); // B6
    expect(headerCell(0, "zone")).toEqual({ row: 6, col: 5 }); // E6
    expect(headerCell(0, "ST")).toEqual({ row: 8, col: 2 }); // B8
    expect(headerCell(0, "AR")).toEqual({ row: 8, col: 4 }); // D8
    expect(headerCell(0, "SN")).toEqual({ row: 8, col: 5 }); // E8
    expect(headerCell(0, "EE")).toEqual({ row: 9, col: 2 }); // B9
    expect(headerCell(0, "ME")).toEqual({ row: 9, col: 4 }); // D9
    expect(headerCell(0, "LAND")).toEqual({ row: 9, col: 5 }); // E9
    expect(headerCell(0, "inspector")).toEqual({ row: 10, col: 2 }); // B10
    expect(headerCell(0, "date")).toEqual({ row: 10, col: 5 }); // E10
  });
  it("item cells of block 0 / item 0 map to row 13 B..F", () => {
    expect(itemCell(0, 0, "no")).toEqual({ row: 13, col: 2 }); // B13
    expect(itemCell(0, 0, "photo")).toEqual({ row: 13, col: 3 }); // C13
    expect(itemCell(0, 0, "desc")).toEqual({ row: 13, col: 4 }); // D13
    expect(itemCell(0, 0, "status")).toEqual({ row: 13, col: 5 }); // E13
    expect(itemCell(0, 0, "note")).toEqual({ row: 13, col: 6 }); // F13
  });
  it("items advance by 2 rows; block offset shifts both", () => {
    expect(itemCell(0, 4, "status")).toEqual({ row: 21, col: 5 });
    expect(itemCell(1, 0, "desc")).toEqual({ row: 13, col: 11 }); // col K (I+2)
  });
  it("summary row 1 is at excel row 12, columns B..J", () => {
    expect(summaryCell(1, "no")).toEqual({ row: 12, col: 2 }); // B12
    expect(summaryCell(1, "zone")).toEqual({ row: 12, col: 3 }); // C12
    expect(summaryCell(1, "due")).toEqual({ row: 12, col: 9 }); // I12
    expect(summaryCell(1, "note")).toEqual({ row: 12, col: 10 }); // J12
  });
  it("capacity constants", () => {
    expect(BLOCKS_PER_SHEET).toBe(30);
    expect(ITEMS_PER_BLOCK).toBe(5);
  });
});

// Geometry of the inspection block grid inside each room sheet of the template.
// All coordinates are 1-based { row, col } to match exceljs getRow/getCell.
// Derived from Inspection Report [Form].xlsx — see docs design spec §4.

export const BLOCKS_PER_SHEET = 30;
export const ITEMS_PER_BLOCK = 5;

const ROW_ORIGINS = [2, 23, 44, 65, 86, 107]; // 6 row-bands (block height = 21)
const COL_ORIGINS = [2, 9, 16, 23, 30]; // 5 column-groups: B, I, P, W, AD
const HEADER_ROW_OFFSET: Record<string, number> = {
  client: 2,
  project: 3,
  location: 4,
  zone: 4,
  inspector: 8,
  date: 8,
};
const CAT_ROW_OFFSET: Record<string, number> = { ST: 6, AR: 6, SN: 6, EE: 7, ME: 7, LAND: 7 };
const CAT_COL_OFFSET: Record<string, number> = { ST: 0, AR: 2, SN: 3, EE: 0, ME: 2, LAND: 3 };
const ITEM_ROW_START = 11; // item 0 = origin row + 11
const ITEM_COL_OFFSET: Record<string, number> = { no: 0, photo: 1, desc: 2, status: 3, note: 4 };

export interface Cell {
  row: number;
  col: number;
}

export function blockOrigin(blockIndex: number): Cell {
  return {
    row: ROW_ORIGINS[Math.floor(blockIndex / 5)],
    col: COL_ORIGINS[blockIndex % 5],
  };
}

export type HeaderField =
  | "client"
  | "project"
  | "location"
  | "zone"
  | "inspector"
  | "date"
  | "ST"
  | "AR"
  | "SN"
  | "EE"
  | "ME"
  | "LAND";

export function headerCell(blockIndex: number, field: HeaderField): Cell {
  const o = blockOrigin(blockIndex);
  if (field in HEADER_ROW_OFFSET) {
    const off = HEADER_ROW_OFFSET[field];
    const colShift = field === "zone" || field === "date" ? 3 : 0;
    return { row: o.row + off, col: o.col + colShift };
  }
  return { row: o.row + CAT_ROW_OFFSET[field], col: o.col + CAT_COL_OFFSET[field] };
}

export type ItemField = "no" | "photo" | "desc" | "status" | "note";

export function itemCell(blockIndex: number, itemIndex: number, field: ItemField): Cell {
  const o = blockOrigin(blockIndex);
  return {
    row: o.row + ITEM_ROW_START + itemIndex * 2,
    col: o.col + ITEM_COL_OFFSET[field],
  };
}

// Summary sheet: data starts at excel row 12. Columns B..J.
const SUMMARY_COL: Record<string, number> = {
  no: 2,
  zone: 3,
  desc: 4,
  cause: 5,
  status: 6,
  fixer: 7,
  notified: 8,
  due: 9,
  note: 10,
};

export type SummaryField =
  | "no"
  | "zone"
  | "desc"
  | "cause"
  | "status"
  | "fixer"
  | "notified"
  | "due"
  | "note";

export function summaryCell(dataIndex: number, field: SummaryField): Cell {
  return { row: 11 + dataIndex, col: SUMMARY_COL[field] }; // dataIndex 1 -> row 12
}

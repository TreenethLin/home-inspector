import type { RoomType, Report, Item, Zone } from "./types";

export const STATUSES = ["● ผ่าน", "● รอแก้ไข", "● แก้ไขเสร็จ", "● แก้ไขใหม่", "● อื่นๆ"] as const;
export type Status = (typeof STATUSES)[number];
export const PASS = STATUSES[0];

export const CATEGORIES = [
  { code: "ST", label: "โครงสร้าง (ST)" },
  { code: "AR", label: "สถาปัตยกรรม (AR)" },
  { code: "SN", label: "ระบบสุขาภิบาล (SN)" },
  { code: "EE", label: "ระบบไฟฟ้า (EE)" },
  { code: "ME", label: "เครื่องกล (ME)" },
  { code: "LAND", label: "งานภูมิสถาปัตย์ (LAND)" },
] as const;

export const ROOM_TYPES: { key: RoomType; label: string }[] = [
  { key: "bedroom", label: "ห้องนอน" },
  { key: "bathroom", label: "ห้องน้ำ" },
  { key: "kitchen", label: "ครัว" },
  { key: "living", label: "ห้องนั่งเล่น" },
  { key: "balcony", label: "ระเบียง" },
  { key: "garage", label: "โรงรถ" },
];

export const ROOM_SHEET: Record<RoomType, string> = {
  bedroom: "Bedroom (Form)",
  bathroom: "Bathroom (Form)",
  kitchen: "Kitchen (Form)",
  living: "Living Room (Form)",
  balcony: "Balcony (Form)",
  garage: "Garage (Form)",
};

let _seq = 0;
const uid = (p: string) => `${p}${Date.now().toString(36)}${(_seq++).toString(36)}`;

export const newItem = (): Item => ({
  id: uid("i"),
  photo: undefined,
  photoType: undefined,
  desc: "",
  status: PASS,
  note: "",
  cause: "",
  fixer: "",
  notified: "",
  due: "",
});

export const newZone = (roomType: RoomType): Zone => ({
  id: uid("z"),
  roomType,
  name: "",
  categories: [],
  items: [newItem()],
});

export const emptyReport = (): Report => ({
  meta: { client: "", project: "", location: "", inspector: "", date: "" },
  zones: [],
});

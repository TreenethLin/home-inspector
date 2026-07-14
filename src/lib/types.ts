export type Status = "● ผ่าน" | "● รอแก้ไข" | "● แก้ไขเสร็จ" | "● แก้ไขใหม่" | "● อื่นๆ";
export type RoomType = "bedroom" | "bathroom" | "kitchen" | "living" | "balcony" | "garage";

export interface Item {
  id: string;
  photo?: ArrayBuffer; // decoded image bytes; undefined = no photo
  photoType?: "jpeg" | "png";
  desc: string;
  status: Status;
  note: string;
  cause: string;
  fixer: string;
  notified: string;
  due: string;
}

export interface Zone {
  id: string;
  roomType: RoomType;
  name: string;
  categories: string[]; // ["ST","AR",...]
  items: Item[];
}

export interface Report {
  meta: { client: string; project: string; location: string; inspector: string; date: string };
  zones: Zone[];
}

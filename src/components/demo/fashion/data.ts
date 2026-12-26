/**
 * Invented catalogue for the fashion demo store. Photo sources and licence
 * are listed in ./PHOTOS.md.
 */
export const sizes = ["S", "M", "L", "XL"] as const;
export type Size = (typeof sizes)[number];
export type Department = "women" | "men";

export type Piece = {
  id: string;
  department: Department;
  name: string;
  cloth: string;
  price: number;
  soldOut: Size[];
};

export const pieces: Piece[] = [
  {
    id: "w-stripe",
    department: "women",
    name: "بلوزة مخططة",
    cloth: "كتان وقطن",
    price: 22000,
    soldOut: [],
  },
  {
    id: "w-olive",
    department: "women",
    name: "بنطلون بحزام قماش",
    cloth: "كريب زيتوني",
    price: 36000,
    soldOut: ["XL"],
  },
  {
    id: "w-sweater",
    department: "women",
    name: "بلوزة صوف كريمية",
    cloth: "صوف ناعم",
    price: 42000,
    soldOut: [],
  },
  {
    id: "w-skirt",
    department: "women",
    name: "تنورة وردية",
    cloth: "قطن مغسول",
    price: 30000,
    soldOut: ["S"],
  },
  {
    id: "w-shirt",
    department: "women",
    name: "قميص أبيض واسع",
    cloth: "بوبلين قطن",
    price: 34000,
    soldOut: [],
  },
  {
    id: "w-jeans",
    department: "women",
    name: "جينز فاتح",
    cloth: "دنيم مغسول",
    price: 38000,
    soldOut: [],
  },
  {
    id: "w-leather",
    department: "women",
    name: "جاكيت جلد",
    cloth: "جلد صناعي",
    price: 65000,
    soldOut: ["L"],
  },
  {
    id: "w-dress",
    department: "women",
    name: "فستان أحمر مورّد",
    cloth: "فيسكوز",
    price: 48000,
    soldOut: [],
  },
  {
    id: "m-coat",
    department: "men",
    name: "جاكيت كتان طويل",
    cloth: "كتان رملي",
    price: 68000,
    soldOut: [],
  },
  {
    id: "m-sweat",
    department: "men",
    name: "سويت شيرت رمادي",
    cloth: "قطن معاد تدويره",
    price: 32000,
    soldOut: [],
  },
  {
    id: "m-jeans",
    department: "men",
    name: "جينز مستقيم",
    cloth: "دنيم مغسول",
    price: 38000,
    soldOut: ["S"],
  },
  {
    id: "m-hoodie",
    department: "men",
    name: "هودي ثقيل",
    cloth: "قطن مبطّن",
    price: 40000,
    soldOut: [],
  },
  {
    id: "m-jogger",
    department: "men",
    name: "بنطلون رياضي",
    cloth: "قطن مبطّن",
    price: 30000,
    soldOut: ["XL"],
  },
  {
    id: "m-tan",
    department: "men",
    name: "هودي ترابي",
    cloth: "قطن ثقيل",
    price: 40000,
    soldOut: [],
  },
  {
    id: "m-white",
    department: "men",
    name: "بنطلون أبيض واسع",
    cloth: "قطن",
    price: 34000,
    soldOut: [],
  },
  {
    id: "m-jacket",
    department: "men",
    name: "جاكيت خفيف بلونين",
    cloth: "نايلون ضد المطر",
    price: 52000,
    soldOut: ["M"],
  },
];

/** x and y place each price tag on the photo, in percent. */
export type Look = {
  id: string;
  department: Department;
  name: string;
  tags: { piece: string; x: number; y: number }[];
};

export const looks: Look[] = [
  {
    id: "look-w1",
    department: "women",
    name: "زيتوني ومخطط",
    tags: [
      { piece: "w-stripe", x: 76, y: 7 },
      { piece: "w-olive", x: 74, y: 42 },
    ],
  },
  {
    id: "look-w2",
    department: "women",
    name: "صوف ووردي",
    tags: [
      { piece: "w-sweater", x: 52, y: 38 },
      { piece: "w-skirt", x: 34, y: 88 },
    ],
  },
  {
    id: "look-w3",
    department: "women",
    name: "أبيض وجينز",
    tags: [
      { piece: "w-shirt", x: 56, y: 36 },
      { piece: "w-jeans", x: 24, y: 88 },
    ],
  },
  {
    id: "look-m1",
    department: "men",
    name: "كتان وجينز",
    tags: [
      { piece: "m-coat", x: 76, y: 24 },
      { piece: "m-sweat", x: 42, y: 44 },
      { piece: "m-jeans", x: 38, y: 84 },
    ],
  },
  {
    id: "look-m2",
    department: "men",
    name: "رمادي كامل",
    tags: [
      { piece: "m-hoodie", x: 50, y: 46 },
      { piece: "m-jogger", x: 28, y: 78 },
    ],
  },
  {
    id: "look-m3",
    department: "men",
    name: "ترابي وأبيض",
    tags: [
      { piece: "m-tan", x: 64, y: 28 },
      { piece: "m-white", x: 36, y: 72 },
    ],
  },
];

export const pieceById = (id: string) =>
  pieces.find((piece) => piece.id === id)!;

export const photo = (id: string) => `/demo/fashion/${id}.webp`;

/** Armpit-to-armpit width of a top laid flat, in cm. */
export const chestRange = { min: 42, max: 62, start: 51 } as const;

export function sizeForChest(cm: number): Size {
  if (cm <= 47) return "S";
  if (cm <= 52) return "M";
  if (cm <= 57) return "L";
  return "XL";
}

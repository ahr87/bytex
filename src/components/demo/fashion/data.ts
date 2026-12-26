/** Invented catalogue for the fashion demo store. Nothing here is a real product. */
export const sizes = ["S", "M", "L", "XL"] as const;
export type Size = (typeof sizes)[number];

export type GarmentColor = { id: string; name: string; swatch: string };

export type Garment = {
  id: string;
  kind: "top" | "bottom";
  name: string;
  cloth: string;
  price: number;
  colors: [GarmentColor, GarmentColor];
  soldOut: Size[];
};

export const garments: Garment[] = [
  {
    id: "tee",
    kind: "top",
    name: "تيشيرت واسع",
    cloth: "قطن سميك",
    price: 18000,
    colors: [
      { id: "navy", name: "مخطط كحلي", swatch: "#1d2c5e" },
      { id: "green", name: "أخضر", swatch: "#2f7d53" },
    ],
    soldOut: [],
  },
  {
    id: "sweater",
    kind: "top",
    name: "بلوزة تريكو",
    cloth: "صوف وقطن",
    price: 38000,
    colors: [
      { id: "red", name: "أحمر", swatch: "#d8412f" },
      { id: "cream", name: "كريمي", swatch: "#eadfca" },
    ],
    soldOut: ["S"],
  },
  {
    id: "shirt",
    kind: "top",
    name: "قميص كتان",
    cloth: "كتان خفيف",
    price: 32000,
    colors: [
      { id: "white", name: "أبيض", swatch: "#f4f1e8" },
      { id: "sky", name: "سمائي", swatch: "#9cc3e6" },
    ],
    soldOut: [],
  },
  {
    id: "vest",
    kind: "top",
    name: "سديري معيّن",
    cloth: "تريكو ناعم",
    price: 26000,
    colors: [
      { id: "green", name: "أخضر", swatch: "#1f5a43" },
      { id: "pink", name: "وردي", swatch: "#e58aa6" },
    ],
    soldOut: ["XL"],
  },
  {
    id: "satin",
    kind: "bottom",
    name: "تنورة ساتان",
    cloth: "ساتان ثقيل",
    price: 35000,
    colors: [
      { id: "blue", name: "أزرق", swatch: "#2546a8" },
      { id: "emerald", name: "زمردي", swatch: "#0f7a5c" },
    ],
    soldOut: [],
  },
  {
    id: "jeans",
    kind: "bottom",
    name: "جينز مستقيم",
    cloth: "دنيم 12 أونصة",
    price: 36000,
    colors: [
      { id: "indigo", name: "نيلي", swatch: "#2c426e" },
      { id: "light", name: "فاتح", swatch: "#7fa2c9" },
    ],
    soldOut: [],
  },
  {
    id: "check",
    kind: "bottom",
    name: "تنورة كاروهات",
    cloth: "صوف خفيف",
    price: 30000,
    colors: [
      { id: "red", name: "أحمر", swatch: "#c23a35" },
      { id: "olive", name: "زيتوني", swatch: "#a6a25c" },
    ],
    soldOut: ["S"],
  },
  {
    id: "wide",
    kind: "bottom",
    name: "بنطلون واسع",
    cloth: "كريب",
    price: 34000,
    colors: [
      { id: "sand", name: "رملي", swatch: "#cdb48c" },
      { id: "black", name: "أسود", swatch: "#26262b" },
    ],
    soldOut: ["XL"],
  },
];

export const tops = garments.filter((item) => item.kind === "top");
export const bottoms = garments.filter((item) => item.kind === "bottom");

export const garmentImage = (id: string, color: string) =>
  `/demo/fashion/${id}-${color}.webp`;

/** Pixel sizes of the renders: 10 px per cm for tops and bottoms alike. */
export const imageSize = {
  top: { width: 1200, height: 880 },
  bottom: { width: 1040, height: 1120 },
} as const;

/** Armpit-to-armpit width of a top laid flat, in cm. */
export const chestRange = { min: 42, max: 62, start: 51 } as const;

export function sizeForChest(cm: number): Size {
  if (cm <= 47) return "S";
  if (cm <= 52) return "M";
  if (cm <= 57) return "L";
  return "XL";
}

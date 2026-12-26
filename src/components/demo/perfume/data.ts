/** Invented catalogue for the perfume demo store. Nothing here is a real product. */
export type Scent = {
  id: string;
  name: string;
  line: string;
  notes: [top: string, heart: string, base: string];
  when: string;
  price50: number;
  price100: number;
  field: string;
  ink: string;
};

export const scents: Scent[] = [
  {
    id: "razqi",
    name: "رازقي",
    line: "شجرة الرازقي بباب بيت جدّتك، بعد ما ينرشّ الحوش بالماي.",
    notes: ["ورق أخضر", "رازقي", "مسك أبيض"],
    when: "للنهار",
    price50: 38000,
    price100: 58000,
    field: "#0f4a36",
    ink: "#f6f7e9",
  },
  {
    id: "juri",
    name: "جوري",
    line: "ورد جوري مقطوف الصبح، وبي لمعة حامض خفيفة.",
    notes: ["ليتشي", "ورد جوري", "باتشولي"],
    when: "للهدية",
    price50: 42000,
    price100: 64000,
    field: "#a91d49",
    ink: "#fff0ee",
  },
  {
    id: "oud",
    name: "عود",
    line: "دخان عود هادئ على خشب وجلد. يبقى على الثوب لليوم الثاني.",
    notes: ["زعفران", "عود", "جلد"],
    when: "للسهرة",
    price50: 55000,
    price100: 85000,
    field: "#3d1a1c",
    ink: "#ffe9d6",
  },
  {
    id: "hil",
    name: "هيل",
    line: "ريحة الچاي من يخدر على الفحم، والهيل آخر شي ينزل.",
    notes: ["هيل", "شاي أسود", "أرز"],
    when: "لكل يوم",
    price50: 35000,
    price100: 52000,
    field: "#b9c96a",
    ink: "#1e2a0c",
  },
  {
    id: "naranj",
    name: "نارنج",
    line: "قشر نارنج مفروك بالإيد، ووراه زهر القدّاح.",
    notes: ["نارنج", "قدّاح", "عنبر"],
    when: "للنهار",
    price50: 36000,
    price100: 54000,
    field: "#f59a23",
    ink: "#3a1a02",
  },
  {
    id: "matar",
    name: "أول مطر",
    line: "أول مطرة بتشرين على تراب حار. نظيف وبارد.",
    notes: ["هواء بارد", "تراب مبلول", "فيتيفر"],
    when: "لكل يوم",
    price50: 40000,
    price100: 60000,
    field: "#2c6a99",
    ink: "#f1f8ff",
  },
];

export const samplerPrice = 15000;
export const samplerSize = 3;

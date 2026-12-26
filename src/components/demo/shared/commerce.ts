/** Shared by every demo store. Orders never leave the visitor's browser tab. */
export const governorates = [
  "بغداد",
  "البصرة",
  "نينوى",
  "أربيل",
  "النجف",
  "كربلاء",
  "بابل",
  "الأنبار",
  "ديالى",
  "ذي قار",
  "صلاح الدين",
  "كركوك",
  "السليمانية",
  "دهوك",
  "حلبجة",
  "واسط",
  "ميسان",
  "المثنى",
  "الديوانية",
];

export function deliveryFee(governorate: string) {
  return governorate === "بغداد" ? 5000 : 8000;
}

export type CartLine = {
  key: string;
  title: string;
  detail: string;
  price: number;
  quantity: number;
  image: string;
  field: string;
  /** Show the whole picture instead of cropping its empty margins. */
  fit?: "contain";
};

export function cartTotal(lines: CartLine[]) {
  return lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
}

export type CheckoutValues = {
  name: string;
  phone: string;
  governorate: string;
  address: string;
};

export type CheckoutErrors = Partial<Record<keyof CheckoutValues, string>>;

export function validateCheckout(values: CheckoutValues): CheckoutErrors {
  const errors: CheckoutErrors = {};
  const phone = values.phone
    .replace(/[٠-٩]/gu, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/gu, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[\s()-]/gu, "");
  if (values.name.trim().length < 2)
    errors.name = "اكتب اسمك حتى نعرف لمن الطلب.";
  if (!/^(?:\+?964|0)?7\d{9}$/u.test(phone))
    errors.phone = "اكتب رقمًا عراقيًا يبدأ بـ 07 ومن 11 رقمًا.";
  if (!governorates.includes(values.governorate))
    errors.governorate = "اختر المحافظة حتى نحسب التوصيل.";
  if (values.address.trim().length < 4)
    errors.address = "اكتب المنطقة وأقرب نقطة دالّة.";
  return errors;
}

export function addCartLine(
  lines: CartLine[],
  line: Omit<CartLine, "quantity">,
): CartLine[] {
  return lines.some((item) => item.key === line.key)
    ? lines.map((item) =>
        item.key === line.key
          ? { ...item, quantity: Math.min(item.quantity + 1, 9) }
          : item,
      )
    : [...lines, { ...line, quantity: 1 }];
}

export function chooseDesignHref(
  whatsappNumber: string,
  design: string,
  storeName: string,
) {
  if (!whatsappNumber) return "/contact";
  const name = storeName.trim();
  const message = `مرحبًا BYTEX، أريد ${design}.${name ? ` اسم متجري: ${name}` : ""}`;
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * Moves the public copy from "custom design, no templates" to
 * "pick a storefront, we tailor it to your brand".
 *
 * Keys are the exact strings shipped by the original seed. Anything an admin
 * has edited no longer matches a key and is therefore left alone.
 */
export const positioningReplacements: Readonly<Record<string, string>> = {
  // Arabic: home
  "نصمّم متجرك من الصفر، نربطه بإعلانات إنستغرام وفيسبوك لتعرف أي إعلان جاب كل طلب، ثم نتولّى تشغيله ومتابعته كل شهر.":
    "اختر شكل متجرك وجرّبه قبل ما تطلب. نخصصه لهويتك، نربطه بإعلانات إنستغرام وفيسبوك لتعرف أي إعلان جاب كل طلب، ثم نتولّى تشغيله ومتابعته كل شهر.",
  "متاجر إلكترونية بتصميم خاص، لا قوالب": "اختر نموذجك، ونخصصه لهويتك",
  "CUSTOM DESIGN ✦ NO TEMPLATES ✦ ": "YOUR STORE ✦ YOUR NAME ✦ ",
  "تصميم خاص لمتجرك": "نموذج مخصص لهويتك",
  "ليس قالبًا آخر. متجر مصمَّم ليبيع، ونبقى معك بعد الإطلاق.":
    "اختر نموذجك، ونخصصه لهويتك. ونبقى معك بعد الإطلاق.",
  "تصميم خاص لمتجرك، لا قالب مكرر": "نموذج تختاره، بهوية تخصك",
  "هوية بصرية تناسب نشاطك وجمهورك. محرك المتجر نفسه مجرَّب ومستقر، والواجهة مختلفة لكل عميل.":
    "تجرّب النموذج بنفسك أولًا، ثم نضبط ألوانه وخطوطه وأقسامه على نشاطك ومنتجاتك.",
  "ثلاث واجهات متاجر بتصاميم مختلفة": "ثلاث واجهات متاجر بألوان مختلفة",
  "اختيار الباقة": "اختيار النموذج والباقة",
  "تقنيات حديثة، لا قوالب قديمة.": "تقنيات حديثة، ومتجر سريع.",
  "نماذج الأعمال": "نماذج المتاجر",
  // Arabic: inner pages
  "تصميم خاص لمتجرك لا قالب مكرر": "نموذج تختاره، بهوية تخصك",
  "واجهة تُصمَّم لتناسب نشاطك وطريقة عرض منتجاتك.":
    "نضبط الألوان والخطوط والأقسام على نشاطك وطريقة عرض منتجاتك.",
  "أمثلة تجريبية توضّح أنواع المتاجر التي يمكن بناؤها.":
    "افتح النموذج وتسوّق فيه كأنك زبون. إذا ناسبك، نخصصه باسمك وألوانك ومنتجاتك. نبدأ بنموذج العطور، ونموذجا الأزياء ومستحضرات التجميل قيد التصميم.",
  "استكشف نماذج تجريبية لتجارب متاجر يمكن تصميمها لعلامتك.":
    "جرّب نموذج متجر إلكتروني كامل قبل أن تطلبه، ثم نخصصه لاسمك وألوانك ومنتجاتك.",
  // Arabic: plans
  "تصميم خاص وسلة ودفع عند الاستلام":
    "نموذج مخصص لهويتك وسلة ودفع عند الاستلام",
  "الأكثر طلبًا": "ننصح بها",

  // English: home
  "We design your online store from scratch, connect it to your Instagram and Facebook ads so you know which ad brought each order, then run it for you every month.":
    "Pick a storefront and try it before you order. We tailor it to your brand, connect it to your Instagram and Facebook ads so you know which ad brought each order, then run it for you every month.",
  "Custom-designed online stores, not templates":
    "Pick a storefront. We make it yours.",
  "Custom store design": "A storefront tailored to you",
  "Not another template. A store designed to sell, with support after launch.":
    "Pick a storefront, we make it yours. And we stay after launch.",
  "A store designed for your business": "You pick it, we brand it",
  "A visual identity that fits your business and audience. The store engine is proven and stable; the storefront is designed for each client.":
    "Try the storefront yourself first. Then we fit its colors, type, and sections to your business and products.",
  "Three storefronts with distinct visual designs":
    "Three storefronts in different colors",
  "Modern technology, not old templates.": "Modern technology, a fast store.",
  // English: inner pages
  "Our work": "Store designs",
  "Store examples": "Shop in it before you order it",
  "A custom design for your store": "You pick it, we brand it",
  "A storefront designed to fit your business and the way you present your products.":
    "We fit the colors, type, and sections to your business and the way you present your products.",
  "Demo examples that show the kinds of storefronts we can build.":
    "Open a design and shop in it like a customer. If it fits, we tailor it to your name, colors, and products. Perfume comes first; fashion and beauty designs are in progress.",
  "Explore demo storefronts built for different businesses.":
    "Try a complete online store before you order it, then we tailor it to your name, colors, and products.",
  // English: plans
  "Custom design, shopping cart, and cash on delivery":
    "Tailored storefront, shopping cart, and cash on delivery",
  "Most popular": "Recommended",

  // Both locales: the old example named a real domain that is for sale.
  "bytex deploy — atoor-store": "bytex deploy — your-store",
  "bytex deploy --store atoor": "bytex deploy --store your-store",
  "Live at https://atoor.com": "Your store is live",
};

/** Labels added to the store-designs section for each locale. */
export const portfolioLabels = {
  ar: {
    tryLabel: "جرّب المتجر",
    chooseLabel: "اختر هذا النموذج",
    startingLabel: "التأسيس يبدأ من",
  },
  en: {
    tryLabel: "Try the store (in Arabic)",
    chooseLabel: "Choose this design",
    startingLabel: "Setup starts at",
  },
} as const;

/** Real demo stores, replacing the placeholder illustrations. */
export const perfumeDemo = {
  coverImageUrl: "/demo/perfume/cover.webp",
  url: "/demo/perfume",
} as const;

export const fashionDemo = {
  coverImageUrl: "/demo/fashion/cover.webp",
  url: "/demo/fashion",
} as const;

/** The designs-page sentence, updated when the fashion demo shipped. */
export const fashionReadyReplacements: Readonly<Record<string, string>> = {
  "افتح النموذج وتسوّق فيه كأنك زبون. إذا ناسبك، نخصصه باسمك وألوانك ومنتجاتك. نبدأ بنموذج العطور، ونموذجا الأزياء ومستحضرات التجميل قيد التصميم.":
    "افتح النموذج وتسوّق فيه كأنك زبون. إذا ناسبك، نخصصه باسمك وألوانك ومنتجاتك. نموذجا العطور والأزياء جاهزان، ومستحضرات التجميل قيد التصميم.",
  "Open a design and shop in it like a customer. If it fits, we tailor it to your name, colors, and products. Perfume comes first; fashion and beauty designs are in progress.":
    "Open a design and shop in it like a customer. If it fits, we tailor it to your name, colors, and products. Perfume and fashion are ready; a beauty design is in progress.",
};

export function replacePositioningCopy<T>(
  value: T,
  replacements: Readonly<Record<string, string>> = positioningReplacements,
): T {
  if (typeof value === "string") {
    return (
      Object.hasOwn(replacements, value) ? replacements[value] : value
    ) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => replacePositioningCopy(item, replacements)) as T;
  }
  if (value === null || typeof value !== "object" || value instanceof Date) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      replacePositioningCopy(item, replacements),
    ]),
  ) as T;
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const secondaryCtas = [
  {
    from: { text: "استعرض الباقات", href: "#pricing" },
    to: { text: "شاهد النماذج", href: "/work" },
  },
  {
    from: { text: "View plans", href: "#pricing" },
    to: { text: "See store designs", href: "/en/work" },
  },
];

/** New copy for one section; edited strings come back untouched. */
export function repositionSection(
  type: string,
  locale: "ar" | "en",
  content: JsonRecord,
): JsonRecord {
  const next = replacePositioningCopy(content);
  if (type === "portfolio") {
    // This heading is now the page title, so the section says something new.
    const title =
      next.title === "نماذج المتاجر" ? "تسوّق فيه قبل ما تطلبه" : next.title;
    return { ...portfolioLabels[locale], ...next, title };
  }
  if (type === "hero" && isRecord(next.secondaryCta)) {
    const { text, href } = next.secondaryCta;
    const match = secondaryCtas.find(
      ({ from }) => from.text === text && from.href === href,
    );
    if (match) return { ...next, secondaryCta: match.to };
  }
  return next;
}

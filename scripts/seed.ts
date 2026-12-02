import "dotenv/config";
import { db, pool } from "@/db/client";
import {
  addons,
  faqs,
  pages,
  plans,
  portfolioItems,
  sections,
  siteSettings,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { parseSectionContent } from "@/lib/content/section-schemas";

const whyItems = [
  {
    title: "تصميم خاص لمتجرك لا قالب مكرر",
    description: "واجهة تُصمَّم لتناسب نشاطك وطريقة عرض منتجاتك.",
  },
  {
    title: "سريع على الجوال",
    description: "نقيس كل متجر بـ Google PageSpeed قبل التسليم.",
  },
  {
    title: "آمن ومحمي",
    description: "HTTPS وحماية Cloudflare.",
  },
  {
    title: "مرتبط بإعلاناتك",
    description: "Pixel + Conversions API.",
  },
  {
    title: "تقرير شهري بالطلبات حسب كل إعلان",
    description: "تعرّف إلى الطلبات التي جاء بها كل إعلان.",
  },
  {
    title: "متجرك ملكك",
    description: "الدومين والبيانات باسمك.",
  },
];

const homeSections = [
  {
    key: "hero",
    type: "hero" as const,
    sortOrder: 0,
    content: {
      headline: "متجرك يستقبل الطلبات، بدل رسائل تضيع في الخاص",
      subline:
        "نصمّم لك متجرًا إلكترونيًا بتصميم خاص بك، مرتبطًا بإعلانات إنستغرام وفيسبوك، لتعرف عدد الطلبات التي جاء بها كل إعلان، ثم نتولّى تشغيله ومتابعته.",
      primaryCta: { text: "اطلب عرض سعر", href: "#quote-calculator" },
      secondaryCta: { text: "استعرض الباقات", href: "#pricing" },
    },
  },
  {
    key: "story_scroll",
    type: "story_scroll" as const,
    sortOrder: 1,
    content: {
      title: "من المحادثات إلى متجر واضح",
      paragraphs: [
        "تساعد بايتكس البائعين عبر إنستغرام وواتساب على إنشاء متجر إلكتروني خاص بأعمالهم.",
        "نجمع تجربة الطلب وقياس الإعلانات ومتابعة المتجر في خدمة واحدة.",
      ],
    },
  },
  {
    key: "problem",
    type: "problem" as const,
    sortOrder: 2,
    content: {
      title: "حين تتوزع الطلبات بين الرسائل",
      items: [
        "يصعب تتبّع الطلبات عندما تصل عبر محادثات متعددة.",
        "قد لا تعرف أي إعلان جلب لك طلبًا فعليًا.",
        "إدارة المنتجات والطلبات يدويًا تستهلك وقتك.",
      ],
    },
  },
  {
    key: "why_bytex",
    type: "why_bytex" as const,
    sortOrder: 3,
    content: {
      title: "ما الذي يقدّمه لك متجر بايتكس؟",
      items: whyItems,
    },
  },
  {
    key: "process_steps",
    type: "process_steps" as const,
    sortOrder: 4,
    content: {
      title: "خطوات العمل",
      steps: [
        { title: "اختيار الباقة" },
        { title: "إرسال المحتوى" },
        { title: "التصميم والمراجعة" },
        { title: "الإطلاق والمتابعة" },
      ],
    },
  },
  {
    key: "pricing",
    type: "pricing" as const,
    sortOrder: 5,
    content: {
      title: "باقات المتاجر",
      description: "اختر الباقة التي تناسب احتياج متجرك.",
      setupLabel: "رسوم التأسيس",
      monthlyLabel: "الاشتراك الشهري",
      annualLabel: "الاشتراك السنوي",
      currencyLabel: "دينار عراقي",
      featuresLabel: "تتضمن",
    },
  },
  {
    key: "quote_calculator",
    type: "quote_calculator" as const,
    sortOrder: 6,
    content: {
      title: "قدّر تكلفة الإضافات",
      description: "راجع أسعار الخدمات الإضافية المتاحة مع باقتك.",
      setupLabel: "رسوم التأسيس",
      monthlyLabel: "الاشتراك الشهري",
      addonsLabel: "الخدمات الإضافية",
      currencyLabel: "دينار عراقي",
    },
  },
  {
    key: "portfolio",
    type: "portfolio" as const,
    sortOrder: 7,
    content: {
      title: "نماذج المتاجر",
      description: "أمثلة تجريبية توضّح أنواع المتاجر التي يمكن بناؤها.",
      demoLabel: "نموذج تجريبي",
    },
  },
  {
    key: "faq",
    type: "faq" as const,
    sortOrder: 8,
    content: {
      title: "الأسئلة الشائعة",
    },
  },
  {
    key: "cta_band",
    type: "cta_band" as const,
    sortOrder: 9,
    content: {
      title: "ابدأ بخطوة واضحة لمتجرك",
      description: "شاركنا تفاصيل نشاطك لنعدّ لك عرضًا يناسب احتياجك.",
      cta: { text: "اطلب عرض سعر", href: "#quote-calculator" },
    },
  },
];

async function seed() {
  await db
    .insert(siteSettings)
    .values({
      id: 1,
      siteName: "بايتكس",
      whatsappNumber: "9647722221646",
      email: "info@bytexiq.com",
      instagramUrl: "",
      defaultSeoTitle: "بايتكس | متجرك الإلكتروني في العراق",
      defaultSeoDescription:
        "متاجر إلكترونية مخصصة للبائعين عبر إنستغرام وواتساب، مع ربط الإعلانات ومتابعة المتجر.",
      ogImageUrl: "",
      metaPixelId: null,
      primaryCtaText: "اطلب عرض سعر",
      maintenanceMode: false,
    })
    .onConflictDoNothing();

  const [homePage] = await db
    .insert(pages)
    .values({
      slug: "home",
      title: "بايتكس",
      seoTitle: "بايتكس | متجرك الإلكتروني في العراق",
      seoDescription:
        "متاجر إلكترونية مخصصة للبائعين عبر إنستغرام وواتساب، مع ربط الإعلانات ومتابعة المتجر.",
      published: true,
      sortOrder: 0,
    })
    .onConflictDoNothing({ target: pages.slug })
    .returning();

  const [existingHome] = homePage
    ? [homePage]
    : await db.select().from(pages).where(eq(pages.slug, "home"));
  if (!existingHome) {
    throw new Error("Could not create or load the home page seed.");
  }

  for (const section of homeSections) {
    await db
      .insert(sections)
      .values({
        pageId: existingHome.id,
        seedKey: `home:${section.key}`,
        type: section.type,
        sortOrder: section.sortOrder,
        visible: true,
        content: parseSectionContent(section.type, section.content),
      })
      .onConflictDoNothing({ target: sections.seedKey });
  }

  const planFeatures = whyItems.map((item) => item.title);
  await db
    .insert(plans)
    .values([
      {
        name: "متجر",
        slug: "store",
        setupPriceIqd: 99000,
        monthlyPriceIqd: 29000,
        annualPriceIqd: 290000,
        badge: null,
        features: planFeatures,
        highlighted: false,
        visible: true,
        sortOrder: 0,
      },
      {
        name: "متجر + نمو",
        slug: "store-growth",
        setupPriceIqd: 199000,
        monthlyPriceIqd: 59000,
        annualPriceIqd: 590000,
        badge: "الأكثر طلبًا",
        features: [
          ...planFeatures,
          "كتالوج المنتجات في إعلانات Meta",
          "تقرير شهري بالمبيعات من كل إعلان",
          "4 تعديلات شهريًا",
        ],
        highlighted: true,
        visible: true,
        sortOrder: 1,
      },
    ])
    .onConflictDoNothing({ target: plans.slug });

  await db
    .insert(addons)
    .values([
      { name: "رفع منتج إضافي", priceIqd: 1500, unit: "للمنتج", sortOrder: 0 },
      { name: "صفحة إضافية", priceIqd: 25000, unit: "للصفحة", sortOrder: 1 },
      { name: "نسخة إنجليزية", priceIqd: 100000, unit: "للمتجر", sortOrder: 2 },
    ])
    .onConflictDoNothing({ target: addons.name });

  await db
    .insert(faqs)
    .values([
      {
        question: "لماذا يوجد اشتراك شهري؟",
        answer:
          "تفاصيل التشغيل والمتابعة المشمولة بالاشتراك تُوضَّح في عرض السعر المكتوب قبل بدء العمل.",
        sortOrder: 0,
      },
      {
        question: "ما طرق الدفع المتاحة؟",
        answer: "تُوضَّح وسائل الدفع المتاحة في عرض السعر قبل تأكيد الطلب.",
        sortOrder: 1,
      },
      {
        question: "كيف يطلب الزبون ويدفع؟",
        answer:
          "تُحدَّد طريقة إتمام الطلب والدفع بما يناسب نشاطك، وتُوضَّح ضمن تفاصيل المتجر.",
        sortOrder: 2,
      },
      {
        question: "هل يمكنني إيقاف الاشتراك؟",
        answer:
          "تُوضَّح شروط الاشتراك والإيقاف في الاتفاق المكتوب قبل بدء الخدمة.",
        sortOrder: 3,
      },
      {
        question: "من يتولى رفع المنتجات؟",
        answer: "تُحدَّد مسؤولية رفع المنتجات وعددها ضمن الباقة وعرض السعر.",
        sortOrder: 4,
      },
      {
        question: "كم يستغرق التنفيذ؟",
        answer: "تُحدَّد المدة في العرض المكتوب حسب حجم المتجر",
        sortOrder: 5,
      },
    ])
    .onConflictDoNothing({ target: faqs.question });

  await db
    .insert(portfolioItems)
    .values([
      {
        seedKey: "demo:perfume",
        title: "متجر عطور تجريبي",
        category: "العطور",
        coverImageUrl: "/demo-perfume.svg",
        gallery: ["/demo-perfume.svg"],
        url: null,
        isDemo: true,
        visible: true,
        sortOrder: 0,
      },
      {
        seedKey: "demo:clothing",
        title: "متجر أزياء تجريبي",
        category: "الأزياء",
        coverImageUrl: "/demo-clothing.svg",
        gallery: ["/demo-clothing.svg"],
        url: null,
        isDemo: true,
        visible: true,
        sortOrder: 1,
      },
    ])
    .onConflictDoNothing({ target: portfolioItems.seedKey });
}

seed()
  .then(() => console.info("Seed data inserted where records were missing."))
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });

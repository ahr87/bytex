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
import { and, eq } from "drizzle-orm";
import { parseSectionContent } from "@/lib/content/section-schemas";
import type { SectionType } from "@/lib/content/types";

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
      chatBubbles: ["بكم هذا؟", "هل التوصيل متوفر؟", "أريد طلب هذا المنتج"],
      skipIntroLabel: "تخطّي الحركة",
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
      stages: [
        {
          title: "رسائل متفرقة",
          messages: [
            "بكم هذا المنتج؟",
            "هل التوصيل متوفر؟",
            "أين أجد بقية الألوان؟",
          ],
        },
        {
          title: "واجهة متجر واضحة",
          storefrontLabel: "متجر إلكتروني خاص بنشاطك",
        },
        {
          title: "الطلبات في مكان واحد",
          notification: "طلب جديد — البصرة",
        },
        {
          title: "مصدر كل طلب معروف",
          sourceLabel: "مصدر الطلب: إعلان إنستغرام",
        },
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
  {
    key: "logos_marquee",
    type: "logos_marquee" as const,
    sortOrder: 10,
    content: {
      title: "كل ما يحتاجه متجرك في مكان واحد",
      items: [
        "تصميم خاص لمتجرك",
        "تجربة سريعة على الجوال",
        "ربط الإعلانات",
        "متابعة الطلبات",
        "بيانات المتجر ملكك",
      ],
    },
  },
];

type SeedSection = {
  key: string;
  type: SectionType;
  sortOrder: number;
  content: unknown;
};

const pageSeeds: Array<{
  slug: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  sortOrder: number;
  sections: SeedSection[];
}> = [
  {
    slug: "pricing",
    title: "الباقات",
    seoTitle: "باقات المتاجر الإلكترونية | بايتكس",
    seoDescription:
      "قارن باقات المتاجر الإلكترونية والخدمات الإضافية من بايتكس.",
    sortOrder: 1,
    sections: [
      {
        key: "pricing",
        type: "pricing",
        sortOrder: 0,
        content: {
          title: "باقات المتاجر",
          description:
            "اختر الباقة المناسبة، ثم ناقش التفاصيل في عرض السعر المكتوب.",
          setupLabel: "رسوم التأسيس",
          monthlyLabel: "الاشتراك الشهري",
          annualLabel: "الاشتراك السنوي",
          currencyLabel: "دينار عراقي",
          featuresLabel: "تتضمن",
        },
      },
      {
        key: "quote_calculator",
        type: "quote_calculator",
        sortOrder: 1,
        content: {
          title: "قدّر تكلفة الإضافات",
          description:
            "اختر الخدمات الإضافية لمراجعة تقدير أولي قبل طلب العرض.",
          setupLabel: "رسوم التأسيس",
          monthlyLabel: "الاشتراك الشهري",
          addonsLabel: "الخدمات الإضافية",
          currencyLabel: "دينار عراقي",
        },
      },
      {
        key: "faq",
        type: "faq",
        sortOrder: 2,
        content: { title: "الأسئلة الشائعة" },
      },
    ],
  },
  {
    slug: "work",
    title: "نماذج الأعمال",
    seoTitle: "نماذج المتاجر الإلكترونية | بايتكس",
    seoDescription: "استكشف نماذج تجريبية لتجارب متاجر يمكن تصميمها لعلامتك.",
    sortOrder: 2,
    sections: [
      {
        key: "portfolio",
        type: "portfolio",
        sortOrder: 0,
        content: {
          title: "نماذج المتاجر",
          description: "أمثلة تجريبية توضّح أنواع المتاجر التي يمكن بناؤها.",
          demoLabel: "نموذج تجريبي",
        },
      },
    ],
  },
  {
    slug: "about",
    title: "عن بايتكس",
    seoTitle: "عن بايتكس",
    seoDescription: "نتعرّف إلى بايتكس وخدماتها للبائعين عبر إنستغرام وواتساب.",
    sortOrder: 3,
    sections: [
      {
        key: "about_intro",
        type: "rich_text",
        sortOrder: 0,
        content: {
          title: "نبني متجرًا يناسب طريقة عملك",
          body: "بايتكس شركة عراقية تساعد البائعين عبر إنستغرام وواتساب على الانتقال من المحادثات المتفرقة إلى تجربة متجر إلكتروني واضحة. نجمع التصميم، وإعداد المتجر، وربط الإعلانات، والمتابعة ضمن نطاق يُحدَّد معك قبل بدء العمل.",
        },
      },
      {
        key: "why_bytex",
        type: "why_bytex",
        sortOrder: 1,
        content: {
          title: "كيف نساعدك؟",
          items: whyItems,
        },
      },
      {
        key: "process_steps",
        type: "process_steps",
        sortOrder: 2,
        content: {
          title: "طريقة العمل",
          steps: [
            { title: "نستمع إلى احتياج نشاطك" },
            { title: "نحدد نطاق العمل وعرض السعر" },
            { title: "نصمم المتجر ونراجعه معك" },
            { title: "نطلقه ونتابع التفاصيل المتفق عليها" },
          ],
        },
      },
    ],
  },
  {
    slug: "contact",
    title: "تواصل معنا",
    seoTitle: "اطلب عرض سعر لمتجرك | بايتكس",
    seoDescription: "أرسل تفاصيل نشاطك للحصول على عرض سعر مناسب لمتجرك.",
    sortOrder: 4,
    sections: [
      {
        key: "quote_form",
        type: "quote_calculator",
        sortOrder: 0,
        content: {
          title: "لنبدأ بتفاصيل نشاطك",
          description:
            "أرسل المعلومات الأساسية، وسنتواصل معك لمناقشة نطاق العمل.",
          setupLabel: "رسوم التأسيس",
          monthlyLabel: "الاشتراك الشهري",
          addonsLabel: "الخدمات الإضافية",
          currencyLabel: "دينار عراقي",
          form: {
            title: "طلب عرض سعر",
            nameLabel: "الاسم",
            businessTypeLabel: "نوع النشاط",
            businessTypeOptions: ["أزياء", "عطور", "مستحضرات تجميل", "أخرى"],
            phoneLabel: "رقم الهاتف أو واتساب",
            productsCountLabel: "عدد المنتجات التقريبي",
            channelLabel: "قناة البيع الحالية",
            channelOptions: ["إنستغرام", "واتساب", "إنستغرام وواتساب", "أخرى"],
            desiredDateLabel: "موعد مناسب للتواصل",
            planLabel: "الباقة المناسبة",
            addonsLabel: "خدمات إضافية",
            estimateLabel: "التقدير الأولي لرسوم التأسيس",
            consentLabel: "أوافق على استخدام بياناتي للرد على هذا الطلب.",
            privacyLinkText: "سياسة الخصوصية",
            submitLabel: "إرسال طلب العرض",
            submittingLabel: "جارٍ إرسال الطلب",
            successTitle: "وصل طلبك",
            successMessage:
              "سنراجع التفاصيل ونتواصل معك لمناقشة الخطوة التالية.",
            errorMessage: "تعذّر إرسال الطلب الآن. حاول مرة أخرى لاحقًا.",
            invalidMessage: "راجع الحقول المطلوبة وتأكد من رقم الهاتف.",
          },
        },
      },
    ],
  },
  {
    slug: "privacy",
    title: "سياسة الخصوصية",
    seoTitle: "سياسة الخصوصية | بايتكس",
    seoDescription: "مسودة سياسة الخصوصية لمراجعتها وتعديلها قبل النشر الرسمي.",
    sortOrder: 5,
    sections: [
      {
        key: "privacy_draft",
        type: "rich_text",
        sortOrder: 0,
        content: {
          title: "مسودة قابلة للتحرير",
          body: "هذه مسودة أولية وليست سياسة قانونية نهائية. عند إرسال نموذج التواصل، تُستخدم المعلومات التي تدخلها للرد على طلبك ومناقشة احتياج متجرك. لا ترسل كلمات مرور أو بيانات دفع عبر النموذج. قبل النشر، راجع طرق التحليل والتتبع المستخدمة فعليًا، ومزودي الخدمات، وفترات الاحتفاظ بالبيانات، وحقوق أصحاب البيانات، ووسائل التواصل الخاصة بطلبات الخصوصية. يلزم اعتماد النص النهائي بما يتوافق مع القوانين المعمول بها.",
        },
      },
    ],
  },
  {
    slug: "terms",
    title: "الشروط والأحكام",
    seoTitle: "الشروط والأحكام | بايتكس",
    seoDescription: "مسودة شروط الخدمة لمراجعتها وتعديلها قبل النشر الرسمي.",
    sortOrder: 6,
    sections: [
      {
        key: "terms_draft",
        type: "rich_text",
        sortOrder: 0,
        content: {
          title: "مسودة قابلة للتحرير",
          body: "هذه مسودة أولية وليست شروطًا قانونية نهائية. إرسال نموذج التواصل لا ينشئ عقدًا أو التزامًا ببدء الخدمة. يوضّح عرض السعر والاتفاق المكتوب نطاق العمل، والأسعار، والاستضافة، والصيانة، والملكية، ومدة التنفيذ، والتعديلات، وشروط الإيقاف. راجع النص النهائي واعتمده قانونيًا قبل نشره أو الاعتماد عليه.",
        },
      },
    ],
  },
  {
    slug: "not-found",
    title: "الصفحة غير موجودة",
    seoTitle: "الصفحة غير موجودة | بايتكس",
    seoDescription: "تعذّر العثور على الصفحة المطلوبة.",
    sortOrder: 7,
    sections: [
      {
        key: "lost_page",
        type: "rich_text",
        sortOrder: 0,
        content: {
          title: "يبدو أن الرسالة لم تصل",
          body: "الصفحة التي تبحث عنها غير متاحة. يمكنك العودة إلى الصفحة الرئيسية ومتابعة استكشاف الموقع.",
        },
      },
      {
        key: "home_link",
        type: "cta_band",
        sortOrder: 1,
        content: {
          title: "ابدأ من جديد",
          description: "ارجع إلى الصفحة الرئيسية.",
          cta: { text: "العودة إلى الرئيسية", href: "/" },
        },
      },
    ],
  },
];

async function ensurePage(
  values:
    | (typeof pageSeeds)[number]
    | {
        slug: "home";
        title: string;
        seoTitle: string;
        seoDescription: string;
        sortOrder: number;
      },
) {
  const [inserted] = await db
    .insert(pages)
    .values({
      slug: values.slug,
      title: values.title,
      seoTitle: values.seoTitle,
      seoDescription: values.seoDescription,
      published: true,
      sortOrder: values.sortOrder,
    })
    .onConflictDoNothing({ target: pages.slug })
    .returning();

  if (inserted) return inserted;
  const [existing] = await db
    .select()
    .from(pages)
    .where(eq(pages.slug, values.slug))
    .limit(1);
  if (!existing)
    throw new Error(`Could not create or load page: ${values.slug}`);
  return existing;
}

async function ensureSection(
  pageId: number,
  section: SeedSection,
  seedPrefix: string,
) {
  const seedKey = `${seedPrefix}:${section.key}`;
  const [inserted] = await db
    .insert(sections)
    .values({
      pageId,
      seedKey,
      type: section.type,
      sortOrder: section.sortOrder,
      visible: true,
      content: parseSectionContent(section.type, section.content),
    })
    .onConflictDoNothing({ target: sections.seedKey })
    .returning();

  if (inserted) return;
  const [existing] = await db
    .select()
    .from(sections)
    .where(eq(sections.seedKey, seedKey))
    .limit(1);
  if (!existing)
    throw new Error(`Could not create or load section: ${seedKey}`);

  const mergedContent = {
    ...(section.content as Record<string, unknown>),
    ...(existing.content as Record<string, unknown>),
  };
  const parsedContent = parseSectionContent(section.type, mergedContent);
  if (JSON.stringify(parsedContent) !== JSON.stringify(existing.content)) {
    await db
      .update(sections)
      .set({ content: parsedContent })
      .where(eq(sections.id, existing.id));
  }
}

async function seed() {
  await db
    .insert(siteSettings)
    .values({
      id: 1,
      siteName: "BYTEX | بايتكس",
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

  await db
    .update(siteSettings)
    .set({ siteName: "BYTEX | بايتكس" })
    .where(and(eq(siteSettings.id, 1), eq(siteSettings.siteName, "بايتكس")));

  const existingHome = await ensurePage({
    slug: "home",
    title: "بايتكس",
    seoTitle: "بايتكس | متجرك الإلكتروني في العراق",
    seoDescription:
      "متاجر إلكترونية مخصصة للبائعين عبر إنستغرام وواتساب، مع ربط الإعلانات ومتابعة المتجر.",
    sortOrder: 0,
  });

  for (const section of homeSections) {
    await ensureSection(existingHome.id, section, "home");
  }

  for (const pageSeed of pageSeeds) {
    const page = await ensurePage(pageSeed);
    for (const section of pageSeed.sections) {
      await ensureSection(page.id, section, pageSeed.slug);
    }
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

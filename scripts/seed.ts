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
import { and, eq, ilike, inArray, or, sql } from "drizzle-orm";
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
      headline: "متجرك يستقبل الطلبات بدل رسائل تضيع في الخاص",
      headlineParts: [
        { text: "متجرك" },
        { text: "يستقبل الطلبات", highlight: true },
        { text: "بدل" },
        { text: "رسائل" },
        { text: "تضيع" },
        { text: "في الخاص" },
      ],
      subline:
        "نصمّم متجرك من الصفر، نربطه بإعلانات إنستغرام وفيسبوك لتعرف أي إعلان جاب كل طلب، ثم نتولّى تشغيله ومتابعته كل شهر.",
      badgeText: "متاجر إلكترونية بتصميم خاص، لا قوالب",
      circleBadgeText: "تصميم خاص ✦ لا قوالب ✦ تصميم خاص ✦ لا قوالب ✦",
      primaryCta: { text: "اطلب عرض سعر", href: "#cta-band" },
      secondaryCta: { text: "استعرض الباقات", href: "#pricing" },
      highlights: [
        "دفع عند الاستلام",
        "Pixel + Conversions API",
        "الدومين باسمك",
      ],
      image_url: "/brand/3d/hero-phone.webp",
      image_alt: "جوال يعرض متجرًا إلكترونيًا تصله إشعارات الطلبات بدل الرسائل",
      menuLabel: "MENU",
      menuOpenLabel: "فتح القائمة",
      menuCloseLabel: "إغلاق القائمة",
      mobileCtaText: "اطلب عرض سعر عبر واتساب",
      mobileMenuLinks: [
        { text: "لماذا BYTEX", href: "#why" },
        { text: "آلية العمل", href: "#how" },
        { text: "الباقات", href: "#pricing" },
        { text: "نماذج الأعمال", href: "/work" },
      ],
      chatBubbles: ["بكم هذا؟", "هل التوصيل متوفر؟", "أريد طلب هذا المنتج"],
      skipIntroLabel: "تخطي المقدمة",
    },
  },
  {
    key: "benefits_marquee",
    type: "benefits_marquee" as const,
    sortOrder: 1,
    content: {
      items: [
        "تصميم خاص لمتجرك",
        "دفع عند الاستلام",
        "Pixel + Conversions API",
        "تقرير شهري بالطلبات",
        "سريع على الجوال",
        "الدومين والبيانات باسمك",
      ],
    },
  },
  {
    key: "why_bytex",
    type: "why_bytex" as const,
    sortOrder: 2,
    content: {
      title: "ليس قالبًا آخر. متجر مصمَّم ليبيع، ونبقى معك بعد الإطلاق.",
      navLabel: "لماذا BYTEX",
      eyebrow: "WHY BYTEX",
      items: [
        {
          variant: "showcase",
          title: "تصميم خاص لمتجرك، لا قالب مكرر",
          description:
            "هوية بصرية تناسب نشاطك وجمهورك. محرك المتجر نفسه مجرَّب ومستقر، والواجهة مختلفة لكل عميل.",
          image_url: "/brand/3d/custom-design.webp",
          image_alt: "ثلاث واجهات متاجر بتصاميم مختلفة",
        },
        {
          variant: "speed",
          title: "سريع على الجوال",
          description: "تقرير Google PageSpeed مع كل متجر.",
        },
        {
          variant: "ads",
          title: "مرتبط بإعلاناتك",
          description: "تعرف أي إعلان جاب كل طلب.",
          image_url: "/brand/3d/ads-growth.webp",
          image_alt: "رسم يوضح نمو الإعلانات",
        },
        {
          variant: "security",
          title: "آمن ومحمي",
          description: "HTTPS وحماية Cloudflare وتحقق ثنائي للإدارة.",
        },
        {
          variant: "report",
          title: "تقرير شهري",
          description: "الطلبات حسب كل إعلان، والسرعة، والتشغيل.",
        },
      ],
    },
  },
  {
    key: "process_steps",
    type: "process_steps" as const,
    sortOrder: 3,
    content: {
      title: "من أول رسالة إلى أول طلب، في أربع خطوات.",
      navLabel: "آلية العمل",
      steps: [
        {
          title: "اختيار الباقة",
          description: "ست أسئلة، وعرض سعر مكتوب في اليوم نفسه.",
        },
        {
          title: "إرسال المحتوى",
          description: "الشعار والصور والمنتجات وأجور التوصيل.",
        },
        {
          title: "التصميم والمراجعة",
          description: "تجرّب متجرك قبل الإطلاق، مع جولتي تعديل.",
        },
        {
          title: "الإطلاق والمتابعة",
          description: "طلب تجريبي حقيقي، ثم مراقبة وتقرير كل شهر.",
        },
      ],
    },
  },
  {
    key: "tech_stack",
    type: "tech_stack" as const,
    sortOrder: 4,
    content: {
      title: "تقنيات حديثة، لا قوالب قديمة.",
      navLabel: "التقنيات",
      eyebrow: "OUR STACK",
      items: [
        { icon: "cloudflare", label: "Cloudflare" },
        { icon: "nextjs", label: "Next.js" },
        { icon: "react", label: "React" },
        { icon: "typescript", label: "TypeScript" },
        { icon: "postgresql", label: "PostgreSQL" },
        { icon: "meta", label: "Meta" },
        { icon: "github", label: "GitHub" },
        { icon: "docker", label: "Docker" },
      ],
      terminalTitle: "bytex deploy — atoor-store",
      terminalLines: [
        "bytex deploy --store atoor",
        "Code checks passed",
        "Database ready",
        "Test order placed → COD confirmed",
        "Ads tracking verified",
        "Firewall + SSL active",
        "Daily backup scheduled",
        "Live at https://atoor.com",
      ],
    },
  },
  {
    key: "security",
    type: "security" as const,
    sortOrder: 5,
    content: {
      title: "حماية بطبقات، من الشبكة حتى قاعدة البيانات.",
      navLabel: "الحماية",
      eyebrow: "SECURITY",
      image_url: "/brand/3d/security-shield.webp",
      image_alt: "درع حماية مع قفل",
      protections: [
        {
          risk: "كلمة مرور مسروقة؟",
          response: "تحقق ثنائي إلزامي، وحدّ لمحاولات الدخول.",
        },
        {
          risk: "تلاعب بالأسعار؟",
          response: "الخادم يعيد حساب كل سعر ومجموع.",
        },
        {
          risk: "هجمات وبوتات؟",
          response: "Cloudflare وحدود طلبات وحماية النماذج.",
        },
        {
          risk: "حقن SQL أو XSS؟",
          response: "استعلامات محمية وسياسة CSP صارمة.",
        },
      ],
      commitments: [
        "فحص التشغيل كل 5 دقائق",
        "نسخة احتياطية يومية · 30 يومًا",
        "لا نخزّن بيانات البطاقات",
      ],
    },
  },
  {
    key: "pricing",
    type: "pricing" as const,
    sortOrder: 6,
    content: {
      title: 'باقات واضحة. بلا "السعر في الخاص".',
      navLabel: "الباقات",
      setupLabel: "تأسيس",
      monthlyLabel: "الاشتراك الشهري",
      annualLabel: "الاشتراك السنوي",
      currencyLabel: "دينار عراقي",
      featuresLabel: "تتضمن",
      monthlyToggleLabel: "شهري",
      annualToggleLabel: "سنوي · شهران مجانًا",
      monthlyPeriodLabel: "شهريًا",
      annualPeriodLabel: "سنويًا",
      planCtaLabel: "اطلب هذه الباقة",
      foundingNote: "أسعار المؤسسين لأول 10 عملاء، ثابتة لمدة 12 شهرًا.",
    },
  },
  {
    key: "faq",
    type: "faq" as const,
    sortOrder: 7,
    content: {
      title: "أسئلة تتكرر",
    },
  },
  {
    key: "cta_band",
    type: "cta_band" as const,
    sortOrder: 8,
    content: {
      title: "جاهز تحوّل رسائلك إلى طلبات؟",
      cta: { text: "راسلنا على واتساب", href: "#top" },
      supportHours: "الدعم من السبت إلى الخميس، 10 صباحًا – 9 مساءً",
    },
  },
  {
    key: "story_scroll",
    type: "story_scroll" as const,
    sortOrder: 90,
    visible: false,
    content: {
      title: "من المحادثات إلى متجر واضح",
      paragraphs: [
        "تساعد بايتكس البائعين عبر إنستغرام وواتساب على إنشاء متجر إلكتروني خاص بأعمالهم.",
        "نجمع تجربة الطلب وقياس الإعلانات ومتابعة المتجر في خدمة واحدة.",
      ],
      stages: [
        { title: "رسائل متفرقة", messages: ["بكم هذا المنتج؟"] },
        {
          title: "واجهة متجر واضحة",
          storefrontLabel: "متجر إلكتروني خاص بنشاطك",
        },
        { title: "الطلبات في مكان واحد", notification: "طلب جديد — البصرة" },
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
    sortOrder: 91,
    visible: false,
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
    key: "quote_calculator",
    type: "quote_calculator" as const,
    sortOrder: 92,
    visible: false,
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
    sortOrder: 93,
    visible: false,
    content: {
      title: "نماذج المتاجر",
      description: "أمثلة تجريبية توضّح أنواع المتاجر التي يمكن بناؤها.",
      demoLabel: "نموذج تجريبي",
    },
  },
  {
    key: "logos_marquee",
    type: "logos_marquee" as const,
    sortOrder: 94,
    visible: false,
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
  visible?: boolean;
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
  replaceExisting = false,
) {
  const seedKey = `${seedPrefix}:${section.key}`;
  const [inserted] = await db
    .insert(sections)
    .values({
      pageId,
      seedKey,
      type: section.type,
      sortOrder: section.sortOrder,
      visible: section.visible ?? true,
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

  if (replaceExisting) {
    await db
      .update(sections)
      .set({
        pageId,
        type: section.type,
        sortOrder: section.sortOrder,
        visible: section.visible ?? true,
        content: parseSectionContent(section.type, section.content),
      })
      .where(eq(sections.id, existing.id));
    return;
  }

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
  await db
    .update(siteSettings)
    .set({ instagramUrl: "https://www.instagram.com/bytex.iq/" })
    .where(and(eq(siteSettings.id, 1), eq(siteSettings.instagramUrl, "")));

  const existingHome = await ensurePage({
    slug: "home",
    title: "بايتكس",
    seoTitle: "بايتكس | متجرك الإلكتروني في العراق",
    seoDescription:
      "متاجر إلكترونية مخصصة للبائعين عبر إنستغرام وواتساب، مع ربط الإعلانات ومتابعة المتجر.",
    sortOrder: 0,
  });

  for (const section of homeSections) {
    await ensureSection(existingHome.id, section, "home", true);
  }

  for (const pageSeed of pageSeeds) {
    const page = await ensurePage(pageSeed);
    for (const section of pageSeed.sections) {
      await ensureSection(page.id, section, pageSeed.slug);
    }
  }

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
        features: [
          "تصميم خاص وسلة ودفع عند الاستلام",
          "أجور توصيل حسب المحافظة",
          "تعديلان شهريًا ومراقبة ونسخ احتياطي",
        ],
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
          "كل مزايا المتجر",
          "كتالوج منتجاتك في إعلانات Meta",
          "تقرير شهري بالمبيعات من كل إعلان",
          "4 تعديلات شهريًا وأولوية في الدعم",
        ],
        highlighted: true,
        visible: true,
        sortOrder: 1,
      },
    ])
    .onConflictDoUpdate({
      target: plans.slug,
      set: { features: sql`excluded.features` },
    });

  await db
    .insert(addons)
    .values([
      { name: "رفع منتج إضافي", priceIqd: 1500, unit: "للمنتج", sortOrder: 0 },
      { name: "صفحة إضافية", priceIqd: 25000, unit: "للصفحة", sortOrder: 1 },
      { name: "نسخة إنجليزية", priceIqd: 100000, unit: "للمتجر", sortOrder: 2 },
    ])
    .onConflictDoNothing({ target: addons.name });

  await db
    .update(faqs)
    .set({ visible: false })
    .where(
      or(
        inArray(faqs.question, [
          "لماذا يوجد اشتراك شهري؟",
          "ما طرق الدفع المتاحة؟",
          "كيف يطلب الزبون ويدفع؟",
          "هل يمكنني إيقاف الاشتراك؟",
          "من يتولى رفع المنتجات؟",
          "كم يستغرق التنفيذ؟",
        ]),
        ilike(faqs.question, "%Cloudflare%"),
        ilike(faqs.question, "%Meta%"),
        ilike(faqs.question, "%تقنيات%"),
        ilike(faqs.question, "%تكنولوجيا%"),
      ),
    );

  await db
    .insert(faqs)
    .values([
      {
        question: "لماذا يوجد اشتراك شهري؟",
        answer:
          "يغطي الاستضافة والدومين والمراقبة والنسخ الاحتياطي والتعديلات وتقرير الإعلانات، فلا فواتير تجديد مفاجئة.",
        sortOrder: 0,
      },
      {
        question: "هل المتجر ملكي؟",
        answer:
          "الدومين والبيانات والتصميم باسمك. ويمكنك شراء الكود الكامل بسعر ثابت مكتوب في العقد.",
        sortOrder: 1,
      },
      {
        question: "هل متجري آمن؟",
        answer:
          "اتصال مشفّر، وحماية من الهجمات عبر Cloudflare، وتحقق ثنائي إلزامي للإدارة، ونسخة احتياطية يومية نحتفظ بها 30 يومًا.",
        sortOrder: 2,
      },
      {
        question: "كيف يدفع الزبون؟",
        answer:
          "الدفع عند الاستلام، وتُحتسب أجور التوصيل حسب المحافظة، ويصلك كل طلب على واتساب.",
        sortOrder: 3,
      },
      {
        question: "كم يستغرق التنفيذ؟",
        answer:
          "تُحدَّد المدة في العرض المكتوب حسب حجم المتجر، وتبدأ من اكتمال المحتوى لدينا.",
        sortOrder: 4,
      },
    ])
    .onConflictDoUpdate({
      target: faqs.question,
      set: {
        answer: sql`excluded.answer`,
        sortOrder: sql`excluded.sort_order`,
        visible: true,
      },
    });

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

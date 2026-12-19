import "dotenv/config";
import { db, pool } from "@/db/client";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "@/db/schema";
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
import { normalizeLegacySectionCopy } from "@/lib/content/launch-copy";
import type { SectionType } from "@/lib/content/types";
import { legalContent } from "@/lib/legal-content";
import { backfillLegacyLegalContent } from "@/lib/legal-content-seed";

type SeedDatabase = NodePgDatabase<typeof schema>;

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
      circleBadgeText: "CUSTOM DESIGN ✦ NO TEMPLATES ✦ ",
      primaryCta: { text: "اطلب عرض سعر", href: "#cta-band" },
      secondaryCta: { text: "استعرض الباقات", href: "#pricing" },
      highlights: [
        "دفع عند الاستلام",
        "Pixel + Conversions API",
        "الدومين باسمك",
      ],
      image_url: "/brand/3d/hero-phone.webp",
      image_alt: "جوال يعرض متجرًا إلكترونيًا تصله إشعارات الطلبات بدل الرسائل",
      menuLabel: "القائمة",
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
      eyebrow: "لماذا BYTEX",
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
          description: "ست أسئلة، ثم عرض سعر مكتوب بعد مراجعة احتياجك.",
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
      eyebrow: "تقنياتنا",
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
        "HTTPS enabled",
        "Admin access protected",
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
      eyebrow: "الحماية",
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
          response: "حدود للطلبات وحماية للنماذج.",
        },
        {
          risk: "حقن SQL أو XSS؟",
          response: "استعلامات محمية وسياسة CSP صارمة.",
        },
      ],
      commitments: [
        "تحقق ثنائي إلزامي للإدارة",
        "لا تُجمع بيانات البطاقات عبر الموقع",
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
      currencyLabel: "د.ع",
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
      currencyLabel: "د.ع",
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

const englishHomeSections = [
  {
    key: "hero",
    type: "hero" as const,
    sortOrder: 0,
    content: {
      headline: "Your store takes orders — not messages lost in DMs.",
      headlineParts: [
        { text: "Your store" },
        { text: "takes orders", highlight: true },
        { text: "— not messages lost in DMs." },
      ],
      subline:
        "We design your online store from scratch, connect it to your Instagram and Facebook ads so you know which ad brought each order, then run it for you every month.",
      badgeText: "Custom-designed online stores, not templates",
      circleBadgeText: "CUSTOM DESIGN ✦ NO TEMPLATES ✦ ",
      primaryCta: { text: "Get a quote", href: "#cta-band" },
      secondaryCta: { text: "View plans", href: "#pricing" },
      highlights: [
        "Cash on delivery",
        "Pixel + Conversions API",
        "Your domain in your name",
      ],
      image_url: "/brand/3d/hero-phone.webp",
      image_alt: "An online store receiving order notifications",
      menuLabel: "MENU",
      menuOpenLabel: "Open menu",
      menuCloseLabel: "Close menu",
      mobileCtaText: "Request a quote on WhatsApp",
      mobileMenuLinks: [
        { text: "Why BYTEX", href: "#why" },
        { text: "How it works", href: "#how" },
        { text: "Plans", href: "#pricing" },
        { text: "Our work", href: "/en/work" },
      ],
      chatBubbles: [
        "How much is this?",
        "Do you deliver?",
        "I want to order this",
      ],
      skipIntroLabel: "Skip intro",
    },
  },
  {
    key: "benefits_marquee",
    type: "benefits_marquee" as const,
    sortOrder: 1,
    content: {
      items: [
        "Custom store design",
        "Cash on delivery",
        "Pixel + Conversions API",
        "Monthly order reports",
        "Fast on mobile",
        "Your domain and data stay yours",
      ],
    },
  },
  {
    key: "why_bytex",
    type: "why_bytex" as const,
    sortOrder: 2,
    content: {
      title:
        "Not another template. A store designed to sell, with support after launch.",
      navLabel: "Why BYTEX",
      eyebrow: "WHY BYTEX",
      items: [
        {
          variant: "showcase",
          title: "A store designed for your business",
          description:
            "A visual identity that fits your business and audience. The store engine is proven and stable; the storefront is designed for each client.",
          image_url: "/brand/3d/custom-design.webp",
          image_alt: "Three storefronts with distinct visual designs",
        },
        {
          variant: "speed",
          title: "Fast on mobile",
          description: "A Google PageSpeed report comes with every store.",
        },
        {
          variant: "ads",
          title: "Connected to your ads",
          description: "See which ad brought each order.",
          image_url: "/brand/3d/ads-growth.webp",
          image_alt: "An illustration of ad campaign growth",
        },
        {
          variant: "security",
          title: "Protected and secure",
          description:
            "HTTPS, Cloudflare protection, and two-factor authentication for admin access.",
        },
        {
          variant: "report",
          title: "Monthly reporting",
          description: "Orders by ad, site speed, and store operations.",
        },
      ],
    },
  },
  {
    key: "process_steps",
    type: "process_steps" as const,
    sortOrder: 3,
    content: {
      title: "From first conversation to first order, in four steps.",
      navLabel: "How it works",
      steps: [
        {
          title: "Choose a plan",
          description: "Answer six questions and receive a written quote.",
        },
        {
          title: "Share your content",
          description: "Send your logo, photos, products, and delivery rates.",
        },
        {
          title: "Design and review",
          description:
            "Try your store before launch, with two rounds of revisions.",
        },
        {
          title: "Launch and support",
          description:
            "Place a real test order, then get monitoring and monthly reports.",
        },
      ],
    },
  },
  {
    key: "tech_stack",
    type: "tech_stack" as const,
    sortOrder: 4,
    content: {
      title: "Modern technology, not old templates.",
      navLabel: "Technology",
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
        "HTTPS enabled",
        "Admin access protected",
        "Live at https://atoor.com",
      ],
    },
  },
  {
    key: "security",
    type: "security" as const,
    sortOrder: 5,
    content: {
      title: "Layered protection, from the network to the database.",
      navLabel: "Security",
      eyebrow: "SECURITY",
      image_url: "/brand/3d/security-shield.webp",
      image_alt: "A shield and lock representing site security",
      protections: [
        {
          risk: "A stolen password?",
          response:
            "Required two-factor authentication and login attempt limits.",
        },
        {
          risk: "Price tampering?",
          response: "The server recalculates every price and total.",
        },
        {
          risk: "Attacks and bots?",
          response: "Request limits and protected forms.",
        },
        {
          risk: "SQL injection or XSS?",
          response: "Protected queries and a strict Content Security Policy.",
        },
      ],
      commitments: [
        "Required two-factor authentication for admin access",
        "No card details are collected through this site",
        "We do not store card details",
      ],
    },
  },
  {
    key: "pricing",
    type: "pricing" as const,
    sortOrder: 6,
    content: {
      title: 'Clear plans. No "DM for price."',
      navLabel: "Plans",
      setupLabel: "Setup",
      monthlyLabel: "Monthly subscription",
      annualLabel: "Annual subscription",
      currencyLabel: "د.ع",
      featuresLabel: "Includes",
      monthlyToggleLabel: "Monthly",
      annualToggleLabel: "Annual · 2 months free",
      monthlyPeriodLabel: "month",
      annualPeriodLabel: "year",
      planCtaLabel: "Choose this plan",
      foundingNote:
        "Founding prices for the first 10 clients, fixed for 12 months.",
    },
  },
  {
    key: "faq",
    type: "faq" as const,
    sortOrder: 7,
    content: { title: "Frequently asked questions" },
  },
  {
    key: "cta_band",
    type: "cta_band" as const,
    sortOrder: 8,
    content: {
      title: "Ready to turn messages into orders?",
      cta: { text: "Message us on WhatsApp", href: "#top" },
      supportHours: "Support: Saturday–Thursday, 10 AM–9 PM",
    },
  },
  {
    key: "story_scroll",
    type: "story_scroll" as const,
    sortOrder: 90,
    visible: false,
    content: {
      title: "From scattered chats to a clear storefront",
      paragraphs: [
        "BYTEX helps sellers on Instagram and WhatsApp create an online store for their business.",
        "We bring ordering, ad measurement, and store support together in one service.",
      ],
      stages: [
        {
          title: "Scattered messages",
          messages: ["How much is this product?"],
        },
        {
          title: "A clear storefront",
          storefrontLabel: "An online store for your business",
        },
        { title: "Orders in one place", notification: "New order — Basra" },
        {
          title: "Know where each order came from",
          sourceLabel: "Order source: Instagram ad",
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
      title: "When orders are scattered across messages",
      items: [
        "It is hard to track orders across multiple conversations.",
        "You may not know which ad brought an actual order.",
        "Managing products and orders manually takes time.",
      ],
    },
  },
  {
    key: "quote_calculator",
    type: "quote_calculator" as const,
    sortOrder: 92,
    visible: false,
    content: {
      title: "Estimate your add-ons",
      description: "Review available add-on prices with your plan.",
      setupLabel: "Setup fee",
      monthlyLabel: "Monthly subscription",
      addonsLabel: "Add-ons",
      currencyLabel: "د.ع",
    },
  },
  {
    key: "portfolio",
    type: "portfolio" as const,
    sortOrder: 93,
    visible: false,
    content: {
      title: "Store examples",
      description: "Demo examples of storefronts we can build for your brand.",
      demoLabel: "Demo",
    },
  },
  {
    key: "logos_marquee",
    type: "logos_marquee" as const,
    sortOrder: 94,
    visible: false,
    content: {
      title: "Everything your store needs in one place",
      items: [
        "Custom storefront design",
        "A fast mobile experience",
        "Ad tracking",
        "Order management",
        "Your store data stays yours",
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

type PageSeed = {
  slug: string;
  locale?: "ar" | "en";
  title: string;
  seoTitle: string;
  seoDescription: string;
  sortOrder: number;
  sections: SeedSection[];
};

const pageSeeds: PageSeed[] = [
  {
    slug: "profit",
    title: "احسب ربحك",
    seoTitle: "حاسبة أرباح المتاجر الإلكترونية | BYTEX",
    seoDescription:
      "احسب ربحك الصافي بعد التوصيل والراجع والإعلانات بأرقامك الشهرية.",
    sortOrder: 50,
    sections: [
      {
        key: "calculator",
        type: "rich_text",
        sortOrder: 0,
        content: {
          title: "تبيع هواية… بس تعرف شكد تربح فعلاً؟",
          body: "احسب ربحك الصافي بعد التوصيل والراجع والإعلانات — بدقيقة وببلاش.",
          profitCalculator: {
            eyebrow: "BYTEX · حاسبة الربح",
            maintenanceTitle: "قريبًا",
            maintenanceDescription:
              "نعمل على تحديث الموقع. يرجى العودة قريبًا.",
            sampleHint: "الأرقام المعروضة مثال؛ بدّلها بأرقامك الشهرية.",
            calculator: "أرقامك بالشهر",
            orders: "الطلبات المرسلة بالشهر",
            price: "معدل سعر البيع",
            priceHint: "للطلب الواحد، بدون أجرة التوصيل.",
            cost: "معدل كلفة المنتج",
            costHint: "تشمل الشحن لحدّك.",
            deliveryPayer: "منو يدفع التوصيل؟",
            customer: "الزبون",
            seller: "أنت",
            deliveryFee: "أجرة التوصيل",
            returnRate: "نسبة الراجع",
            returnFee: "أجرة توصيل الراجع",
            returnHint: "تتبع أجرة التوصيل إلا إذا غيّرتها.",
            adSpend: "صرف الإعلانات بالشهر",
            usdRate: "سعر صرف الدولار (د.ع)",
            otherCosts: "مصاريف شهرية ثانية",
            results: "نتيجتك التقريبية",
            netProfit: "ربحك الصافي هالشهر",
            margin: "هامش الربح الصافي",
            perOrder: "ربحك لكل طلب واصل",
            returnedOrders: "الطلبات الراجعة المتوقعة",
            adPerOrder: "كلفة الإعلان لكل طلب واصل",
            returnsLoss: "خسارتك من الراجع هالشهر",
            breakdown: "وين تروح الفلوس",
            revenue: "الإيراد",
            goods: "كلفة المنتجات",
            delivery: "التوصيل على البائع",
            ads: "الإعلانات",
            other: "مصاريف ثانية",
            profit: "الربح الصافي",
            loss: "صافي الخسارة",
            leadTitle: "تريد تعرف هالأرقام كل يوم تلقائياً؟",
            leadIntro: "سجّل بأول 10 بائعين مؤسسين واحصل على خصم الإطلاق.",
            name: "اسمك",
            phone: "رقم واتساب",
            page: "اسم الصفحة أو رابطها",
            orderRange: "طلباتك بالشهر",
            pain: "شنو أكثر شي متعبك؟",
            consent: "نتواصل وياك على واتساب بخصوص النظام فقط.",
            submit: "اطلب تواصل سريع",
            sending: "دا نرسل طلبك…",
            success:
              "وصلنا طلبك. راح نتواصل وياك خلال ساعتين بأوقات الدوام.",
            followUp: "تابعنا على واتساب",
            whatsappMessage: "قدمت طلب تواصل من حاسبة BYTEX.",
            formError:
              "ما قدرنا نرسل طلبك. تأكد من الاتصال وحاول مرة ثانية.",
            formErrorAction:
              "معلوماتك بعدها موجودة. حاول مرة ثانية أو راسلنا على واتساب.",
            sentOrdersHint: "عدد الطلبات",
            currency: "العملة",
            currencySuffix: "د.ع",
            iqd: "د.ع",
            usd: "دولار",
            select: "اختار",
            deliveredOrdersLabel: "طلب متوقع يوصل",
            disclaimer:
              "النتيجة تقديرية حسب الأرقام اللي دخلتها، والنتيجة الفعلية ممكن تختلف.",
            defaults: {
              ordersSent: 200,
              averagePriceIqd: 35000,
              averageCostIqd: 18000,
              deliveryPayer: "customer",
              deliveryFeeIqd: 5000,
              returnRatePercent: 15,
              returnFeeIqd: 5000,
              adSpend: 300,
              adCurrency: "USD",
              usdRate: 1450,
              otherCostsIqd: 200000,
            },
            ordersRangeOptions: [
              { value: "under_100", label: "أقل من 100" },
              { value: "100_300", label: "100–300" },
              { value: "300_1000", label: "300–1,000" },
              { value: "over_1000", label: "أكثر من 1,000" },
            ],
            painOptions: [
              { value: "order_tracking", label: "تسجيل الطلبات" },
              { value: "returns", label: "الراجع" },
              {
                value: "delivery_reconciliation",
                label: "مطابقة فلوس التوصيل",
              },
              { value: "inventory", label: "المخزون" },
              { value: "profit_visibility", label: "ما أعرف ربحي" },
            ],
          },
        },
      },
    ],
  },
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
          currencyLabel: "د.ع",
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
          currencyLabel: "د.ع",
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
          body: "BYTEX تساعد البائعين عبر إنستغرام وواتساب على الانتقال من المحادثات المتفرقة إلى تجربة متجر إلكتروني واضحة. نجمع التصميم، وإعداد المتجر، وربط الإعلانات، والمتابعة ضمن نطاق يُحدَّد معك قبل بدء العمل. نستخدم هندسة رقمية مدعومة بالذكاء الاصطناعي، ونراجع ونختبر كل إصدار.",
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
          currencyLabel: "د.ع",
          form: {
            title: "طلب عرض سعر",
            nameLabel: "الاسم",
            businessTypeLabel: "نوع النشاط",
            businessTypeOptions: ["أزياء", "عطور", "مستحضرات تجميل", "أخرى"],
            phoneLabel: "رقم الهاتف أو واتساب",
            phoneHelp: "استخدم رقم هاتف عراقيًا بصيغة محلية أو دولية.",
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
            whatsappSummaryTitle: "طلب عرض سعر",
            whatsappNameLabel: "الاسم",
            whatsappBusinessLabel: "النشاط",
            whatsappPhoneLabel: "الهاتف",
            whatsappProductsLabel: "عدد المنتجات",
            whatsappChannelLabel: "قناة البيع الحالية",
            whatsappPlanLabel: "الباقة",
            whatsappAddonsLabel: "الإضافات",
            whatsappDateLabel: "موعد التواصل المناسب",
            whatsappOpenLabel: "المتابعة عبر واتساب",
          },
        },
      },
    ],
  },
  {
    slug: "privacy",
    title: "سياسة الخصوصية",
    seoTitle: "سياسة الخصوصية | بايتكس",
    seoDescription: legalContent.ar.privacy.seoDescription,
    sortOrder: 5,
    sections: [
      {
        key: "privacy_draft",
        type: "rich_text",
        sortOrder: 0,
        content: {
          title: legalContent.ar.privacy.title,
          body: legalContent.ar.privacy.body,
        },
      },
    ],
  },
  {
    slug: "terms",
    title: "الشروط والأحكام",
    seoTitle: "الشروط والأحكام | بايتكس",
    seoDescription: legalContent.ar.terms.seoDescription,
    sortOrder: 6,
    sections: [
      {
        key: "terms_draft",
        type: "rich_text",
        sortOrder: 0,
        content: {
          title: legalContent.ar.terms.title,
          body: legalContent.ar.terms.body,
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

const englishPageSeeds: PageSeed[] = [
  {
    locale: "en",
    slug: "profit",
    title: "Calculate your profit",
    seoTitle: "Online Store Profit Calculator | BYTEX",
    seoDescription:
      "Estimate your net profit after delivery, returns, and advertising.",
    sortOrder: 50,
    sections: [
      {
        key: "calculator",
        type: "rich_text",
        sortOrder: 0,
        content: {
          title: "You sell a lot… but do you know what you really earn?",
          body: "Calculate your net profit after delivery, returns, and ads — in a minute, for free.",
          profitCalculator: {
            eyebrow: "BYTEX · PROFIT CHECK",
            maintenanceTitle: "Coming soon",
            maintenanceDescription:
              "We are updating the site. Please check back shortly.",
            sampleHint:
              "Example figures are prefilled. Replace them with your monthly numbers.",
            calculator: "Your monthly numbers",
            orders: "Orders sent per month",
            price: "Average selling price",
            priceHint: "Per order, excluding delivery.",
            cost: "Average product cost",
            costHint: "Include shipping to your location.",
            deliveryPayer: "Who pays delivery?",
            customer: "Customer",
            seller: "Seller",
            deliveryFee: "Delivery fee",
            returnRate: "Return rate",
            returnFee: "Return delivery fee",
            returnHint:
              "Follows the delivery fee unless you change it.",
            adSpend: "Monthly ad spend",
            usdRate: "USD exchange rate (IQD)",
            otherCosts: "Other monthly costs",
            results: "Your estimated result",
            netProfit: "Net profit this month",
            margin: "Net margin",
            perOrder: "Profit per delivered order",
            returnedOrders: "Estimated returned orders",
            adPerOrder: "Ad cost per delivered order",
            returnsLoss: "Your return loss this month",
            breakdown: "Where the money goes",
            revenue: "Revenue",
            goods: "Product cost",
            delivery: "Delivery paid by seller",
            ads: "Ads",
            other: "Other costs",
            profit: "Net profit",
            loss: "Net loss",
            leadTitle: "Want these numbers automatically every day?",
            leadIntro:
              "Join the first 10 founding sellers and get the launch discount.",
            name: "Your name",
            phone: "WhatsApp number",
            page: "Page name or link",
            orderRange: "Orders per month",
            pain: "What takes the most effort?",
            consent: "Contact me on WhatsApp about the system only.",
            submit: "Request a quick follow-up",
            sending: "Sending…",
            success:
              "We got your request. We’ll contact you within two hours during business hours.",
            followUp: "Continue on WhatsApp",
            whatsappMessage: "I sent a BYTEX calculator request.",
            formError:
              "We couldn’t send your request. Check your connection and try again.",
            formErrorAction:
              "Your details are still here. Try again, or contact us on WhatsApp.",
            sentOrdersHint: "Whole orders",
            currency: "Currency",
            currencySuffix: "د.ع",
            iqd: "IQD",
            usd: "USD",
            select: "Choose one",
            deliveredOrdersLabel: "estimated delivered orders",
            disclaimer:
              "An estimate based on the numbers you entered. Actual results may vary.",
            defaults: {
              ordersSent: 200,
              averagePriceIqd: 35000,
              averageCostIqd: 18000,
              deliveryPayer: "customer",
              deliveryFeeIqd: 5000,
              returnRatePercent: 15,
              returnFeeIqd: 5000,
              adSpend: 300,
              adCurrency: "USD",
              usdRate: 1450,
              otherCostsIqd: 200000,
            },
            ordersRangeOptions: [
              { value: "under_100", label: "<100" },
              { value: "100_300", label: "100–300" },
              { value: "300_1000", label: "300–1,000" },
              { value: "over_1000", label: ">1,000" },
            ],
            painOptions: [
              { value: "order_tracking", label: "Recording orders" },
              { value: "returns", label: "Returns" },
              {
                value: "delivery_reconciliation",
                label: "Matching delivery payments",
              },
              { value: "inventory", label: "Inventory" },
              {
                value: "profit_visibility",
                label: "I don’t know my profit",
              },
            ],
          },
        },
      },
    ],
  },
  {
    locale: "en",
    slug: "pricing",
    title: "Plans",
    seoTitle: "Online Store Plans | BYTEX",
    seoDescription: "Compare BYTEX online store plans and available add-ons.",
    sortOrder: 1,
    sections: [
      {
        key: "pricing",
        type: "pricing",
        sortOrder: 0,
        content: {
          title: "Online store plans",
          description:
            "Choose a plan, then discuss the details in a written quote.",
          setupLabel: "Setup fee",
          monthlyLabel: "Monthly subscription",
          annualLabel: "Annual subscription",
          currencyLabel: "د.ع",
          featuresLabel: "Includes",
          monthlyPeriodLabel: "month",
          annualPeriodLabel: "year",
        },
      },
      {
        key: "quote_calculator",
        type: "quote_calculator",
        sortOrder: 1,
        content: {
          title: "Estimate your add-ons",
          description:
            "Select add-ons to review an initial estimate before requesting a quote.",
          setupLabel: "Setup fee",
          monthlyLabel: "Monthly subscription",
          addonsLabel: "Add-ons",
          currencyLabel: "د.ع",
        },
      },
      {
        key: "faq",
        type: "faq",
        sortOrder: 2,
        content: { title: "Frequently asked questions" },
      },
    ],
  },
  {
    locale: "en",
    slug: "work",
    title: "Our work",
    seoTitle: "Online Store Examples | BYTEX",
    seoDescription: "Explore demo storefronts built for different businesses.",
    sortOrder: 2,
    sections: [
      {
        key: "portfolio",
        type: "portfolio",
        sortOrder: 0,
        content: {
          title: "Store examples",
          description:
            "Demo examples that show the kinds of storefronts we can build.",
          demoLabel: "Demo",
        },
      },
    ],
  },
  {
    locale: "en",
    slug: "about",
    title: "About BYTEX",
    seoTitle: "About BYTEX",
    seoDescription:
      "Learn how BYTEX helps sellers on Instagram and WhatsApp build and operate online stores.",
    sortOrder: 3,
    sections: [
      {
        key: "about_intro",
        type: "rich_text",
        sortOrder: 0,
        content: {
          title: "A store built around the way you work",
          body: "BYTEX helps sellers on Instagram and WhatsApp move from scattered conversations to a clear online shopping experience. We bring design, store setup, ad tracking, and ongoing support together within a scope agreed with you before work begins. Our engineering is AI-accelerated, and every release is reviewed and tested.",
        },
      },
      {
        key: "why_bytex",
        type: "why_bytex",
        sortOrder: 1,
        content: {
          title: "How we can help",
          items: [
            {
              title: "A custom design for your store",
              description:
                "A storefront designed to fit your business and the way you present your products.",
            },
            {
              title: "Fast on mobile",
              description:
                "We measure store performance with Google PageSpeed.",
            },
            {
              title: "Protected and secure",
              description: "HTTPS and Cloudflare protection.",
            },
            {
              title: "Connected to your ads",
              description: "Pixel + Conversions API.",
            },
            {
              title: "Monthly order reports",
              description: "See the orders brought in by each ad.",
            },
            {
              title: "Your store stays yours",
              description: "The domain and store data are in your name.",
            },
          ],
        },
      },
      {
        key: "process_steps",
        type: "process_steps",
        sortOrder: 2,
        content: {
          title: "How we work",
          steps: [
            { title: "We learn what your business needs" },
            { title: "We agree on the scope and written quote" },
            { title: "We design the store and review it with you" },
            { title: "We launch it and provide the agreed support" },
          ],
        },
      },
    ],
  },
  {
    locale: "en",
    slug: "contact",
    title: "Contact",
    seoTitle: "Request a Store Quote | BYTEX",
    seoDescription:
      "Share a few details about your business to request a quote.",
    sortOrder: 4,
    sections: [
      {
        key: "quote_form",
        type: "quote_calculator",
        sortOrder: 0,
        content: {
          title: "Tell us about your business",
          description:
            "Share the basics and we will contact you to discuss the scope.",
          setupLabel: "Setup fee",
          monthlyLabel: "Monthly subscription",
          addonsLabel: "Add-ons",
          currencyLabel: "د.ع",
          form: {
            title: "Request a quote",
            nameLabel: "Your name",
            businessTypeLabel: "Business type",
            businessTypeOptions: [
              "Apparel",
              "Fragrance",
              "Beauty products",
              "Other",
            ],
            phoneLabel: "Iraqi phone or WhatsApp number",
            phoneHelp: "Use an Iraqi mobile number, such as 07xx or +964 7xx.",
            productsCountLabel: "Approximate number of products",
            channelLabel: "Current sales channel",
            channelOptions: [
              "Instagram",
              "WhatsApp",
              "Instagram and WhatsApp",
              "Other",
            ],
            desiredDateLabel: "A convenient time to contact you",
            planLabel: "Plan you are interested in",
            addonsLabel: "Add-ons",
            estimateLabel: "Initial setup fee estimate",
            consentLabel:
              "I agree that my information may be used to respond to this request.",
            privacyLinkText: "Privacy policy",
            submitLabel: "Send quote request",
            submittingLabel: "Sending your request…",
            successTitle: "Request received",
            successMessage:
              "We will review the details and contact you about the next step.",
            errorMessage:
              "We could not send your request right now. Please try again later.",
            invalidMessage:
              "Check the required fields and enter a valid Iraqi phone number.",
            whatsappSummaryTitle: "Quote request",
            whatsappNameLabel: "Name",
            whatsappBusinessLabel: "Business",
            whatsappPhoneLabel: "Phone",
            whatsappProductsLabel: "Products",
            whatsappChannelLabel: "Current channel",
            whatsappPlanLabel: "Plan",
            whatsappAddonsLabel: "Add-ons",
            whatsappDateLabel: "Preferred contact time",
            whatsappOpenLabel: "Continue on WhatsApp",
          },
        },
      },
    ],
  },
  {
    locale: "en",
    slug: "privacy",
    title: "Privacy policy",
    seoTitle: "Privacy Policy | BYTEX",
    seoDescription: legalContent.en.privacy.seoDescription,
    sortOrder: 5,
    sections: [
      {
        key: "privacy_draft",
        type: "rich_text",
        sortOrder: 0,
        content: {
          title: legalContent.en.privacy.title,
          body: legalContent.en.privacy.body,
        },
      },
    ],
  },
  {
    locale: "en",
    slug: "terms",
    title: "Terms and conditions",
    seoTitle: "Terms and Conditions | BYTEX",
    seoDescription: legalContent.en.terms.seoDescription,
    sortOrder: 6,
    sections: [
      {
        key: "terms_draft",
        type: "rich_text",
        sortOrder: 0,
        content: {
          title: legalContent.en.terms.title,
          body: legalContent.en.terms.body,
        },
      },
    ],
  },
  {
    locale: "en",
    slug: "not-found",
    title: "Page not found",
    seoTitle: "Page Not Found | BYTEX",
    seoDescription: "The requested page could not be found.",
    sortOrder: 7,
    sections: [
      {
        key: "lost_page",
        type: "rich_text",
        sortOrder: 0,
        content: {
          title: "This page is unavailable",
          body: "The page you are looking for could not be found. You can return to the home page and continue exploring.",
        },
      },
      {
        key: "home_link",
        type: "cta_band",
        sortOrder: 1,
        content: {
          title: "Start again",
          description: "Go back to the home page.",
          cta: { text: "Back to home", href: "/en" },
        },
      },
    ],
  },
];

async function ensurePage(database: SeedDatabase, values: PageSeed) {
  const locale = values.locale ?? "ar";
  const [inserted] = await database
    .insert(pages)
    .values({
      slug: values.slug,
      locale,
      title: values.title,
      seoTitle: values.seoTitle,
      seoDescription: values.seoDescription,
      published: true,
      sortOrder: values.sortOrder,
    })
    .onConflictDoNothing({ target: [pages.slug, pages.locale] })
    .returning();

  if (inserted) return inserted;
  const [existing] = await database
    .select()
    .from(pages)
    .where(and(eq(pages.slug, values.slug), eq(pages.locale, locale)))
    .limit(1);
  if (!existing)
    throw new Error(`Could not create or load page: ${locale}/${values.slug}`);
  return existing;
}

async function ensureSection(
  database: SeedDatabase,
  pageId: number,
  section: SeedSection,
  seedPrefix: string,
  replaceExisting = false,
  locale: "ar" | "en" = "ar",
) {
  const seedKey =
    locale === "ar"
      ? `${seedPrefix}:${section.key}`
      : `en:${seedPrefix}:${section.key}`;
  const [inserted] = await database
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
  const [existing] = await database
    .select()
    .from(sections)
    .where(eq(sections.seedKey, seedKey))
    .limit(1);
  if (!existing)
    throw new Error(`Could not create or load section: ${seedKey}`);

  const normalizedLaunchCopy = normalizeLegacySectionCopy(
    locale,
    seedPrefix,
    seedKey,
    existing.content,
  );
  if (
    JSON.stringify(normalizedLaunchCopy) !== JSON.stringify(existing.content)
  ) {
    await database
      .update(sections)
      .set({
        content: normalizedLaunchCopy,
        updatedAt: new Date(),
      })
      .where(eq(sections.id, existing.id));
    return;
  }

  if (replaceExisting) {
    await database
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
    await database
      .update(sections)
      .set({ content: parsedContent })
      .where(eq(sections.id, existing.id));
  }
}

export async function seedContent(database: SeedDatabase = db) {
  await database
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
      defaultSeoTitleEn: "BYTEX | Online stores in Iraq",
      defaultSeoDescriptionEn:
        "Custom online stores for sellers on Instagram and WhatsApp, with ad tracking and ongoing store support.",
      ogImageUrl: "",
      metaPixelId: null,
      primaryCtaText: "اطلب عرض سعر",
      primaryCtaTextEn: "Get a quote",
      maintenanceMode: false,
    })
    .onConflictDoNothing();

  await database
    .update(siteSettings)
    .set({ siteName: "BYTEX | بايتكس" })
    .where(and(eq(siteSettings.id, 1), eq(siteSettings.siteName, "بايتكس")));
  await database
    .update(siteSettings)
    .set({ instagramUrl: "https://www.instagram.com/bytex.iq/" })
    .where(and(eq(siteSettings.id, 1), eq(siteSettings.instagramUrl, "")));
  await database
    .update(siteSettings)
    .set({
      defaultSeoTitleEn: "BYTEX | Online stores in Iraq",
      defaultSeoDescriptionEn:
        "Custom online stores for sellers on Instagram and WhatsApp, with ad tracking and ongoing store support.",
      primaryCtaTextEn: "Get a quote",
    })
    .where(
      and(
        eq(siteSettings.id, 1),
        eq(siteSettings.defaultSeoTitleEn, ""),
        eq(siteSettings.defaultSeoDescriptionEn, ""),
        eq(siteSettings.primaryCtaTextEn, ""),
      ),
    );

  const existingHome = await ensurePage(database, {
    slug: "home",
    title: "بايتكس",
    seoTitle: "بايتكس | متجرك الإلكتروني في العراق",
    seoDescription:
      "متاجر إلكترونية مخصصة للبائعين عبر إنستغرام وواتساب، مع ربط الإعلانات ومتابعة المتجر.",
    sortOrder: 0,
    sections: [],
  });

  for (const section of homeSections) {
    await ensureSection(database, existingHome.id, section, "home", true);
  }
  const existingEnglishHome = await ensurePage(database, {
    locale: "en",
    slug: "home",
    title: "BYTEX",
    seoTitle: "BYTEX | Online stores in Iraq",
    seoDescription:
      "Custom online stores for sellers on Instagram and WhatsApp, with ad tracking and ongoing store support.",
    sortOrder: 0,
    sections: [],
  });
  for (const section of englishHomeSections) {
    await ensureSection(
      database,
      existingEnglishHome.id,
      section,
      "home",
      false,
      "en",
    );
  }

  for (const pageSeed of pageSeeds) {
    const page = await ensurePage(database, pageSeed);
    for (const section of pageSeed.sections) {
      await ensureSection(database, page.id, section, pageSeed.slug);
    }
  }
  for (const pageSeed of englishPageSeeds) {
    const page = await ensurePage(database, pageSeed);
    for (const section of pageSeed.sections) {
      await ensureSection(
        database,
        page.id,
        section,
        pageSeed.slug,
        false,
        "en",
      );
    }
  }

  await database
    .insert(plans)
    .values([
      {
        name: "متجر",
        nameEn: "Store",
        slug: "store",
        setupPriceIqd: 99000,
        monthlyPriceIqd: 29000,
        annualPriceIqd: 290000,
        badge: null,
        badgeEn: null,
        features: [
          "تصميم خاص وسلة ودفع عند الاستلام",
          "أجور توصيل حسب المحافظة",
          "تعديلان شهريًا وفق نطاق عرض السعر المكتوب",
        ],
        featuresEn: [
          "Custom design, shopping cart, and cash on delivery",
          "Delivery rates by governorate",
          "Two monthly revisions as listed in the written quote",
        ],
        highlighted: false,
        visible: true,
        sortOrder: 0,
      },
      {
        name: "متجر + نمو",
        nameEn: "Store + Growth",
        slug: "store-growth",
        setupPriceIqd: 199000,
        monthlyPriceIqd: 59000,
        annualPriceIqd: 590000,
        badge: "الأكثر طلبًا",
        badgeEn: "Most popular",
        features: [
          "كل مزايا المتجر",
          "كتالوج منتجاتك في إعلانات Meta",
          "تقرير شهري بالمبيعات من كل إعلان",
          "4 تعديلات شهريًا وأولوية في الدعم",
        ],
        featuresEn: [
          "Everything in Store",
          "Your product catalog in Meta ads",
          "Monthly sales report by ad",
          "Four monthly revisions and priority support",
        ],
        highlighted: true,
        visible: true,
        sortOrder: 1,
      },
    ])
    .onConflictDoUpdate({
      target: plans.slug,
      set: {
        features: sql`excluded.features`,
        nameEn: sql`case when ${plans.nameEn} = '' then excluded.name_en else ${plans.nameEn} end`,
        badgeEn: sql`case when ${plans.badgeEn} is null or ${plans.badgeEn} = '' then excluded.badge_en else ${plans.badgeEn} end`,
        featuresEn: sql`case when cardinality(${plans.featuresEn}) = 0 then excluded.features_en else ${plans.featuresEn} end`,
      },
    });

  await database
    .insert(addons)
    .values([
      {
        name: "رفع منتج إضافي",
        nameEn: "Additional product upload",
        priceIqd: 1500,
        unit: "للمنتج",
        unitEn: "per product",
        sortOrder: 0,
      },
      {
        name: "صفحة إضافية",
        nameEn: "Additional page",
        priceIqd: 25000,
        unit: "للصفحة",
        unitEn: "per page",
        sortOrder: 1,
      },
      {
        name: "نسخة إنجليزية",
        nameEn: "English-language version",
        priceIqd: 100000,
        unit: "للمتجر",
        unitEn: "per store",
        sortOrder: 2,
      },
    ])
    .onConflictDoUpdate({
      target: addons.name,
      set: {
        nameEn: sql`case when ${addons.nameEn} = '' then excluded.name_en else ${addons.nameEn} end`,
        unitEn: sql`case when ${addons.unitEn} = '' then excluded.unit_en else ${addons.unitEn} end`,
      },
    });

  await database
    .update(faqs)
    .set({ visible: false })
    .where(
      and(
        eq(faqs.locale, "ar"),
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
      ),
    );

  await database
    .insert(faqs)
    .values([
      {
        question: "لماذا يوجد اشتراك شهري؟",
        answer:
          "يغطي الاشتراك الخدمات المتكررة المحددة في عرض السعر. وتُوضح دورة التجديد والاستضافة والدومين والدعم والإضافات قبل الموافقة.",
        sortOrder: 0,
      },
      {
        question: "هل المتجر ملكي؟",
        answer:
          "تبقى حسابات الدومين وMeta وأصول الإعلانات التي تُنشئها باسمك تحت سيطرتك. ويحدد الاتفاق المكتوب حقوق التصميم والكود وخيار شراء الكود.",
        sortOrder: 1,
      },
      {
        question: "هل متجري آمن؟",
        answer:
          "نستخدم HTTPS، ونحد صلاحيات الإدارة مع تحقق ثنائي إلزامي، ونطبق حدودًا على الطلبات والنماذج. لا توجد خدمة عبر الإنترنت تضمن حماية مطلقة.",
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
      target: [faqs.question, faqs.locale],
      set: {
        answer: sql`excluded.answer`,
        sortOrder: sql`excluded.sort_order`,
        visible: true,
      },
    });
  await database
    .insert(faqs)
    .values([
      {
        locale: "en",
        question: "Why is there a monthly subscription?",
        answer:
          "It covers recurring services listed in the written quote. Renewal, hosting, domain, support, and add-ons are explained before you approve it.",
        sortOrder: 0,
      },
      {
        locale: "en",
        question: "Do I own the store?",
        answer:
          "Domain and Meta accounts and ad assets created in your name remain under your control. The written agreement defines design and code rights and any code buyout.",
        sortOrder: 1,
      },
      {
        locale: "en",
        question: "Is my store secure?",
        answer:
          "The site uses HTTPS, restricted admin access with required two-factor authentication, and request limits. No online service can guarantee complete protection.",
        sortOrder: 2,
      },
      {
        locale: "en",
        question: "How do customers pay?",
        answer:
          "Customers pay on delivery. Delivery rates depend on the governorate, and each order is sent to you on WhatsApp.",
        sortOrder: 3,
      },
      {
        locale: "en",
        question: "How long does setup take?",
        answer:
          "The written quote sets the timeline based on store size. Work starts after we receive the required content.",
        sortOrder: 4,
      },
    ])
    .onConflictDoUpdate({
      target: [faqs.question, faqs.locale],
      set: {
        answer: sql`excluded.answer`,
        sortOrder: sql`excluded.sort_order`,
        visible: true,
      },
    });

  await database
    .insert(portfolioItems)
    .values([
      {
        seedKey: "demo:perfume",
        locale: "ar",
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
        locale: "ar",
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
    .onConflictDoNothing({
      target: [portfolioItems.seedKey, portfolioItems.locale],
    });

  await database
    .insert(portfolioItems)
    .values([
      {
        seedKey: "demo:perfume",
        locale: "en",
        title: "Demo fragrance store",
        category: "Fragrance",
        coverImageUrl: "/demo-perfume.svg",
        gallery: ["/demo-perfume.svg"],
        url: null,
        isDemo: true,
        visible: true,
        sortOrder: 0,
      },
      {
        seedKey: "demo:clothing",
        locale: "en",
        title: "Demo apparel store",
        category: "Apparel",
        coverImageUrl: "/demo-clothing.svg",
        gallery: ["/demo-clothing.svg"],
        url: null,
        isDemo: true,
        visible: true,
        sortOrder: 1,
      },
    ])
    .onConflictDoNothing({
      target: [portfolioItems.seedKey, portfolioItems.locale],
    });
}

export async function seedProfitPages(database: SeedDatabase = db) {
  const calculatorPages = [
    ...pageSeeds.filter((page) => page.slug === "profit"),
    ...englishPageSeeds.filter((page) => page.slug === "profit"),
  ];

  await database.transaction(async (transaction) => {
    for (const pageSeed of calculatorPages) {
      const locale = pageSeed.locale ?? "ar";
      const page = await ensurePage(transaction, pageSeed);
      if (page.deletedAt) continue;

      for (const section of pageSeed.sections) {
        await ensureSection(
          transaction,
          page.id,
          section,
          pageSeed.slug,
          false,
          locale,
        );
      }
    }
  });
}

async function runSeedCommand() {
  try {
    await seedContent();
    await backfillLegacyLegalContent();
    console.info("Seed data inserted where records were missing.");
  } catch (error) {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  void runSeedCommand();
}

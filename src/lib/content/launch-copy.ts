type LaunchLocale = "ar" | "en";
type CopyRecord = Record<string, unknown>;

const legacyAboutBody = {
  ar: "بايتكس شركة عراقية تساعد البائعين عبر إنستغرام وواتساب على الانتقال من المحادثات المتفرقة إلى تجربة متجر إلكتروني واضحة. نجمع التصميم، وإعداد المتجر، وربط الإعلانات، والمتابعة ضمن نطاق يُحدَّد معك قبل بدء العمل.",
  en: "BYTEX helps sellers on Instagram and WhatsApp move from scattered conversations to a clear online shopping experience. We bring design, store setup, ad tracking, and ongoing support together within a scope agreed with you before work begins.",
} as const;

const sectionReplacements: Record<LaunchLocale, Record<string, string>> = {
  ar: {
    "Firewall + SSL active": "HTTPS enabled",
    "Daily backup scheduled": "Admin access protected",
    "فحص التشغيل كل 5 دقائق": "تحقق ثنائي إلزامي للإدارة",
    "نسخة احتياطية يومية · 30 يومًا":
      "لا تُجمع بيانات البطاقات عبر الموقع",
    "Cloudflare وحدود طلبات وحماية النماذج.":
      "حدود للطلبات وحماية للنماذج.",
  },
  en: {
    "Firewall + SSL active": "HTTPS enabled",
    "Daily backup scheduled": "Admin access protected",
    "Service checks every 5 minutes":
      "Required two-factor authentication for admin access",
    "Daily backups · 30-day retention":
      "No card details are collected through this site",
    "Cloudflare, request limits, and form protection.":
      "Request limits and protected forms.",
  },
};

export function normalizeLegacySectionCopy(
  locale: LaunchLocale,
  pageSlug: string,
  seedKey: string | null | undefined,
  content: CopyRecord,
) {
  let normalized = content;
  if (
    pageSlug === "about" &&
    seedKey?.endsWith("about_intro") &&
    content.body === legacyAboutBody[locale]
  ) {
    normalized = {
      ...normalized,
      body:
        locale === "ar"
          ? "BYTEX تساعد البائعين عبر إنستغرام وواتساب على الانتقال من المحادثات المتفرقة إلى تجربة متجر إلكتروني واضحة. نجمع التصميم، وإعداد المتجر، وربط الإعلانات، والمتابعة ضمن نطاق يُحدَّد معك قبل بدء العمل. نستخدم هندسة رقمية مدعومة بالذكاء الاصطناعي، ونراجع ونختبر كل إصدار."
          : "BYTEX helps sellers on Instagram and WhatsApp move from scattered conversations to a clear online shopping experience. We bring design, store setup, ad tracking, and ongoing support together within a scope agreed with you before work begins. Our engineering is AI-accelerated, and every release is reviewed and tested.",
    };
  }

  const replacements = sectionReplacements[locale];
  if (seedKey?.endsWith("tech_stack")) {
    const terminalLines = normalized.terminalLines;
    if (Array.isArray(terminalLines)) {
      const nextLines = terminalLines.map((line) =>
        typeof line === "string" ? (replacements[line] ?? line) : line,
      );
      if (JSON.stringify(nextLines) !== JSON.stringify(terminalLines)) {
        normalized = { ...normalized, terminalLines: nextLines };
      }
    }
  }

  if (seedKey?.endsWith("security")) {
    const commitments = normalized.commitments;
    if (Array.isArray(commitments)) {
      const nextCommitments = commitments.map((item) =>
        typeof item === "string" ? (replacements[item] ?? item) : item,
      );
      if (JSON.stringify(nextCommitments) !== JSON.stringify(commitments)) {
        normalized = { ...normalized, commitments: nextCommitments };
      }
    }
    const protections = normalized.protections;
    if (Array.isArray(protections)) {
      const nextProtections = protections.map((item) => {
        if (typeof item !== "object" || item === null) return item;
        const response = (item as CopyRecord).response;
        return typeof response === "string" && replacements[response]
          ? { ...item, response: replacements[response] }
          : item;
      });
      if (JSON.stringify(nextProtections) !== JSON.stringify(protections)) {
        normalized = { ...normalized, protections: nextProtections };
      }
    }
  }

  return normalized;
}

export function normalizeLegacyPlanFeatures(
  locale: LaunchLocale,
  features: string[],
) {
  const replacements =
    locale === "ar"
      ? {
          "تعديلان شهريًا ومراقبة ونسخ احتياطي":
            "تعديلان شهريًا وفق نطاق عرض السعر المكتوب",
        }
      : {
          "Two monthly revisions, monitoring, and backups":
            "Two monthly revisions as listed in the written quote",
        };
  return features.map((feature) => replacements[feature] ?? feature);
}

const legacyFaqAnswers: Record<LaunchLocale, Record<string, string>> = {
  ar: {
    "يغطي الاستضافة والدومين والمراقبة والنسخ الاحتياطي والتعديلات وتقرير الإعلانات، فلا فواتير تجديد مفاجئة.":
      "يغطي الاشتراك الخدمات المتكررة المحددة في عرض السعر. وتُوضح دورة التجديد والاستضافة والدومين والدعم والإضافات قبل الموافقة.",
    "الدومين والبيانات والتصميم باسمك. ويمكنك شراء الكود الكامل بسعر ثابت مكتوب في العقد.":
      "تبقى حسابات الدومين وMeta وأصول الإعلانات التي تُنشئها باسمك تحت سيطرتك. ويحدد الاتفاق المكتوب حقوق التصميم والكود وخيار شراء الكود.",
    "اتصال مشفّر، وحماية من الهجمات عبر Cloudflare، وتحقق ثنائي إلزامي للإدارة، ونسخة احتياطية يومية نحتفظ بها 30 يومًا.":
      "نستخدم HTTPS، ونحد صلاحيات الإدارة مع تحقق ثنائي إلزامي، ونطبق حدودًا على الطلبات والنماذج. لا توجد خدمة عبر الإنترنت تضمن حماية مطلقة.",
  },
  en: {
    "It covers hosting, the domain, monitoring, backups, revisions, and ad reports, so there are no surprise renewal invoices.":
      "It covers recurring services listed in the written quote. Renewal, hosting, domain, support, and add-ons are explained before you approve it.",
    "The domain, data, and design are in your name. The written agreement explains the option to purchase the complete code.":
      "Domain and Meta accounts and ad assets created in your name remain under your control. The written agreement defines design and code rights and any code buyout.",
    "The store uses an encrypted connection, Cloudflare protection, required two-factor authentication for admin access, and daily backups retained for 30 days.":
      "The site uses HTTPS, restricted admin access with required two-factor authentication, and request limits. No online service can guarantee complete protection.",
  },
};

export function normalizeLegacyFaqAnswer(
  locale: LaunchLocale,
  answer: string,
) {
  return legacyFaqAnswers[locale][answer] ?? answer;
}

// Seed/backfill source only. Public pages render the content stored in PostgreSQL.
export const privacyTrackingCopy = {
  ar: {
    previous:
      "لا يُحمّل Meta Pixel ولا نرسل أحداثًا إلى Meta قبل موافقتك على ملفات التسويق. بعد الموافقة قد تستقبل Meta حدث الزيارة أو التواصل ورابط الصفحة ومعرّفًا مجزأ؛ وعند إرسال طلب قد يصلها رقم الهاتف بعد تجزئته. يمكنك الرفض أو تغيير اختيارك من إعدادات ملفات الارتباط في التذييل. رفض ملفات التسويق لا يمنع إرسال الطلب.",
    current:
      "يعمل Meta Pixel وقياس التحويلات عبر الخادم افتراضيًا لقياس الإعلانات. عند استخدامهما، قد تستقبل Meta الحدث ورابط الصفحة وعنوان IP ومعلومات المتصفح وملفي الارتباط _fbp و_fbc عند توفرهما ومعرّفًا مجزأ؛ وعند إرسال طلب قد تستقبل رقم الهاتف بعد تجزئته. يمكنك إيقاف Meta Pixel وإرسال الأحداث إلى Meta باختيار «رفض» في التنبيه أو إعدادات ملفات الارتباط؛ تجاهل التنبيه يبقي القياس مفعّلًا. التحليلات الداخلية للطرف الأول مستقلة عن هذا الاختيار، ورفض القياس لا يمنع إرسال الطلب.",
  },
  en: {
    previous:
      "The Meta Pixel is not loaded and no events are sent to Meta before you consent to marketing cookies. After consent, Meta may receive a visit or contact event, the page URL, and a hashed identifier; when you submit a request, your phone number may also be sent in hashed form. You can reject or change your choice using Cookie settings in the footer. Rejecting marketing cookies does not prevent you from sending a request.",
    current:
      "The Meta Pixel and server-side conversion measurement run by default for advertising measurement. When enabled, Meta may receive the event, page URL, IP address, browser information, the _fbp and _fbc cookies when available, and a hashed identifier; when you submit a request, your phone number may also be sent in hashed form. Choose Reject in the notice or Cookie settings to stop the Meta Pixel and events sent to Meta; ignoring the notice leaves measurement on. First-party analytics are separate from this choice, and opting out does not prevent you from sending a request.",
  },
} as const;

export const legalContent = {
  ar: {
    privacy: {
      seoDescription:
        "كيف تستخدم بايتكس بيانات الطلبات والتحليلات وملفات الارتباط وخيار رفض قياس الإعلانات.",
      title: "خصوصيتك وبياناتك",
      body: `1. من نحن: BYTEX علامة رقمية تقدم خدمات تصميم وإدارة المتاجر الإلكترونية في العراق. تشرح هذه السياسة البيانات التي نعالجها عند استخدام هذا الموقع أو إرسال طلب.

2. ما نجمعه: عند إرسال طلب، قد نعالج الاسم ورقم الهاتف ونوع النشاط وعدد المنتجات وقناة البيع الحالية وتاريخ التواصل المطلوب والباقة والإضافات المختارة والصفحة التي أرسلت منها الطلب ومعلومات الحملة التسويقية، وأي رسالة تكتبها في النموذج. إذا تواصلت عبر واتساب أو البريد، نعالج الرسائل التي ترسلها ومعلومات الاتصال اللازمة للرد. لا تطلب النماذج كلمات مرور أو بيانات بطاقات الدفع.

3. لماذا نستخدم البيانات: للرد على طلبك، إعداد عرض سعر ومتابعته، تقديم الخدمة المتفق عليها، حماية الموقع، وقياس أداء الموقع. لا نبيع بيانات طلباتك.

4. التحليلات وMeta: تسجل التحليلات الداخلية للطرف الأول أحداثًا مثل زيارة صفحة أو استخدام الحاسبة أو النقر على واتساب، مع المسار واللغة ومصدر الزيارة والجهاز والبلد عند توافرها. يُحوّل عنوان الشبكة ومعلومات المتصفح إلى معرّف مجزأ يتغير مع كل يوم بتوقيت آسيا/بغداد؛ لا نخزن عنوان الشبكة أو نص المتصفح الخام ضمن سجل الحدث. نحذف الأحداث الخام بعد 90 يومًا، وقد نحتفظ بالإحصاءات اليومية المجمعة من دون معرّفات. ${privacyTrackingCopy.ar.current}

5. من قد يستقبل البيانات: نستضيف الموقع وقاعدة بياناته عبر Replit. إذا كانت تنبيهات البريد مفعلة، ترسل خدمة SMTP التي اختارها مالك الموقع ملخص الطلب إلى بريد التنبيه المحدد. تخزن الصور المرفوعة في Cloudflare R2 عند تهيئته، ويعرضها رابط التخزين العام المحدد؛ وإذا لم يكن R2 مهيأً، تتوقف عمليات الرفع ويختار المدير من الصور المحلية الموجودة. تستقبل Meta بيانات قياس الإعلانات افتراضيًا؛ ويوقف اختيار «رفض» Meta Pixel والأحداث المرسلة إلى Meta. وقد يعالج مزودو الاستضافة والبريد والتخزين والاتصالات البيانات من بلدان أخرى وفق إعداداتهم وشروطهم.

6. مدة الاحتفاظ: نحتفظ ببيانات طلبك حتى تطلب حذفها أو تمر 24 شهرًا بلا تحديث على الطلب، أيهما أسبق. تحذف مهمة صيانة دورية الطلبات التي تجاوزت هذه المدة. نحتفظ بأحداث التحليلات الخام 90 يومًا، وبالإحصاءات اليومية المجمعة بعدها. ملفات جلسة لوحة الإدارة ضرورية لتأمين الدخول، وتنتهي وفق مدة الجلسة وإعدادات المصادقة.

7. ملفات الارتباط: يحفظ ملف bytex_marketing_consent اختيار موافق أو رفض لمدة 180 يومًا. عدم وجود اختيار يعني أن قياس الإعلانات يعمل افتراضيًا؛ اختر «رفض» من التنبيه أو إعدادات ملفات الارتباط لإيقاف Meta Pixel والأحداث المرسلة إلى Meta. تستخدم التحليلات الداخلية ملفاتها الوظيفية بشكل مستقل عن هذا الاختيار. تستخدم لوحة الإدارة ملفات جلسة ومصادقة ضرورية، ومنها خطوة التحقق الثنائي؛ وهي لا تُستخدم لتتبع زوار الموقع.

8. خياراتك وحقوقك: يمكنك طلب نسخة من بيانات طلبك أو تصحيحها أو حذفها عبر رقم واتساب أو البريد المحدد في إعدادات الموقع والمنشور فيه. قد نطلب معلومات كافية للتحقق من هويتك قبل تنفيذ الطلب. إذا كان الطلب متعلقًا بمتجر يديره BYTEX، فقد تنطبق تعليمات إضافية مذكورة في عرض السعر أو الاتفاق المكتوب.

9. الأمان والتحديثات: نستخدم اتصال HTTPS وصلاحيات لوحة إدارة محدودة والتحقق الثنائي لحماية البيانات، مع أن أي خدمة عبر الإنترنت لا يمكن ضمان أمانها المطلق. ننشر أي تعديل على هذه السياسة في هذه الصفحة، ويظهر تاريخ آخر تحديث أعلاه. هذه المعلومات عامة ولا تمثل استشارة قانونية؛ استشر مختصًا قانونيًا بشأن حالتك.`,
    },
    terms: {
      seoDescription:
        "شروط طلب خدمات تصميم وإدارة المتاجر الإلكترونية من بايتكس.",
      title: "شروط استخدام الخدمات",
      body: `1. النطاق: تنطبق هذه الشروط عند استخدام موقع BYTEX أو طلب خدمات تصميم وإدارة متجر إلكتروني. إرسال نموذج التواصل لا ينشئ عقدًا ولا يلزم أي طرف ببدء العمل. يحدد عرض السعر أو الاتفاق المكتوب الخدمات والنطاق والجدول والرسوم والإضافات المعتمدة؛ وعند التعارض في تفاصيل مشروع معين، يسود الاتفاق المكتوب.

2. الأسعار والدفع: تعرض الأسعار بالدينار العراقي. خطة «متجر»: 99,000 د.ع رسوم إعداد مرة واحدة، ثم 29,000 د.ع شهريًا أو 290,000 د.ع سنويًا. خطة «متجر + نمو»: 199,000 د.ع رسوم إعداد مرة واحدة، ثم 59,000 د.ع شهريًا أو 590,000 د.ع سنويًا. هذه أسعار تأسيسية لأول 10 عملاء، وقد تتغير للعملاء الجدد؛ يحتفظ المشتركون الحاليون بالسعر المحدد في اتفاقهم المكتوب. الإضافات والضرائب أو الرسوم الخارجية لا تدخل في السعر إلا إذا ذكرها عرض السعر. لا يجمع هذا الموقع مدفوعات البطاقات؛ يوضح الاتفاق المكتوب وسيلة الدفع وتاريخ الاستحقاق ودورة الفوترة.

3. التنفيذ والتعاون: يحدد الاتفاق المكتوب المخرجات والمسؤوليات والموعد التقديري. أي مدة منشورة أو مذكورة تقديرية وتتأثر بتوفير المحتوى والموافقات والخدمات الخارجية؛ لا نضمن موعد تسليم ثابتًا ما لم ينص الاتفاق المكتوب صراحة على ذلك. يلتزم العميل بتقديم معلومات ومحتوى صحيحين، وبامتلاك حق استخدام الصور والعلامات والبيانات التي يرسلها، وبالرد على طلبات الاعتماد في الوقت المناسب.

4. الحسابات والملكية: تبقى بيانات المتجر وسجلات العملاء في حساب المتجر الذي يملكه العميل، وتبقى حسابات النطاق وMeta وأصول الإعلانات التي ينشئها العميل باسمه تحت سيطرته، وفق شروط مزوديها. تبقى المواد التي يقدمها العميل ملكًا له. يحدد الاتفاق المكتوب حقوق استخدام التصميم والبرمجيات والمكونات المخصصة؛ وقد يتاح شراء الكود المخصص كما يوضحه الموقع، ولا تنتقل ملكيته إلا إذا أُدرج الشراء صراحة في اتفاق مكتوب وتم سداد قيمته. لا يشمل ذلك أدوات أو خطوطًا أو مكونات مرخصة من أطراف أخرى. تُوثق أي صلاحيات وصول مطلوبة للمشروع ولا تُشارك كلمات المرور عبر نموذج الموقع.

5. التغيير والإلغاء والخروج: يوضح عرض السعر أي طلبات تغيير إضافية ورسومها. يمكن للعميل إلغاء الاشتراك الشهري بإشعار مكتوب قبل دورة الفوترة التالية، ويسري الإلغاء في نهاية الفترة المدفوعة. ينتهي الاشتراك السنوي في نهاية مدته ما لم يتفق الطرفان كتابة على خلاف ذلك. لا تُرد رسوم الإعداد أو العمل المنجز بعد بدء التنفيذ إلا إذا ألزم القانون أو الاتفاق المكتوب بذلك. عند انتهاء الخدمة، يتعاون الطرفان على تسليم المواد والملفات والبيانات التي يملكها العميل ونقل الحسابات التي تخصه، وفق نطاق ومدة التسليم المتفق عليهما كتابة. يجوز تعليق الخدمة عند عدم السداد أو إساءة الاستخدام أو وجود خطر أمني، مع مراعاة الإشعار الذي يفرضه القانون أو الاتفاق.

6. الخدمات الخارجية والقيود: قد يعتمد المتجر على استضافة أو نطاق أو بوابات دفع أو Meta أو خدمات أخرى مستقلة. تخضع هذه الخدمات لشروط مزوديها وقد تتوقف أو تتغير خارج سيطرتنا. لا نضمن موافقة منصة خارجية على نشاط العميل أو إعلاناته أو منتجاته. العميل مسؤول عن قانونية منتجاته ومحتواه وعن التزامه بالمتطلبات التي تنطبق على نشاطه.

7. المسؤولية والقانون: نبذل عناية مهنية معقولة، لكن لا نضمن أن تكون الخدمة متاحة بلا انقطاع أو خالية من أخطاء الأطراف الخارجية. إلى الحد الذي يسمح به القانون العراقي، لا يتحمل أي طرف أضرارًا غير مباشرة لا يمكن توقعها بصورة معقولة؛ ولا تحد هذه الشروط أي مسؤولية لا يجوز استبعادها قانونًا. تخضع هذه الشروط للقوانين المعمول بها في العراق.

8. التعديلات والاستفسارات: ننشر التعديلات على هذه الصفحة ويظهر تاريخ آخر تحديث أعلاه. استمرار استخدام الموقع بعد نشر التغيير يعني اطلاعك عليه، ولا يعدل ذلك اتفاق مشروع قائمًا إلا بموافقة مكتوبة. استخدم روابط واتساب أو البريد المنشورة في الموقع للاستفسارات. هذه المعلومات عامة ولا تمثل استشارة قانونية؛ استشر مختصًا قانونيًا قبل الاعتماد عليها.`,
    },
  },
  en: {
    privacy: {
      seoDescription:
        "How BYTEX handles requests, analytics, cookies, and advertising opt-out.",
      title: "Your privacy and data",
      body: `1. Who we are: BYTEX is a digital brand providing online-store design and management services in Iraq. This policy explains what we process when you use this website or send a request.

2. What we collect: A quote request may include your name, phone number, business type, approximate product count, current sales channel, preferred contact date, selected plan and add-ons, source page, campaign information, and any message you choose to enter in the form. If you contact us through WhatsApp or email, we process the messages and contact details you send so we can reply. The site form does not ask for passwords or payment-card details.

3. Why we use it: We use request information to respond, prepare and follow up on a quote, provide agreed services, protect the website, and measure site performance. We do not sell quote-request data.

4. Analytics and Meta: First-party analytics record events such as page views, calculator use, and WhatsApp clicks, along with the page path, language, referral source, device, and country when available. The network address and browser details are converted into a daily rotating hashed identifier using the Asia/Baghdad day; raw network addresses and raw browser strings are not stored in the event record. Raw analytics events are deleted after 90 days; aggregated daily statistics may remain without visitor identifiers. ${privacyTrackingCopy.en.current}

5. Who may receive data: The website and its database are hosted through Replit. If email alerts are enabled, the SMTP service selected by the site owner sends a request summary to the configured alert inbox. Uploaded images are stored in Cloudflare R2 when it is configured and served from the configured public storage URL; without R2, uploads are disabled and admins select existing local images. Meta receives advertising-measurement data by default; choosing Reject stops the Meta Pixel and events sent to Meta. Hosting, storage, email, and communications providers may process data in other countries under their own infrastructure and terms.

6. Retention: We keep request data until you ask us to delete it or the request has had no update for 24 months, whichever comes first. A scheduled maintenance job deletes requests past that period. Raw analytics events are kept for 90 days; aggregated daily statistics may be kept afterward. Admin session data is retained only as needed for secure access and expires under the authentication settings.

7. Cookies: The bytex_marketing_consent cookie stores your choice (agree or reject) for 180 days. With no saved choice, advertising measurement runs by default. Choose Reject in the notice or Cookie settings to stop the Meta Pixel and events sent to Meta. First-party analytics are separate from this choice. The admin console uses necessary session and authentication cookies, including a temporary two-factor step; these are not used to track public-site visitors.

8. Your choices and rights: You may ask for a copy of, correction to, or deletion of your request data using the WhatsApp or email contact details configured in the website Settings and shown on the site. We may ask for enough information to verify your identity before acting. If a request concerns a store managed by BYTEX, additional instructions in the written quote or agreement may apply.

9. Security and updates: We use HTTPS, restricted admin roles, and two-factor authentication, but no online service can guarantee absolute security. Changes to this policy will be posted here, with the latest update date above. This page provides general information, not legal advice; consult a qualified professional about your situation.`,
    },
    terms: {
      seoDescription:
        "Terms for requesting online-store design and management services from BYTEX.",
      title: "Service terms",
      body: `1. Scope: These terms apply when you use the BYTEX website or request online-store design and management services. Sending a contact form does not create a contract or require either party to begin work. A written quote or agreement sets the services, scope, schedule, fees, and approved add-ons. For project-specific details, the written agreement controls if it conflicts with this page.

2. Prices and payment: Prices are shown in Iraqi dinars. The “Store” plan has a one-time setup fee of 99,000 د.ع, then 29,000 د.ع monthly or 290,000 د.ع yearly. The “Store + Growth” plan has a one-time setup fee of 199,000 د.ع, then 59,000 د.ع monthly or 590,000 د.ع yearly. These are founding prices for the first 10 clients and may change for new clients; existing subscribers keep the price stated in their written agreement. Add-ons and third-party charges are excluded unless listed in the quote. This website does not collect card payments; the written agreement states the payment method, due dates, and billing cycle.

3. Delivery and cooperation: The written agreement defines deliverables, responsibilities, and an estimated schedule. Any stated delivery period is an estimate affected by content, approvals, and third-party services; no fixed delivery date is guaranteed unless the written agreement expressly says so. You must provide accurate information, have rights to the content and images you supply, and respond to approval requests in a timely way.

4. Accounts and ownership: Store data and customer records stay in the store account you own. Domains, Meta accounts, and advertising assets created in your name remain under your control and are subject to their providers' terms. You retain ownership of materials you provide. The written agreement defines rights to designs, software, and custom components. A custom-code buyout may be available as described on the website; ownership transfers only when a written agreement expressly includes the buyout and its fee has been paid. Third-party licensed tools, fonts, and components are excluded. Any project access is limited to what is needed; do not send passwords through the website form.

5. Changes, cancellation, and exit: The quote states whether requested changes add fees. You may cancel a monthly subscription by written notice before the next billing cycle; cancellation takes effect at the end of the paid period. An annual subscription ends at the end of its term unless both sides agree otherwise in writing. Setup fees and work already completed are not refundable after work begins unless required by law or the written agreement. At service end, both sides will cooperate to hand over client-owned materials, files, and data and transfer client-owned accounts, within the scope and period agreed in writing. Service may be suspended for non-payment, misuse, or a security risk, subject to any notice required by law or the agreement.

6. Third-party services and restrictions: A store may depend on independent hosting, domain, payment, Meta, or other providers. Their services may change or become unavailable outside our control and are subject to their own terms. We do not guarantee that a third-party platform will approve your business, ads, or products. You are responsible for the legality of your products and content and for requirements that apply to your business.

7. Responsibility and law: We use reasonable professional care, but do not guarantee uninterrupted service or freedom from third-party errors. To the extent permitted by Iraqi law, neither party is responsible for indirect losses that were not reasonably foreseeable; nothing here limits responsibility that cannot legally be excluded. These terms are governed by the laws applicable in Iraq.

8. Changes and questions: Updated terms will be posted here, with the latest update date above. Continuing to use the website after an update means you have seen it; an existing project agreement changes only with written consent. Use the WhatsApp or email links published on the website for questions. This page provides general information, not legal advice; consult a qualified professional before relying on it.`,
    },
  },
} as const;

export type LegalSlug = keyof (typeof legalContent)["ar"];
export type LegalLocale = keyof typeof legalContent;

export const legalLastUpdatedAt = "2026-12-14T00:00:00.000Z";

export const legacyLegalSeedRows = {
  ar: {
    privacy: {
      seedKey: "privacy:privacy_draft",
      legacyTitle: "مسودة قابلة للتحرير",
      legacyBody:
        "هذه مسودة أولية قابلة للتحرير وليست نصًا قانونيًا نهائيًا. نستخدم تحليلات داخلية للطرف الأول لقياس زيارات الصفحات والتفاعل مع الموقع؛ لا تعتمد هذه التحليلات على ملفات ارتباط أو أدوات تتبع تابعة لجهات خارجية. لا يُحمّل Meta Pixel ولا تُرسل إليه أحداث التحويل إلا بعد موافقتك الصريحة عبر خيار «قبول»؛ يمكنك رفضه أو تغيير اختيارك من «إعدادات ملفات الارتباط» في التذييل. عند الموافقة فقط، قد نرسل إلى Meta أحداثًا مرتبطة بالزيارة أو التواصل، مع معرّفات ومعلومات اتصال مجزأة تشفيريًا لأغراض قياس الإعلانات. نحتفظ بأحداث التحليلات الخام لمدة 90 يومًا ثم نحذفها، ونبقي ملخصات إحصائية يومية. تُستخدم بيانات نموذج الطلب للرد عليك ومتابعة طلبك، وقد تُرسل تفاصيله إلى بريد تنبيهات المالك إذا فُعّلت هذه الميزة. لا ترسل كلمات مرور أو بيانات دفع عبر النموذج. راجع واعتمد هذه المسودة بما يتوافق مع القوانين المعمول بها قبل النشر النهائي.",
      legacySeoDescription:
        "مسودة سياسة الخصوصية لمراجعتها وتعديلها قبل النشر الرسمي.",
    },
    terms: {
      seedKey: "terms:terms_draft",
      legacyTitle: "مسودة قابلة للتحرير",
      legacyBody:
        "هذه مسودة أولية وليست شروطًا قانونية نهائية. إرسال نموذج التواصل لا ينشئ عقدًا أو التزامًا ببدء الخدمة. يوضّح عرض السعر والاتفاق المكتوب نطاق العمل، والأسعار، والاستضافة، والصيانة، والملكية، ومدة التنفيذ، والتعديلات، وشروط الإيقاف. راجع النص النهائي واعتمده قانونيًا قبل نشره أو الاعتماد عليه.",
      legacySeoDescription:
        "مسودة شروط الخدمة لمراجعتها وتعديلها قبل النشر الرسمي.",
    },
  },
  en: {
    privacy: {
      seedKey: "en:privacy:privacy_draft",
      legacyTitle: "Draft for review",
      legacyBody:
        "This editable draft is not final legal advice. We use first-party analytics to measure page visits and site interactions; these analytics do not rely on cookies or third-party trackers. The Meta Pixel is not loaded and conversion events are not sent to Meta unless you explicitly choose Accept. You can reject it or change your choice using Cookie settings in the footer. Only after consent, we may send Meta visit or contact events with cryptographically hashed identifiers and contact details to measure advertising. Raw analytics events are kept for 90 days and then deleted; daily statistical summaries remain. Information submitted through the quote form is used to respond and manage your request, and may be sent to the owner's lead-alert email if that feature is enabled. Do not submit passwords or payment details through the form. Review and approve this draft for applicable laws before final publication.",
      legacySeoDescription:
        "A draft privacy policy for review and approval before publication.",
    },
    terms: {
      seedKey: "en:terms:terms_draft",
      legacyTitle: "Draft for review",
      legacyBody:
        "This is an initial draft, not final legal terms. Sending a contact form does not create a contract or require either party to start work. The written quote and agreement should define the scope, prices, hosting, maintenance, ownership, delivery timeline, revisions, and cancellation terms. Have the final text reviewed and approved before publishing or relying on it.",
      legacySeoDescription:
        "A draft of the service terms for review and approval before publication.",
    },
  },
} as const;

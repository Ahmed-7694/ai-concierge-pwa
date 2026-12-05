import {
  BookingRequestType,
  Language,
  RoyalOasisChatbotData,
} from '../types/resort';

export interface LocalConciergeResult {
  reply: string;
  replyLanguage: Language;
  suggestedBookingType?: BookingRequestType;
  suggestedItemId?: string;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[؟?!.,،؛:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectQueryLanguage(
  query: string,
  fallbackLang: Language,
  matchUserLanguage: boolean
): Language {
  if (!matchUserLanguage) return fallbackLang;
  const hasArabic = /[\u0600-\u06FF]/.test(query);
  const hasLatin = /[a-zA-Z]/.test(query);
  if (hasArabic && !hasLatin) return 'ar';
  if (hasLatin && !hasArabic) return 'en';
  return fallbackLang;
}

function includesSynonym(normQuery: string, synonyms: string[]): boolean {
  return synonyms.some((syn) => {
    const ns = normalize(syn);
    return ns.length >= 2 && normQuery.includes(ns);
  });
}

function isGreetingOrGeneralHelp(normQuery: string): boolean {
  const greetings = [
    'مرحبا',
    'اهلا',
    'هلا',
    'السلام عليكم',
    'سلام',
    'صباح الخير',
    'مساء الخير',
    'ازيك',
    'كيف حالك',
    'كيفك',
    'hi',
    'hello',
    'hey',
    'good morning',
    'good evening',
    'good afternoon',
    'help',
    'مساعده',
    'تقدر تساعدني',
    'ايه الخدمات',
    'ما هي الخدمات',
    'خدمات المنتجع',
    'معلومات عامه',
    'what do you offer',
    'services overview',
  ];

  // Exact greeting or short greeting phrase
  if (greetings.some((g) => normQuery === g || (normQuery.length <= 28 && normQuery.includes(g)))) {
    return true;
  }
  return false;
}

function formatIndicativePrice(
  amount: number,
  currency: string,
  perNight: boolean,
  isIndicative: boolean,
  lang: Language
): string {
  if (lang === 'ar') {
    const unit = perNight ? 'لليلة' : '';
    const note = isIndicative ? '(سعر استرشادي)' : '';
    return `${amount} ${currency} ${unit} ${note}`.replace(/\s+/g, ' ').trim();
  }
  const unit = perNight ? '/ night' : '';
  const note = isIndicative ? '(indicative price)' : '';
  return `${amount} ${currency} ${unit} ${note}`.replace(/\s+/g, ' ').trim();
}

function buildMissingDetailReply(lang: Language, topicLabel?: string): string {
  if (lang === 'ar') {
    const topicPart = topicLabel ? `بخصوص (${topicLabel})، ` : '';
    return `${topicPart}هذه التفاصيل غير متوفرة حالياً في دليل المنتجع. يسعدني تحويل استفسارك إلى فريق الحجوزات ليزودك بالمعلومة الدقيقة ويتابع معك. هل تود إرسال طلب للفريق؟`;
  }
  const topicPart = topicLabel ? `regarding ${topicLabel}, ` : '';
  return `I don't have that exact detail ${topicPart}in our resort directory at the moment. I'd be glad to connect you with our reservations team for accurate information. Would you like to send a request to the team?`;
}

export function searchKnowledgeBaseOffline(
  query: string,
  kb: RoyalOasisChatbotData,
  uiLang: Language
): LocalConciergeResult {
  const lang = detectQueryLanguage(query, uiLang, kb.botPolicy.matchUserLanguage);
  const nq = normalize(query);
  const { currency, taxesIncluded } = kb.resort;
  const isIndicative = kb.botPolicy.pricesAreIndicative;

  // 0. Warm friendly greeting & general orientation
  if (isGreetingOrGeneralHelp(nq)) {
    const reply =
      lang === 'ar'
        ? `أهلاً بك في ${kb.resort.name.ar}. يسعدني مساعدتك في استعراض الغرف والأجنحة والفلل، الباقات (شهر العسل وذكرى الزواج)، مواعيد المطاعم والسبا وملاعب البادل، أو تجهيز طلب حجز لفريقنا.\n\nكيف أخدمك الآن؟`
        : `Welcome to ${kb.resort.name.en}. I can help you explore our rooms, suites, and private pool villas, honeymoon and anniversary packages, dining, spa, and padel hours, or prepare a booking request for our team.\n\nWhat would you like to explore first?`;

    return {
      reply,
      replyLanguage: lang,
      suggestedBookingType: 'room',
    };
  }

  // 1. Check taxes inquiry specifically when taxesIncluded is null
  if (
    (nq.includes('tax') ||
      nq.includes('fee') ||
      nq.includes('ضريب') ||
      nq.includes('ضرائب') ||
      nq.includes('رسوم') ||
      nq.includes('شامل')) &&
    taxesIncluded === null
  ) {
    return {
      reply: buildMissingDetailReply(lang, lang === 'ar' ? 'الضرائب والرسوم' : 'taxes and fees'),
      replyLanguage: lang,
      suggestedBookingType: 'room',
    };
  }

  // 2. Check escalation / contact details inquiry
  if (
    nq.includes('phone') ||
    nq.includes('whatsapp') ||
    nq.includes('email') ||
    nq.includes('contact') ||
    nq.includes('رقم') ||
    nq.includes('تواصل') ||
    nq.includes('هاتف') ||
    nq.includes('واتساب') ||
    nq.includes('ايميل')
  ) {
    const esc = kb.botPolicy.escalation;
    const availableContacts = [
      esc.phone ? `${lang === 'ar' ? 'الهاتف' : 'Phone'}: ${esc.phone}` : null,
      esc.whatsapp ? `${lang === 'ar' ? 'واتساب' : 'WhatsApp'}: ${esc.whatsapp}` : null,
      esc.email ? `${lang === 'ar' ? 'البريد' : 'Email'}: ${esc.email}` : null,
      esc.hours ? `${lang === 'ar' ? 'ساعات الفريق' : 'Team Hours'}: ${esc.hours}` : null,
    ].filter(Boolean);

    if (availableContacts.length === 0) {
      return {
        reply:
          lang === 'ar'
            ? 'أرقام التواصل المباشر غير مدرجة حالياً، ولكن يمكنك إرسال طلبك من هنا وسيتواصل معك فريق الحجوزات للتأكيد. أي خدمة تود طلبها؟'
            : 'Direct contact lines are not listed right now, but you can submit your request here and our reservations team will reach out to confirm. Which service would you like to request?',
        replyLanguage: lang,
        suggestedBookingType: 'room',
      };
    }

    return {
      reply:
        (lang === 'ar'
          ? 'بيانات متابعة فريق الحجوزات:\n'
          : 'Reservations team availability:\n') +
        availableContacts.join(' · ') +
        (lang === 'ar'
          ? '\n\nيمكنك إرسال طلبك مباشرة من نموذج الحجز ليتواصل معك الفريق.'
          : '\n\nYou can also send a booking request here and our team will follow up.'),
      replyLanguage: lang,
      suggestedBookingType: 'room',
    };
  }

  // 3. Check FAQ keywords (handle null answers strictly per botPolicy)
  for (const faqItem of kb.faq) {
    const allKw = [...faqItem.keywords.ar, ...faqItem.keywords.en];
    if (includesSynonym(nq, allKw)) {
      const ans = faqItem.answer[lang];
      if (!ans) {
        return {
          reply: buildMissingDetailReply(lang, faqItem.keywords[lang][0]),
          replyLanguage: lang,
          suggestedBookingType: 'room',
        };
      }
      return {
        reply:
          ans +
          (lang === 'ar'
            ? '\n\nهل تود تجهيز طلب حجز الآن ليتابع معك فريقنا؟'
            : '\n\nWould you like to prepare a booking request for our team?'),
        replyLanguage: lang,
        suggestedBookingType: 'room',
      };
    }
  }

  // 4. Match specific Accommodations or "show all rooms"
  const matchedAccommodations = kb.accommodations.filter((acc) => {
    const syns = [
      ...acc.synonyms.ar,
      ...acc.synonyms.en,
      acc.title.ar,
      acc.title.en,
      acc.type.ar,
      acc.type.en,
    ];
    return includesSynonym(nq, syns);
  });

  const isGeneralRoomsQuery =
    nq.includes('غرف') ||
    nq.includes('اجنح') ||
    nq.includes('فلل') ||
    nq.includes('اسعار') ||
    nq.includes('اقامه') ||
    nq.includes('rooms') ||
    nq.includes('suites') ||
    nq.includes('villas') ||
    nq.includes('rates') ||
    nq.includes('accommodation');

  if (matchedAccommodations.length === 1 && !isGeneralRoomsQuery) {
    const acc = matchedAccommodations[0];
    const priceStr = formatIndicativePrice(
      acc.indicativePricePerNight,
      currency,
      true,
      isIndicative,
      lang
    );
    const feats = acc.features[lang].slice(0, 3).join(' · ');
    const reply =
      lang === 'ar'
        ? `${acc.title.ar} (${acc.areaSqm} م²، حتى ${acc.maxGuests} ضيوف) — ${priceStr}.\nأبرز المزايا: ${feats}.\n\nالحجز يُؤكد عبر فريق الحجوزات؛ هل تود إرسال طلب حجز لهذه الفئة؟`
        : `${acc.title.en} (${acc.areaSqm} m², up to ${acc.maxGuests} guests) — ${priceStr}.\nHighlights: ${feats}.\n\nAvailability is confirmed by our reservations team; would you like to send a booking request?`;
    return {
      reply,
      replyLanguage: lang,
      suggestedBookingType: 'room',
      suggestedItemId: acc.id,
    };
  }

  if (matchedAccommodations.length > 0 || isGeneralRoomsQuery) {
    const lines = kb.accommodations.map((acc) => {
      const priceStr = formatIndicativePrice(
        acc.indicativePricePerNight,
        currency,
        true,
        isIndicative,
        lang
      );
      return `• ${acc.title[lang]} (${acc.areaSqm} ${lang === 'ar' ? 'م²' : 'm²'}, ${acc.maxGuests} ${lang === 'ar' ? 'ضيوف' : 'guests'}) — ${priceStr}`;
    });
    const followUp =
      lang === 'ar'
        ? '\n\nجميع الأسعار استرشادية ويتم تأكيد التوافر عبر فريق الحجوزات. أي خيار يناسبك لطلب الحجز؟'
        : '\n\nAll prices are indicative and availability is confirmed by our team. Which option would you like to request?';
    return {
      reply: lines.join('\n') + followUp,
      replyLanguage: lang,
      suggestedBookingType: 'room',
      suggestedItemId: matchedAccommodations[0]?.id,
    };
  }

  // 5. Match Packages
  const matchedPackages = kb.packages.filter((pkg) => {
    const syns = [...pkg.synonyms.ar, ...pkg.synonyms.en, pkg.title.ar, pkg.title.en];
    return includesSynonym(nq, syns);
  });

  const isGeneralPackagesQuery =
    nq.includes('باقات') || nq.includes('باقه') || nq.includes('عروض') || nq.includes('packages');

  if (matchedPackages.length === 1 && !isGeneralPackagesQuery) {
    const pkg = matchedPackages[0];
    const priceStr = formatIndicativePrice(pkg.indicativePrice, currency, false, isIndicative, lang);
    const detailsText = pkg.details[lang].join(' · ');
    const extraParts: string[] = [];
    if (pkg.priceNote) {
      extraParts.push(pkg.priceNote);
    }
    if (pkg.roomType) {
      extraParts.push(
        lang === 'ar' ? `نوع الإقامة: ${pkg.roomType}` : `Accommodation: ${pkg.roomType}`
      );
    }
    const extraNote = extraParts.length > 0 ? `\n${extraParts.join('\n')}` : '';
    const reply =
      lang === 'ar'
        ? `${pkg.title.ar} (${pkg.durationNights} ليالٍ) — ${priceStr}.\nتشمل: ${detailsText}.${extraNote}\n\nهل تود إرسال طلب لباقة "${pkg.title.ar}" لفريق الحجوزات؟`
        : `${pkg.title.en} (${pkg.durationNights} nights) — ${priceStr}.\nIncludes: ${detailsText}.${extraNote}\n\nWould you like to submit a request for the ${pkg.title.en}?`;
    return {
      reply,
      replyLanguage: lang,
      suggestedBookingType: 'package',
      suggestedItemId: pkg.id,
    };
  }

  if (matchedPackages.length > 0 || isGeneralPackagesQuery) {
    const lines = kb.packages.map((pkg) => {
      const priceStr = formatIndicativePrice(pkg.indicativePrice, currency, false, isIndicative, lang);
      return `• ${pkg.title[lang]} (${pkg.durationNights} ${lang === 'ar' ? 'ليالٍ' : 'nights'}) — ${priceStr}`;
    });
    const followUp =
      lang === 'ar'
        ? '\n\nالأسعار استرشادية والحجز يُؤكد عبر فريق الحجوزات. أي باقة تود طلبها؟'
        : '\n\nPrices are indicative and confirmed by our team. Which package would you like to request?';
    return {
      reply: lines.join('\n') + followUp,
      replyLanguage: lang,
      suggestedBookingType: 'package',
    };
  }

  // 6. Match Dining, Spa & Padel
  const matchedServices = kb.diningAndServices.filter((svc) => {
    const syns = [...svc.synonyms.ar, ...svc.synonyms.en, svc.name.ar, svc.name.en];
    return includesSynonym(nq, syns);
  });

  const isHoursQuery =
    nq.includes('مواعيد') ||
    nq.includes('ساعات') ||
    nq.includes('متى') ||
    nq.includes('hours') ||
    nq.includes('open') ||
    nq.includes('close');

  if (matchedServices.length > 0) {
    const lines = matchedServices.slice(0, 3).map(
      (svc) => `• ${svc.name[lang]} (${svc.hoursDisplay[lang]}): ${svc.details[lang]}`
    );
    const primary = matchedServices[0];
    const suggestedType: BookingRequestType =
      primary.bookingType ??
      (primary.category === 'wellness'
        ? 'spa'
        : primary.category === 'recreation'
          ? 'padel'
          : 'dining');

    const followUp =
      lang === 'ar'
        ? '\n\nهل تود تسجيل طلب موعد الآن ليتواصل معك الفريق للتأكيد؟'
        : '\n\nWould you like to submit a slot request for our team to confirm?';
    return {
      reply: lines.join('\n') + followUp,
      replyLanguage: lang,
      suggestedBookingType: suggestedType,
      suggestedItemId: primary.id,
    };
  }

  if (isHoursQuery) {
    const lines = kb.diningAndServices.map(
      (svc) => `• ${svc.name[lang]}: ${svc.hoursDisplay[lang]}`
    );
    const followUp =
      lang === 'ar'
        ? '\n\nهل ترغب في تقديم طلب لطاولة مطعم أو جلسة سبا أو ملعب بادل؟'
        : '\n\nWould you like to request a dining table, spa session, or padel court?';
    return {
      reply: lines.join('\n') + followUp,
      replyLanguage: lang,
      suggestedBookingType: 'dining',
    };
  }

  // 7. Fallback when information is absent from the JSON
  return {
    reply: buildMissingDetailReply(lang),
    replyLanguage: lang,
    suggestedBookingType: 'room',
  };
}

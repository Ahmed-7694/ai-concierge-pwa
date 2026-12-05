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
    .trim();
}

export function detectQueryLanguage(query: string, fallbackLang: Language, matchUserLanguage: boolean): Language {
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
    const topicPart = topicLabel ? `بخصوص ${topicLabel}، ` : '';
    return `${topicPart}لا تتوفر لدي هذه المعلومة حالياً في دليل المنتجع. يسعدني تحويل استفسارك إلى فريق الحجوزات لتزويدك بالتفاصيل الدقيقة. هل تود إرسال طلب ليتواصل معك الفريق؟`;
  }
  const topicPart = topicLabel ? `regarding ${topicLabel}, ` : '';
  return `I don't have that specific detail ${topicPart}in our resort directory at the moment. I'd be glad to connect you with our reservations team for accurate information. Would you like to submit a request for the team to reach out?`;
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

  // 1. Check taxes inquiry specifically when taxesIncluded is null
  if (
    (nq.includes('tax') || nq.includes('fee') || nq.includes('ضريب') || nq.includes('رسوم') || nq.includes('شامل')) &&
    taxesIncluded === null
  ) {
    return {
      reply: buildMissingDetailReply(lang, lang === 'ar' ? 'الضرائب والرسوم' : 'taxes and fees'),
      replyLanguage: lang,
      suggestedBookingType: 'room',
    };
  }

  // 2. Check escalation / contact details inquiry (phone / whatsapp / email / hours)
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
      esc.hours ? `${lang === 'ar' ? 'الساعات' : 'Hours'}: ${esc.hours}` : null,
    ].filter(Boolean);

    if (availableContacts.length === 0) {
      return {
        reply:
          lang === 'ar'
            ? 'بيانات التواصل المباشر غير مدرجة حالياً في الدليل، ولكن يمكنك إرسال طلبك عبر نموذج الحجز وسيتواصل معك فريق الحجوزات للتأكيد. أي خدمة تود طلبها؟'
            : 'Direct contact details are not listed in the directory right now, but you can submit a booking request and our reservations team will contact you to confirm. Which service would you like to request?',
        replyLanguage: lang,
        suggestedBookingType: 'room',
      };
    }

    return {
      reply:
        (lang === 'ar' ? 'يمكنك التواصل مع فريق الحجوزات عبر:\n' : 'You can reach our reservations team via:\n') +
        availableContacts.join(' · '),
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
            ? '\n\nهل تود إرسال طلب لفريق الحجوزات لمزيد من التفاصيل؟'
            : '\n\nWould you like to send a request to our reservations team for further details?'),
        replyLanguage: lang,
        suggestedBookingType: 'room',
      };
    }
  }

  // 4. Match specific Accommodations or "show all rooms"
  const matchedAccommodations = kb.accommodations.filter((acc) => {
    const syns = [...acc.synonyms.ar, ...acc.synonyms.en, acc.title.ar, acc.title.en, acc.type.ar, acc.type.en];
    return includesSynonym(nq, syns);
  });

  const isGeneralRoomsQuery =
    nq.includes('غرف') ||
    nq.includes('اجنح') ||
    nq.includes('فلل') ||
    nq.includes('اسعار') ||
    nq.includes('rooms') ||
    nq.includes('suites') ||
    nq.includes('villas') ||
    nq.includes('rates');

  if (matchedAccommodations.length === 1 && !isGeneralRoomsQuery) {
    const acc = matchedAccommodations[0];
    const priceStr = formatIndicativePrice(acc.indicativePricePerNight, currency, true, isIndicative, lang);
    const feats = acc.features[lang].slice(0, 3).join(' · ');
    const reply =
      lang === 'ar'
        ? `${acc.title.ar} (${acc.areaSqm} م²، حتى ${acc.maxGuests} ضيوف) — ${priceStr}.\nأبرز المزايا: ${feats}.\n\nلا يتم تأكيد الحجز تلقائياً؛ هل تود إرسال طلب حجز لفريق الحجوزات؟`
        : `${acc.title.en} (${acc.areaSqm} m², up to ${acc.maxGuests} guests) — ${priceStr}.\nHighlights: ${feats}.\n\nAvailability is not auto-confirmed; would you like to submit a booking request for our team?`;
    return {
      reply,
      replyLanguage: lang,
      suggestedBookingType: 'room',
      suggestedItemId: acc.id,
    };
  }

  if (matchedAccommodations.length > 0 || isGeneralRoomsQuery) {
    const lines = kb.accommodations.map((acc) => {
      const priceStr = formatIndicativePrice(acc.indicativePricePerNight, currency, true, isIndicative, lang);
      return `• ${acc.title[lang]} (${acc.areaSqm} ${lang === 'ar' ? 'م²' : 'm²'}, ${acc.maxGuests} ${lang === 'ar' ? 'ضيوف' : 'guests'}) — ${priceStr}`;
    });
    const followUp =
      lang === 'ar'
        ? '\n\nملاحظة: جميع الأسعار استرشادية والحجز يتم تأكيده عبر فريق الحجوزات. أي فئة تود طلب حجزها؟'
        : '\n\nNote: All prices are indicative and reservations are confirmed by our team. Which room or villa would you like to request?';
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
    nq.includes('باقات') || nq.includes('باقه') || nq.includes('packages');

  if (matchedPackages.length === 1 && !isGeneralPackagesQuery) {
    const pkg = matchedPackages[0];
    const priceStr = formatIndicativePrice(pkg.indicativePrice, currency, false, isIndicative, lang);
    const detailsText = pkg.details[lang].join(' · ');
    const nullNotes: string[] = [];
    if (pkg.roomType === null) {
      nullNotes.push(
        lang === 'ar'
          ? 'نوع الغرفة لهذه الباقة غير محدد في الدليل ويوضحه فريق الحجوزات.'
          : 'Room type for this package is not listed and will be clarified by our reservations team.'
      );
    }
    if (pkg.priceNote === null && (nq.includes('ملاحظ') || nq.includes('note') || nq.includes('فرق'))) {
      nullNotes.push(
        lang === 'ar'
          ? 'لا تتوفر ملاحظة سعرية إضافية في الدليل.'
          : 'No additional price note is listed in the directory.'
      );
    }
    const extraNote = nullNotes.length > 0 ? `\n${nullNotes.join(' ')}` : '';
    const reply =
      lang === 'ar'
        ? `${pkg.title.ar} (${pkg.durationNights} ليالٍ) — ${priceStr}.\nتشمل: ${detailsText}.${extraNote}\n\nهل تود إرسال طلب لباقة "${pkg.title.ar}" لفريق الحجوزات؟`
        : `${pkg.title.en} (${pkg.durationNights} nights) — ${priceStr}.\nIncludes: ${detailsText}.${extraNote}\n\nWould you like to submit a request for the ${pkg.title.en} to our reservations team?`;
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
        ? '\n\nالأسعار استرشادية ولا يُؤكد الحجز تلقائياً. أي باقة تود الاستفسار عن طلبها؟'
        : '\n\nPrices are indicative and bookings are not auto-confirmed. Which package would you like to request?';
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
    nq.includes('hours') ||
    nq.includes('open') ||
    nq.includes('close');

  if (matchedServices.length > 0) {
    const lines = matchedServices.slice(0, 3).map(
      (svc) => `• ${svc.name[lang]} (${svc.hoursDisplay[lang]}): ${svc.details[lang]}`
    );
    const primary = matchedServices[0];
    const suggestedType: BookingRequestType =
      primary.bookingType ?? (primary.category === 'wellness' ? 'spa' : primary.category === 'recreation' ? 'padel' : 'dining');

    const followUp =
      lang === 'ar'
        ? '\n\nهل تود تسجيل طلب حجز ليتواصل معك الفريق للتأكيد؟'
        : '\n\nWould you like to submit a booking request for our team to confirm?';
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
        ? '\n\nهل ترغب في تقديم طلب حجز لطاولة أو جلسة سبا أو ملعب بادل؟'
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

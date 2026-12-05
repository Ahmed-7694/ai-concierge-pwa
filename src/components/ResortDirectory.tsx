import React, { useState } from 'react';
import {
  BedDouble,
  ChevronDown,
  Clock,
  Coffee,
  Crown,
  Gift,
  HelpCircle,
  Moon,
  Sparkles,
  Trophy,
  UtensilsCrossed,
  Waves,
} from 'lucide-react';
import { UI_STRINGS } from '../data/uiStrings';
import {
  BookingRequestType,
  Language,
  RoyalOasisChatbotData,
  ServiceCategoryType,
} from '../types/resort';

interface ResortDirectoryProps {
  lang: Language;
  kb: RoyalOasisChatbotData;
  activeTab: 'accommodations' | 'facilities' | 'packages' | 'faq';
  onTabChange: (tab: 'accommodations' | 'facilities' | 'packages' | 'faq') => void;
  onOpenBookingModal: (type: BookingRequestType, itemId?: string) => void;
}

type VisualKind =
  | 'room'
  | 'suite'
  | 'villa'
  | 'package'
  | 'restaurant'
  | 'coffee'
  | 'lounge'
  | 'spa'
  | 'padel';

function getVisualIcon(kind: VisualKind) {
  switch (kind) {
    case 'villa':
      return Waves;
    case 'suite':
      return Crown;
    case 'room':
      return BedDouble;
    case 'package':
      return Gift;
    case 'coffee':
      return Coffee;
    case 'lounge':
      return Moon;
    case 'restaurant':
      return UtensilsCrossed;
    case 'spa':
      return Sparkles;
    case 'padel':
      return Trophy;
  }
}

const ResortMediaBox: React.FC<{
  src?: string | null;
  alt: string;
  label: string;
  kind: VisualKind;
}> = ({ src, alt, label, kind }) => {
  const [failed, setFailed] = useState(false);
  const Icon = getVisualIcon(kind);

  if (!src || failed) {
    return (
      <div
        className="w-full aspect-[16/9] rounded-xl border border-[#3D372A] relative overflow-hidden flex flex-col items-center justify-center px-4 text-center"
        style={{
          background:
            'radial-gradient(circle at 80% 18%, rgba(212, 175, 55, 0.2), transparent 55%), radial-gradient(circle at 18% 85%, rgba(229, 199, 107, 0.12), transparent 50%), linear-gradient(135deg, #121419 0%, #1C1A16 52%, #241D11 100%)',
        }}
      >
        <div
          className="absolute inset-2 rounded-lg border border-[#D4AF37]/20 pointer-events-none"
          aria-hidden="true"
        />
        <div className="relative w-12 h-12 rounded-full bg-[#0C0D10]/75 border border-[#D4AF37]/45 flex items-center justify-center mb-2 shadow-sm">
          <Icon className="w-5 h-5 text-[#E5C76B]" aria-hidden="true" />
        </div>
        <span className="relative font-headline text-sm font-medium text-[#F8F6F0] tracking-wide">
          {label}
        </span>
      </div>
    );
  }

  return (
    <div className="w-full aspect-[16/9] rounded-xl overflow-hidden border border-outline bg-surface-container-low relative">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0C0D10]/70 via-transparent to-transparent pointer-events-none" />
    </div>
  );
};

export const ResortDirectory: React.FC<ResortDirectoryProps> = ({
  lang,
  kb,
  activeTab,
  onTabChange,
  onOpenBookingModal,
}) => {
  const t = UI_STRINGS[lang];
  const [facilityFilter, setFacilityFilter] = useState<'all' | ServiceCategoryType>('all');
  const [openFaqId, setOpenFaqId] = useState<string | null>(kb.faq[0]?.id ?? null);

  const filteredServices =
    facilityFilter === 'all'
      ? kb.diningAndServices
      : kb.diningAndServices.filter((s) => s.category === facilityFilter);

  const tabs: Array<{ id: 'accommodations' | 'facilities' | 'packages' | 'faq'; label: string }> = [
    { id: 'accommodations', label: t.tabAccommodations },
    { id: 'packages', label: t.tabPackages },
    { id: 'facilities', label: t.tabFacilities },
    { id: 'faq', label: t.tabFaq },
  ];

  const taxesText =
    kb.resort.taxesIncluded === null
      ? t.taxesPending
      : kb.resort.taxesIncluded
        ? t.taxesIncludedTrue
        : t.taxesIncludedFalse;

  return (
    <section aria-label={t.directoryTitle} className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="font-headline text-xl sm:text-2xl font-semibold text-on-surface">
            {t.directoryTitle}
          </h2>
          <p className="text-xs text-on-surface-variant mt-0.5">
            {kb.resort.name[lang]} · {kb.resort.tagline[lang]}
          </p>
        </div>
        <p className="text-[11px] text-on-surface-variant">{taxesText}</p>
      </div>

      {/* Tabbed Segmented Controls */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-surface-container border border-outline overflow-x-auto">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                active
                  ? 'bg-primary text-on-primary font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Accommodations */}
      {activeTab === 'accommodations' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {kb.accommodations.map((acc) => {
            const accKind: VisualKind = acc.id.includes('villa')
              ? 'villa'
              : acc.id.includes('suite')
                ? 'suite'
                : 'room';

            return (
              <article
                key={acc.id}
                className="rounded-2xl bg-surface-container border border-outline p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-3">
                  <ResortMediaBox
                    src={acc.image}
                    alt={acc.title[lang]}
                    label={acc.type[lang]}
                    kind={accKind}
                  />
                  <div>
                    <p className="text-xs text-secondary font-medium tabular-nums">
                      {acc.type[lang]} · {acc.areaSqm} {t.sqmLabel} · {acc.maxGuests} {t.guestsMax}
                    </p>
                    <h3 className="font-headline text-lg font-semibold text-on-surface mt-1">
                      {acc.title[lang]}
                    </h3>
                  </div>
                  <ul className="space-y-1 text-xs text-on-surface/85 leading-relaxed">
                    {acc.features[lang].map((feat, idx) => (
                      <li key={idx}>· {feat}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t border-outline flex items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="font-semibold text-secondary tabular-nums">
                      {acc.indicativePricePerNight} {kb.resort.currency} {t.perNight}
                    </span>
                    {kb.botPolicy.pricesAreIndicative && (
                      <span className="block text-[11px] text-on-surface-variant">
                        {t.indicativePriceLabel}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenBookingModal('room', acc.id)}
                    className="min-h-[40px] px-3.5 rounded-xl bg-surface-container-high border border-outline-variant text-xs font-medium text-on-surface hover:border-primary transition-colors whitespace-nowrap shrink-0"
                  >
                    {t.inquireItem}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Packages */}
      {activeTab === 'packages' && (
        <div className="grid grid-cols-1 gap-4">
          {kb.packages.map((pkg) => (
            <article
              key={pkg.id}
              className="rounded-2xl bg-surface-container border border-outline p-5 flex flex-col justify-between gap-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4 items-start">
                <ResortMediaBox
                  src={pkg.image}
                  alt={pkg.title[lang]}
                  label={pkg.title[lang]}
                  kind="package"
                />

                <div className="space-y-2">
                  <p className="text-xs font-medium text-secondary tabular-nums">
                    {pkg.durationNights} {t.nightsLabel}
                  </p>
                  <h3 className="font-headline text-xl font-semibold text-on-surface">
                    {pkg.title[lang]}
                  </h3>
                  <ul className="pt-1 space-y-1.5 text-xs text-on-surface/90 leading-relaxed">
                    {pkg.details[lang].map((det, i) => (
                      <li key={i}>· {det}</li>
                    ))}
                  </ul>
                  {pkg.roomType === null && (
                    <p className="text-[11px] text-on-surface-variant pt-1">
                      {t.roomTypeUnspecified}
                    </p>
                  )}
                  {pkg.priceNote && (
                    <p className="text-[11px] text-secondary pt-0.5">{pkg.priceNote}</p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-outline flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs">
                  <span className="font-semibold text-secondary tabular-nums">
                    {pkg.indicativePrice} {kb.resort.currency}
                  </span>
                  {kb.botPolicy.pricesAreIndicative && (
                    <span className="ms-2 text-on-surface-variant">
                      ({t.indicativePriceLabel})
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenBookingModal('package', pkg.id)}
                  className="min-h-[42px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  {t.inquireItem}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Dining, Spa & Padel */}
      {activeTab === 'facilities' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(['all', 'dining', 'wellness', 'recreation'] as const).map((filterKey) => {
              const labelMap = {
                all: t.filterAll,
                dining: t.filterDining,
                wellness: t.filterWellness,
                recreation: t.filterRecreation,
              };
              const isSelected = facilityFilter === filterKey;
              return (
                <button
                  key={filterKey}
                  type="button"
                  onClick={() => setFacilityFilter(filterKey)}
                  className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                    isSelected
                      ? 'bg-surface-container-high border-primary text-secondary'
                      : 'bg-surface-container border-outline text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {labelMap[filterKey]}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredServices.map((svc) => {
              const targetType: BookingRequestType =
                svc.bookingType ??
                (svc.category === 'wellness'
                  ? 'spa'
                  : svc.category === 'recreation'
                    ? 'padel'
                    : 'dining');

              const svcKind: VisualKind =
                svc.category === 'wellness'
                  ? 'spa'
                  : svc.category === 'recreation'
                    ? 'padel'
                    : svc.id.includes('coffee')
                      ? 'coffee'
                      : svc.id.includes('lounge')
                        ? 'lounge'
                        : 'restaurant';

              return (
                <article
                  key={svc.id}
                  className="rounded-2xl bg-surface-container border border-outline p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    <ResortMediaBox
                      alt={svc.name[lang]}
                      label={svc.name[lang]}
                      kind={svcKind}
                    />
                    <div className="space-y-1.5">
                      <h3 className="font-headline text-lg font-semibold text-on-surface">
                        {svc.name[lang]}
                      </h3>
                      <p className="flex items-center gap-1.5 text-xs text-secondary tabular-nums">
                        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{svc.hoursDisplay[lang]}</span>
                      </p>
                      <p className="text-xs text-on-surface/85 leading-relaxed">
                        {svc.details[lang]}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-outline flex justify-end">
                    <button
                      type="button"
                      onClick={() => onOpenBookingModal(targetType, svc.id)}
                      className="w-full min-h-[40px] rounded-xl bg-surface-container-high border border-outline-variant text-xs font-medium text-on-surface hover:border-primary transition-colors"
                    >
                      {svc.bookable ? t.bookSlotItem : t.inquireItem}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* FAQ */}
      {activeTab === 'faq' && (
        <div className="space-y-2.5">
          {kb.faq.map((item) => {
            const isOpen = openFaqId === item.id;
            const titleText = item.keywords[lang].slice(0, 3).join(' · ');
            const answerText = item.answer[lang];

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-surface-container border border-outline overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                  className="w-full min-h-[52px] px-4 py-3 text-start flex items-center justify-between gap-3 hover:bg-surface-container-high transition-colors"
                >
                  <span className="text-sm font-medium text-on-surface">{titleText}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-secondary shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 pt-2 text-xs sm:text-sm text-on-surface-variant leading-relaxed border-t border-outline/60 space-y-3">
                    {answerText ? (
                      <p className="text-on-surface">{answerText}</p>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <p className="flex items-center gap-2 text-on-surface-variant">
                          <HelpCircle className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
                          <span>{t.missingDetailLabel}</span>
                        </p>
                        <button
                          type="button"
                          onClick={() => onOpenBookingModal('room')}
                          className="min-h-[36px] px-3 rounded-lg bg-surface-container-high border border-outline-variant text-xs font-medium text-secondary hover:border-primary transition-colors whitespace-nowrap self-start sm:self-auto"
                        >
                          {t.requestStaffAction}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

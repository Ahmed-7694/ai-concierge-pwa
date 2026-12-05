import React, { useState } from 'react';
import { Check, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { getBookingTypeLabel, getStatusLabel, UI_STRINGS } from '../data/uiStrings';
import {
  GuestRequest,
  Language,
  RequestStatus,
  RoyalOasisChatbotData,
  ServiceCategoryType,
} from '../types/resort';

interface AdminViewProps {
  lang: Language;
  kb: RoyalOasisChatbotData;
  requests: GuestRequest[];
  onUpdateRequest: (id: string, updates: { status?: RequestStatus; staffNote?: string }) => void;
  onDeleteRequest: (id: string) => void;
  onSaveKb: (updatedKb: RoyalOasisChatbotData) => void;
  onResetKb: () => void;
}

type KbSection =
  | 'accommodations'
  | 'packages'
  | 'diningAndServices'
  | 'faq'
  | 'quickReplies'
  | 'policy';

export const AdminView: React.FC<AdminViewProps> = ({
  lang,
  kb,
  requests,
  onUpdateRequest,
  onDeleteRequest,
  onSaveKb,
  onResetKb,
}) => {
  const t = UI_STRINGS[lang];
  const [adminTab, setAdminTab] = useState<'requests' | 'kb'>('requests');
  const [statusFilter, setStatusFilter] = useState<'all' | RequestStatus>('all');
  const [staffNotesDraft, setStaffNotesDraft] = useState<Record<string, string>>({});

  const [kbSection, setKbSection] = useState<KbSection>('faq');
  const [savedToast, setSavedToast] = useState(false);

  const notifySaved = () => {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const filteredRequests =
    statusFilter === 'all' ? requests : requests.filter((r) => r.status === statusFilter);

  const resolveRequestSummary = (req: GuestRequest): string => {
    const parts: string[] = [];
    if (req.accommodationId) {
      const found = kb.accommodations.find((a) => a.id === req.accommodationId);
      parts.push(found ? found.title[lang] : req.accommodationId);
    }
    if (req.packageId) {
      const found = kb.packages.find((p) => p.id === req.packageId);
      parts.push(found ? found.title[lang] : req.packageId);
    }
    if (req.venueId) {
      const found = kb.diningAndServices.find((d) => d.id === req.venueId);
      parts.push(found ? found.name[lang] : req.venueId);
    }
    if (req.checkIn) parts.push(`${req.checkIn}${req.checkOut ? ` → ${req.checkOut}` : ''}`);
    if (req.date) parts.push(`${req.date}${req.time ? ` ${req.time}` : ''}`);
    if (req.treatment) parts.push(req.treatment);
    if (req.durationHours) {
      parts.push(`${req.durationHours}h (${req.needsCoach ? t.coachYes : t.coachNo})`);
    }
    if (req.guests !== undefined) parts.push(`${t.fieldGuests}: ${req.guests}`);
    return parts.join(' · ');
  };

  const handleAddKbEntry = () => {
    const next = JSON.parse(JSON.stringify(kb)) as RoyalOasisChatbotData;
    const stamp = Date.now().toString().slice(-4);
    if (kbSection === 'accommodations') {
      next.accommodations.unshift({
        id: `acc-${stamp}`,
        synonyms: { ar: ['غرفة جديدة'], en: ['new room'] },
        type: { ar: 'جناح جديد', en: 'New Suite' },
        title: { ar: 'وحدة إقامة جديدة', en: 'New Accommodation' },
        indicativePricePerNight: 250,
        areaSqm: 55,
        maxGuests: 2,
        image: null,
        features: { ar: ['إطلالة على الواحة'], en: ['Oasis view'] },
      });
    } else if (kbSection === 'packages') {
      next.packages.unshift({
        id: `pkg-${stamp}`,
        synonyms: { ar: ['باقة جديدة'], en: ['new package'] },
        title: { ar: 'باقة إقامة جديدة', en: 'New Resort Package' },
        indicativePrice: 500,
        priceNote: null,
        roomType: null,
        durationNights: 2,
        image: null,
        details: { ar: ['إقامة ليلتين'], en: ['2-night stay'] },
      });
    } else if (kbSection === 'diningAndServices') {
      next.diningAndServices.unshift({
        id: `svc-${stamp}`,
        category: 'dining',
        synonyms: { ar: ['مطعم جديد'], en: ['new venue'] },
        name: { ar: 'مرفق جديد', en: 'New Resort Venue' },
        hours: { open: '09:00', close: '22:00', crossesMidnight: false },
        hoursDisplay: { ar: '09:00 ص – 10:00 م', en: '09:00 AM – 10:00 PM' },
        details: { ar: 'تفاصيل الخدمة بالمنتجع.', en: 'Resort service details.' },
      });
    } else if (kbSection === 'faq') {
      next.faq.unshift({
        id: `faq-${stamp}`,
        keywords: { ar: ['موضوع جديد'], en: ['new topic'] },
        answer: { ar: null, en: null },
      });
    } else if (kbSection === 'quickReplies') {
      next.quickReplies.unshift({
        id: `qr-${stamp}`,
        ar: 'استفسار سريع جديد',
        en: 'New quick inquiry',
      });
    }
    onSaveKb(next);
    notifySaved();
  };

  return (
    <section aria-label={t.adminTitle} className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-xl sm:text-2xl font-semibold text-on-surface">
            {t.adminTitle}
          </h2>
          <p className="text-xs text-on-surface-variant mt-0.5">{t.adminSubtitle}</p>
        </div>

        {savedToast && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>{t.adminSavedBanner}</span>
          </span>
        )}
      </div>

      {/* Main Admin Tabs */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-surface-container border border-outline">
        <button
          type="button"
          onClick={() => setAdminTab('requests')}
          className={`flex-1 min-h-[40px] px-3 rounded-lg text-xs font-medium transition-colors ${
            adminTab === 'requests'
              ? 'bg-primary text-on-primary font-semibold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          {t.adminTabRequests} ({requests.length})
        </button>
        <button
          type="button"
          onClick={() => setAdminTab('kb')}
          className={`flex-1 min-h-[40px] px-3 rounded-lg text-xs font-medium transition-colors ${
            adminTab === 'kb'
              ? 'bg-primary text-on-primary font-semibold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          {t.adminTabKb}
        </button>
      </div>

      {adminTab === 'requests' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              ['all', 'pending_staff_review', 'in_progress', 'handled_by_staff'] as const
            ).map((statusKey) => (
              <button
                key={statusKey}
                type="button"
                onClick={() => setStatusFilter(statusKey)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${
                  statusFilter === statusKey
                    ? 'bg-surface-container-high border-primary text-secondary'
                    : 'bg-surface-container border-outline text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {statusKey === 'all' ? t.adminFilterAll : getStatusLabel(statusKey, lang)}
              </button>
            ))}
          </div>

          {filteredRequests.length === 0 ? (
            <div className="rounded-2xl bg-surface-container border border-outline p-6 text-center text-sm text-on-surface-variant">
              {t.noRequests}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRequests.map((req) => {
                const draftValue = staffNotesDraft[req.id] ?? req.staffNote ?? '';
                return (
                  <article
                    key={req.id}
                    className="rounded-2xl bg-surface-container border border-outline p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs text-on-surface-variant">
                        <span className="font-mono text-secondary font-medium">
                          {req.referenceCode}
                        </span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="text-on-surface font-medium">{req.guestName}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span dir="ltr" className="tabular-nums">{req.phone}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label="Request status"
                          value={req.status}
                          onChange={(e) =>
                            onUpdateRequest(req.id, {
                              status: e.target.value as RequestStatus,
                            })
                          }
                          className="min-h-[36px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
                        >
                          <option value="pending_staff_review">
                            {getStatusLabel('pending_staff_review', lang)}
                          </option>
                          <option value="in_progress">
                            {getStatusLabel('in_progress', lang)}
                          </option>
                          <option value="handled_by_staff">
                            {getStatusLabel('handled_by_staff', lang)}
                          </option>
                        </select>

                        <button
                          type="button"
                          onClick={() => onDeleteRequest(req.id)}
                          aria-label={t.adminRemove}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface-container-low border border-outline text-error hover:bg-surface-container-high transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="text-xs space-y-1">
                      <p className="font-medium text-on-surface">
                        {getBookingTypeLabel(req.requestType, lang)}
                      </p>
                      <p className="text-on-surface-variant tabular-nums">
                        {resolveRequestSummary(req)}
                      </p>
                      {req.notes && <p className="text-on-surface/85">{req.notes}</p>}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={draftValue}
                        onChange={(e) =>
                          setStaffNotesDraft((prev) => ({
                            ...prev,
                            [req.id]: e.target.value,
                          }))
                        }
                        placeholder={t.adminStaffNotePlaceholder}
                        className="flex-1 min-h-[38px] rounded-xl bg-surface-container-low border border-outline px-3 text-xs text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateRequest(req.id, { staffNote: draftValue });
                          notifySaved();
                        }}
                        className="min-h-[38px] px-3.5 rounded-xl bg-surface-container-high border border-outline-variant text-xs font-medium text-secondary hover:border-primary transition-colors"
                      >
                        {t.adminSaveNote}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <select
              aria-label={t.adminSectionLabel}
              value={kbSection}
              onChange={(e) => setKbSection(e.target.value as KbSection)}
              className="min-h-[40px] rounded-xl bg-surface-container border border-outline px-3 text-xs font-medium text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="faq">{t.tabFaq}</option>
              <option value="accommodations">{t.tabAccommodations}</option>
              <option value="packages">{t.tabPackages}</option>
              <option value="diningAndServices">{t.tabFacilities}</option>
              <option value="quickReplies">{t.quickRepliesTitle}</option>
              <option value="policy">{t.adminSectionPolicy}</option>
            </select>

            <div className="flex items-center gap-2">
              {kbSection !== 'policy' && (
                <button
                  type="button"
                  onClick={handleAddKbEntry}
                  className="min-h-[40px] px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.adminAddItem}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onResetKb();
                  notifySaved();
                }}
                className="min-h-[40px] px-3 rounded-xl bg-surface-container border border-outline text-xs font-medium text-on-surface-variant hover:text-on-surface inline-flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.adminRestoreDefault}</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {kbSection === 'accommodations' &&
              kb.accommodations.map((item, idx) => (
                <AccommodationEditorCard
                  key={item.id}
                  lang={lang}
                  item={item}
                  onSave={(updated) => {
                    const next = JSON.parse(JSON.stringify(kb)) as RoyalOasisChatbotData;
                    next.accommodations[idx] = updated;
                    onSaveKb(next);
                    notifySaved();
                  }}
                  onDelete={() => {
                    const next = JSON.parse(JSON.stringify(kb)) as RoyalOasisChatbotData;
                    next.accommodations.splice(idx, 1);
                    onSaveKb(next);
                    notifySaved();
                  }}
                />
              ))}

            {kbSection === 'packages' &&
              kb.packages.map((item, idx) => (
                <PackageEditorCard
                  key={item.id}
                  lang={lang}
                  item={item}
                  onSave={(updated) => {
                    const next = JSON.parse(JSON.stringify(kb)) as RoyalOasisChatbotData;
                    next.packages[idx] = updated;
                    onSaveKb(next);
                    notifySaved();
                  }}
                  onDelete={() => {
                    const next = JSON.parse(JSON.stringify(kb)) as RoyalOasisChatbotData;
                    next.packages.splice(idx, 1);
                    onSaveKb(next);
                    notifySaved();
                  }}
                />
              ))}

            {kbSection === 'diningAndServices' &&
              kb.diningAndServices.map((item, idx) => (
                <ServiceEditorCard
                  key={item.id}
                  lang={lang}
                  item={item}
                  onSave={(updated) => {
                    const next = JSON.parse(JSON.stringify(kb)) as RoyalOasisChatbotData;
                    next.diningAndServices[idx] = updated;
                    onSaveKb(next);
                    notifySaved();
                  }}
                  onDelete={() => {
                    const next = JSON.parse(JSON.stringify(kb)) as RoyalOasisChatbotData;
                    next.diningAndServices.splice(idx, 1);
                    onSaveKb(next);
                    notifySaved();
                  }}
                />
              ))}

            {kbSection === 'faq' &&
              kb.faq.map((item, idx) => (
                <FaqEditorCard
                  key={item.id}
                  lang={lang}
                  item={item}
                  onSave={(updated) => {
                    const next = JSON.parse(JSON.stringify(kb)) as RoyalOasisChatbotData;
                    next.faq[idx] = updated;
                    onSaveKb(next);
                    notifySaved();
                  }}
                  onDelete={() => {
                    const next = JSON.parse(JSON.stringify(kb)) as RoyalOasisChatbotData;
                    next.faq.splice(idx, 1);
                    onSaveKb(next);
                    notifySaved();
                  }}
                />
              ))}

            {kbSection === 'quickReplies' &&
              kb.quickReplies.map((item, idx) => (
                <QuickReplyEditorCard
                  key={item.id}
                  lang={lang}
                  item={item}
                  onSave={(updated) => {
                    const next = JSON.parse(JSON.stringify(kb)) as RoyalOasisChatbotData;
                    next.quickReplies[idx] = updated;
                    onSaveKb(next);
                    notifySaved();
                  }}
                  onDelete={() => {
                    const next = JSON.parse(JSON.stringify(kb)) as RoyalOasisChatbotData;
                    next.quickReplies.splice(idx, 1);
                    onSaveKb(next);
                    notifySaved();
                  }}
                />
              ))}

            {kbSection === 'policy' && (
              <PolicyEditorCard
                lang={lang}
                kb={kb}
                onSave={(updatedKb) => {
                  onSaveKb(updatedKb);
                  notifySaved();
                }}
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
};

const AccommodationEditorCard: React.FC<{
  lang: Language;
  item: RoyalOasisChatbotData['accommodations'][number];
  onSave: (item: RoyalOasisChatbotData['accommodations'][number]) => void;
  onDelete: () => void;
}> = ({ lang, item, onSave, onDelete }) => {
  const t = UI_STRINGS[lang];
  const [titleAr, setTitleAr] = useState(item.title.ar);
  const [titleEn, setTitleEn] = useState(item.title.en);
  const [price, setPrice] = useState(item.indicativePricePerNight);

  return (
    <div className="rounded-2xl bg-surface-container border border-outline p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-headline text-base font-semibold text-on-surface truncate">
          {lang === 'ar' ? titleAr : titleEn}
        </span>
        <button
          type="button"
          onClick={onDelete}
          aria-label={t.adminRemove}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface-container-low border border-outline text-error hover:bg-surface-container-high"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditTitleAr}</label>
          <input
            type="text"
            dir="rtl"
            value={titleAr}
            onChange={(e) => setTitleAr(e.target.value)}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditTitleEn}</label>
          <input
            type="text"
            dir="ltr"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditPrice}</label>
          <input
            type="number"
            min={0}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value) || 0)}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface tabular-nums focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() =>
            onSave({
              ...item,
              title: { ar: titleAr, en: titleEn },
              indicativePricePerNight: price,
            })
          }
          className="min-h-[38px] px-4 rounded-xl bg-surface-container-high border border-outline-variant text-xs font-medium text-secondary hover:border-primary"
        >
          {t.adminSaveChanges}
        </button>
      </div>
    </div>
  );
};

const PackageEditorCard: React.FC<{
  lang: Language;
  item: RoyalOasisChatbotData['packages'][number];
  onSave: (item: RoyalOasisChatbotData['packages'][number]) => void;
  onDelete: () => void;
}> = ({ lang, item, onSave, onDelete }) => {
  const t = UI_STRINGS[lang];
  const [titleAr, setTitleAr] = useState(item.title.ar);
  const [titleEn, setTitleEn] = useState(item.title.en);
  const [price, setPrice] = useState(item.indicativePrice);
  const [priceNote, setPriceNote] = useState(item.priceNote ?? '');

  return (
    <div className="rounded-2xl bg-surface-container border border-outline p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-headline text-base font-semibold text-on-surface truncate">
          {lang === 'ar' ? titleAr : titleEn}
        </span>
        <button
          type="button"
          onClick={onDelete}
          aria-label={t.adminRemove}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface-container-low border border-outline text-error hover:bg-surface-container-high"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditTitleAr}</label>
          <input
            type="text"
            dir="rtl"
            value={titleAr}
            onChange={(e) => setTitleAr(e.target.value)}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditTitleEn}</label>
          <input
            type="text"
            dir="ltr"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditPrice}</label>
          <input
            type="number"
            min={0}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value) || 0)}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface tabular-nums focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">priceNote</label>
          <input
            type="text"
            value={priceNote}
            onChange={(e) => setPriceNote(e.target.value)}
            placeholder={t.adminNullPlaceholder}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() =>
            onSave({
              ...item,
              title: { ar: titleAr, en: titleEn },
              indicativePrice: price,
              priceNote: priceNote.trim() ? priceNote.trim() : null,
            })
          }
          className="min-h-[38px] px-4 rounded-xl bg-surface-container-high border border-outline-variant text-xs font-medium text-secondary hover:border-primary"
        >
          {t.adminSaveChanges}
        </button>
      </div>
    </div>
  );
};

const ServiceEditorCard: React.FC<{
  lang: Language;
  item: RoyalOasisChatbotData['diningAndServices'][number];
  onSave: (item: RoyalOasisChatbotData['diningAndServices'][number]) => void;
  onDelete: () => void;
}> = ({ lang, item, onSave, onDelete }) => {
  const t = UI_STRINGS[lang];
  const [nameAr, setNameAr] = useState(item.name.ar);
  const [nameEn, setNameEn] = useState(item.name.en);
  const [hoursAr, setHoursAr] = useState(item.hoursDisplay.ar);
  const [hoursEn, setHoursEn] = useState(item.hoursDisplay.en);
  const [detailsAr, setDetailsAr] = useState(item.details.ar);
  const [detailsEn, setDetailsEn] = useState(item.details.en);
  const [category, setCategory] = useState<ServiceCategoryType>(item.category);

  return (
    <div className="rounded-2xl bg-surface-container border border-outline p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-headline text-base font-semibold text-on-surface truncate">
          {lang === 'ar' ? nameAr : nameEn}
        </span>
        <div className="flex items-center gap-2">
          <select
            aria-label="Service category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ServiceCategoryType)}
            className="min-h-[34px] rounded-lg bg-surface-container-low border border-outline px-2 text-xs text-secondary"
          >
            <option value="dining">{t.filterDining}</option>
            <option value="wellness">{t.filterWellness}</option>
            <option value="recreation">{t.filterRecreation}</option>
          </select>
          <button
            type="button"
            onClick={onDelete}
            aria-label={t.adminRemove}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface-container-low border border-outline text-error hover:bg-surface-container-high"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditTitleAr}</label>
          <input
            type="text"
            dir="rtl"
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditTitleEn}</label>
          <input
            type="text"
            dir="ltr"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditHoursAr}</label>
          <input
            type="text"
            dir="rtl"
            value={hoursAr}
            onChange={(e) => setHoursAr(e.target.value)}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditHoursEn}</label>
          <input
            type="text"
            dir="ltr"
            value={hoursEn}
            onChange={(e) => setHoursEn(e.target.value)}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditDescAr}</label>
          <textarea
            rows={2}
            dir="rtl"
            value={detailsAr}
            onChange={(e) => setDetailsAr(e.target.value)}
            className="w-full rounded-lg bg-surface-container-low border border-outline p-2 text-xs text-on-surface resize-none focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditDescEn}</label>
          <textarea
            rows={2}
            dir="ltr"
            value={detailsEn}
            onChange={(e) => setDetailsEn(e.target.value)}
            className="w-full rounded-lg bg-surface-container-low border border-outline p-2 text-xs text-on-surface resize-none focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() =>
            onSave({
              ...item,
              category,
              name: { ar: nameAr, en: nameEn },
              hoursDisplay: { ar: hoursAr, en: hoursEn },
              details: { ar: detailsAr, en: detailsEn },
            })
          }
          className="min-h-[38px] px-4 rounded-xl bg-surface-container-high border border-outline-variant text-xs font-medium text-secondary hover:border-primary"
        >
          {t.adminSaveChanges}
        </button>
      </div>
    </div>
  );
};

const FaqEditorCard: React.FC<{
  lang: Language;
  item: RoyalOasisChatbotData['faq'][number];
  onSave: (item: RoyalOasisChatbotData['faq'][number]) => void;
  onDelete: () => void;
}> = ({ lang, item, onSave, onDelete }) => {
  const t = UI_STRINGS[lang];
  const [kwAr, setKwAr] = useState(item.keywords.ar.join(', '));
  const [kwEn, setKwEn] = useState(item.keywords.en.join(', '));
  const [ansAr, setAnsAr] = useState(item.answer.ar ?? '');
  const [ansEn, setAnsEn] = useState(item.answer.en ?? '');

  return (
    <div className="rounded-2xl bg-surface-container border border-outline p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-headline text-base font-semibold text-on-surface truncate">
          {item.keywords[lang].slice(0, 3).join(' · ')}
        </span>
        <button
          type="button"
          onClick={onDelete}
          aria-label={t.adminRemove}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface-container-low border border-outline text-error hover:bg-surface-container-high"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditTitleAr}</label>
          <input
            type="text"
            dir="rtl"
            value={kwAr}
            onChange={(e) => setKwAr(e.target.value)}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditTitleEn}</label>
          <input
            type="text"
            dir="ltr"
            value={kwEn}
            onChange={(e) => setKwEn(e.target.value)}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditDescAr}</label>
          <textarea
            rows={2}
            dir="rtl"
            value={ansAr}
            onChange={(e) => setAnsAr(e.target.value)}
            placeholder={t.adminNullPlaceholder}
            className="w-full rounded-lg bg-surface-container-low border border-outline p-2 text-xs text-on-surface placeholder:text-on-surface-variant/50 resize-none focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditDescEn}</label>
          <textarea
            rows={2}
            dir="ltr"
            value={ansEn}
            onChange={(e) => setAnsEn(e.target.value)}
            placeholder={t.adminNullPlaceholder}
            className="w-full rounded-lg bg-surface-container-low border border-outline p-2 text-xs text-on-surface placeholder:text-on-surface-variant/50 resize-none focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() =>
            onSave({
              ...item,
              keywords: {
                ar: kwAr.split(',').map((s) => s.trim()).filter(Boolean),
                en: kwEn.split(',').map((s) => s.trim()).filter(Boolean),
              },
              answer: {
                ar: ansAr.trim() ? ansAr.trim() : null,
                en: ansEn.trim() ? ansEn.trim() : null,
              },
            })
          }
          className="min-h-[38px] px-4 rounded-xl bg-surface-container-high border border-outline-variant text-xs font-medium text-secondary hover:border-primary"
        >
          {t.adminSaveChanges}
        </button>
      </div>
    </div>
  );
};

const QuickReplyEditorCard: React.FC<{
  lang: Language;
  item: RoyalOasisChatbotData['quickReplies'][number];
  onSave: (item: RoyalOasisChatbotData['quickReplies'][number]) => void;
  onDelete: () => void;
}> = ({ lang, item, onSave, onDelete }) => {
  const t = UI_STRINGS[lang];
  const [arText, setArText] = useState(item.ar);
  const [enText, setEnText] = useState(item.en);

  return (
    <div className="rounded-2xl bg-surface-container border border-outline p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-headline text-base font-semibold text-on-surface truncate">
          {lang === 'ar' ? arText : enText}
        </span>
        <button
          type="button"
          onClick={onDelete}
          aria-label={t.adminRemove}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface-container-low border border-outline text-error hover:bg-surface-container-high"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditTitleAr}</label>
          <input
            type="text"
            dir="rtl"
            value={arText}
            onChange={(e) => setArText(e.target.value)}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEditTitleEn}</label>
          <input
            type="text"
            dir="ltr"
            value={enText}
            onChange={(e) => setEnText(e.target.value)}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onSave({ ...item, ar: arText, en: enText })}
          className="min-h-[38px] px-4 rounded-xl bg-surface-container-high border border-outline-variant text-xs font-medium text-secondary hover:border-primary"
        >
          {t.adminSaveChanges}
        </button>
      </div>
    </div>
  );
};

const PolicyEditorCard: React.FC<{
  lang: Language;
  kb: RoyalOasisChatbotData;
  onSave: (updated: RoyalOasisChatbotData) => void;
}> = ({ lang, kb, onSave }) => {
  const t = UI_STRINGS[lang];
  const [taxes, setTaxes] = useState<'null' | 'true' | 'false'>(
    kb.resort.taxesIncluded === null ? 'null' : kb.resort.taxesIncluded ? 'true' : 'false'
  );
  const [phone, setPhone] = useState(kb.botPolicy.escalation.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(kb.botPolicy.escalation.whatsapp ?? '');
  const [email, setEmail] = useState(kb.botPolicy.escalation.email ?? '');
  const [hours, setHours] = useState(kb.botPolicy.escalation.hours ?? '');

  return (
    <div className="rounded-2xl bg-surface-container border border-outline p-4 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminTaxesStatus}</label>
          <select
            value={taxes}
            onChange={(e) => setTaxes(e.target.value as 'null' | 'true' | 'false')}
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="null">{t.taxesUnknown}</option>
            <option value="true">{t.taxesIncludedTrue}</option>
            <option value="false">{t.taxesIncludedFalse}</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEscalationPhone}</label>
          <input
            type="text"
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="null"
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEscalationWhatsapp}</label>
          <input
            type="text"
            dir="ltr"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="null"
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEscalationEmail}</label>
          <input
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="null"
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[11px] text-on-surface-variant mb-1">{t.adminEscalationHours}</label>
          <input
            type="text"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            placeholder="null"
            className="w-full min-h-[38px] rounded-lg bg-surface-container-low border border-outline px-2.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            const next = JSON.parse(JSON.stringify(kb)) as RoyalOasisChatbotData;
            next.resort.taxesIncluded = taxes === 'null' ? null : taxes === 'true';
            next.botPolicy.escalation = {
              phone: phone.trim() || null,
              whatsapp: whatsapp.trim() || null,
              email: email.trim() || null,
              hours: hours.trim() || null,
            };
            onSave(next);
          }}
          className="min-h-[38px] px-4 rounded-xl bg-surface-container-high border border-outline-variant text-xs font-medium text-secondary hover:border-primary"
        >
          {t.adminSaveChanges}
        </button>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import { getBookingTypeLabel, UI_STRINGS } from '../data/uiStrings';
import {
  BookingRequestType,
  GuestRequest,
  Language,
  RoyalOasisChatbotData,
} from '../types/resort';

interface ServiceRequestModalProps {
  lang: Language;
  isOpen: boolean;
  initialType: BookingRequestType;
  initialItemId?: string;
  kb: RoyalOasisChatbotData;
  onClose: () => void;
  onSubmit: (
    payload: Omit<GuestRequest, 'id' | 'referenceCode' | 'createdAt' | 'status'>
  ) => GuestRequest;
  onViewRequests: () => void;
}

export const ServiceRequestModal: React.FC<ServiceRequestModalProps> = ({
  lang,
  isOpen,
  initialType,
  initialItemId,
  kb,
  onClose,
  onSubmit,
  onViewRequests,
}) => {
  const t = UI_STRINGS[lang];
  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowStr = tomorrowDate.toISOString().split('T')[0];

  const supportedTypes = kb.bookingFlow.supportedRequests;

  const [requestType, setRequestType] = useState<BookingRequestType>(initialType);
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [guests, setGuests] = useState(2);
  const [checkIn, setCheckIn] = useState(todayStr);
  const [checkOut, setCheckOut] = useState(tomorrowStr);
  const [accommodationId, setAccommodationId] = useState(kb.accommodations[0]?.id ?? '');
  const [packageId, setPackageId] = useState(kb.packages[0]?.id ?? '');
  const [date, setDate] = useState(todayStr);
  const [time, setTime] = useState('19:00');
  const [treatment, setTreatment] = useState('');
  const [durationHours, setDurationHours] = useState(1);
  const [needsCoach, setNeedsCoach] = useState(false);
  const [venueId, setVenueId] = useState('');
  const [notes, setNotes] = useState('');
  const [savedRecord, setSavedRecord] = useState<GuestRequest | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setRequestType(initialType);
    setSavedRecord(null);

    if (initialType === 'room') {
      setAccommodationId(
        initialItemId && kb.accommodations.some((a) => a.id === initialItemId)
          ? initialItemId
          : (kb.accommodations[0]?.id ?? '')
      );
    } else if (initialType === 'package') {
      setPackageId(
        initialItemId && kb.packages.some((p) => p.id === initialItemId)
          ? initialItemId
          : (kb.packages[0]?.id ?? '')
      );
    } else if (initialType === 'dining') {
      const diningList = kb.diningAndServices.filter((d) => d.category === 'dining');
      setVenueId(
        initialItemId && diningList.some((d) => d.id === initialItemId)
          ? initialItemId
          : (diningList[0]?.id ?? '')
      );
    }
  }, [isOpen, initialType, initialItemId, kb.accommodations, kb.packages, kb.diningAndServices]);

  if (!isOpen) return null;

  const required = kb.bookingFlow.requiredFields[requestType] ?? [];
  const hasField = (field: string) => required.includes(field);
  const diningVenues = kb.diningAndServices.filter((d) => d.category === 'dining');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const record = onSubmit({
      requestType,
      guestName: guestName.trim(),
      phone: phone.trim(),
      ...(hasField('guests') ? { guests } : {}),
      ...(hasField('checkIn') ? { checkIn } : {}),
      ...(hasField('checkOut') ? { checkOut } : {}),
      ...(hasField('accommodationId') ? { accommodationId } : {}),
      ...(hasField('packageId') ? { packageId } : {}),
      ...(hasField('date') ? { date } : {}),
      ...(hasField('time') ? { time } : {}),
      ...(hasField('treatment') ? { treatment: treatment.trim() } : {}),
      ...(hasField('durationHours') ? { durationHours } : {}),
      ...(hasField('needsCoach') ? { needsCoach } : {}),
      ...(requestType === 'dining' && venueId ? { venueId } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      language: lang,
    });
    setSavedRecord(record);
  };

  const getItemDisplayName = (req: GuestRequest): string | null => {
    if (req.requestType === 'room' && req.accommodationId) {
      return kb.accommodations.find((a) => a.id === req.accommodationId)?.title[lang] ?? req.accommodationId;
    }
    if (req.requestType === 'package' && req.packageId) {
      return kb.packages.find((p) => p.id === req.packageId)?.title[lang] ?? req.packageId;
    }
    if (req.requestType === 'dining' && req.venueId) {
      return kb.diningAndServices.find((d) => d.id === req.venueId)?.name[lang] ?? req.venueId;
    }
    if (req.requestType === 'spa' && req.treatment) {
      return req.treatment;
    }
    return null;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-surface-container border border-outline-variant shadow-2xl overflow-hidden">
        <div className="sm:hidden w-10 h-1.5 bg-outline-variant rounded-full mx-auto mt-3 shrink-0" />

        <div className="px-5 pt-4 pb-3 border-b border-outline flex items-start justify-between gap-3 shrink-0">
          <div>
            <h2 id="service-modal-title" className="font-headline text-xl font-semibold text-on-surface">
              {t.modalTitle}
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">{t.modalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-high border border-outline text-on-surface-variant hover:text-on-surface transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {savedRecord ? (
          <div className="p-6 space-y-5 overflow-y-auto">
            <div className="flex flex-col items-center text-center py-3">
              <div className="w-12 h-12 rounded-full bg-primary-container border border-primary/40 flex items-center justify-center mb-3">
                <CheckCircle2 className="w-6 h-6 text-secondary" aria-hidden="true" />
              </div>
              <h3 className="font-headline text-xl font-semibold text-on-surface">
                {t.requestLoggedTitle}
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant max-w-sm leading-relaxed">
                {kb.bookingFlow.confirmationMessage[lang]}
              </p>
              <p className="mt-2 text-xs text-on-surface-variant">
                {t.referenceCodeLabel}:{' '}
                <span className="font-mono font-semibold text-secondary">
                  {savedRecord.referenceCode}
                </span>
              </p>
            </div>

            <div className="rounded-xl bg-surface-container-low border border-outline p-4 space-y-2 text-xs text-on-surface-variant">
              <div className="flex justify-between gap-2">
                <span>{t.fieldRequestType}</span>
                <span className="text-on-surface font-medium">
                  {getBookingTypeLabel(savedRecord.requestType, lang)}
                </span>
              </div>
              {getItemDisplayName(savedRecord) && (
                <div className="flex justify-between gap-2">
                  <span>{kb.resort.name[lang]}</span>
                  <span className="text-on-surface font-medium">
                    {getItemDisplayName(savedRecord)}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span>{t.fieldGuestName}</span>
                <span className="text-on-surface font-medium">{savedRecord.guestName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>{t.fieldPhone}</span>
                <span dir="ltr" className="text-on-surface font-medium tabular-nums">
                  {savedRecord.phone}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewRequests();
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-surface-container-high border border-outline-variant text-on-surface text-sm font-medium hover:border-primary transition-colors"
              >
                {t.viewMyRequests}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                {t.done}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
            <div className="rounded-xl bg-surface-container-low border border-outline p-3 flex items-start gap-2.5 text-xs text-on-surface-variant leading-relaxed">
              <Info className="w-4 h-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
              <p>{t.modalPolicyBanner}</p>
            </div>

            {/* Request Type from bookingFlow.supportedRequests */}
            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                {t.fieldRequestType}
              </label>
              <select
                value={requestType}
                onChange={(e) => setRequestType(e.target.value as BookingRequestType)}
                className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline px-3 text-sm text-on-surface focus:border-primary focus:outline-none"
              >
                {supportedTypes.map((typeKey) => (
                  <option key={typeKey} value={typeKey}>
                    {getBookingTypeLabel(typeKey, lang)}
                  </option>
                ))}
              </select>
            </div>

            {/* Guest Name & Phone (required across all bookingFlow request types) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {hasField('guestName') && (
                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                    {t.fieldGuestName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder={t.fieldGuestNamePlaceholder}
                    className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline px-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none"
                  />
                </div>
              )}

              {hasField('phone') && (
                <div>
                  <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                    {t.fieldPhone} *
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t.fieldPhonePlaceholder}
                    className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline px-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Room: accommodationId + checkIn + checkOut */}
            {hasField('accommodationId') && (
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                  {t.fieldAccommodation} *
                </label>
                <select
                  required
                  value={accommodationId}
                  onChange={(e) => setAccommodationId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline px-3 text-sm text-on-surface focus:border-primary focus:outline-none"
                >
                  {kb.accommodations.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.title[lang]} — {acc.indicativePricePerNight} {kb.resort.currency} {t.perNight} ({t.indicativePriceLabel})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Package: packageId */}
            {hasField('packageId') && (
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                  {t.fieldPackage} *
                </label>
                <select
                  required
                  value={packageId}
                  onChange={(e) => setPackageId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline px-3 text-sm text-on-surface focus:border-primary focus:outline-none"
                >
                  {kb.packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.title[lang]} — {pkg.indicativePrice} {kb.resort.currency} ({t.indicativePriceLabel})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Dining Venue (optional selector from diningAndServices) */}
            {requestType === 'dining' && diningVenues.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                  {t.fieldDiningVenue}
                </label>
                <select
                  value={venueId}
                  onChange={(e) => setVenueId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline px-3 text-sm text-on-surface focus:border-primary focus:outline-none"
                >
                  {diningVenues.map((venue) => (
                    <option key={venue.id} value={venue.id}>
                      {venue.name[lang]} ({venue.hoursDisplay[lang]})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* CheckIn / CheckOut */}
            {(hasField('checkIn') || hasField('checkOut')) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {hasField('checkIn') && (
                  <div>
                    <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                      {t.fieldCheckIn} *
                    </label>
                    <input
                      type="date"
                      required
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline px-3 text-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
                    />
                  </div>
                )}

                {hasField('checkOut') && (
                  <div>
                    <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                      {t.fieldCheckOut} *
                    </label>
                    <input
                      type="date"
                      required
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline px-3 text-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Date / Time */}
            {(hasField('date') || hasField('time')) && (
              <div className="grid grid-cols-2 gap-3.5">
                {hasField('date') && (
                  <div>
                    <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                      {t.fieldDate} *
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline px-3 text-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
                    />
                  </div>
                )}

                {hasField('time') && (
                  <div>
                    <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                      {t.fieldTime} *
                    </label>
                    <input
                      type="time"
                      required
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline px-3 text-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Spa: treatment */}
            {hasField('treatment') && (
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                  {t.fieldTreatment} *
                </label>
                <input
                  type="text"
                  required
                  value={treatment}
                  onChange={(e) => setTreatment(e.target.value)}
                  placeholder={t.fieldTreatmentPlaceholder}
                  className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline px-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none"
                />
              </div>
            )}

            {/* Padel: durationHours & needsCoach */}
            {(hasField('durationHours') || hasField('needsCoach')) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {hasField('durationHours') && (
                  <div>
                    <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                      {t.fieldDurationHours} *
                    </label>
                    <select
                      required
                      value={durationHours}
                      onChange={(e) => setDurationHours(Number(e.target.value))}
                      className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline px-3 text-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
                    >
                      <option value={1}>1</option>
                      <option value={1.5}>1.5</option>
                      <option value={2}>2</option>
                    </select>
                  </div>
                )}

                {hasField('needsCoach') && (
                  <div>
                    <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                      {t.fieldNeedsCoach} *
                    </label>
                    <select
                      required
                      value={needsCoach ? 'yes' : 'no'}
                      onChange={(e) => setNeedsCoach(e.target.value === 'yes')}
                      className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline px-3 text-sm text-on-surface focus:border-primary focus:outline-none"
                    >
                      <option value="no">{t.coachNo}</option>
                      <option value="yes">{t.coachYes}</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Guests */}
            {hasField('guests') && (
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                  {t.fieldGuests} *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={12}
                  value={guests}
                  onChange={(e) => setGuests(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline px-3 text-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                {t.fieldNotes}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.fieldNotesPlaceholder}
                className="w-full rounded-xl bg-surface-container-low border border-outline p-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none resize-none"
              />
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-5 rounded-xl bg-surface-container-high border border-outline text-on-surface text-sm font-medium hover:border-outline-variant transition-colors"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:opacity-90 active:opacity-80 transition-opacity"
              >
                {t.submitRequest}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

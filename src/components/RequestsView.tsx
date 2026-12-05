import React from 'react';
import { Calendar, CheckCircle2, Clock, Phone, Plus } from 'lucide-react';
import { getBookingTypeLabel, getStatusLabel, UI_STRINGS } from '../data/uiStrings';
import {
  BookingRequestType,
  GuestRequest,
  Language,
  RoyalOasisChatbotData,
} from '../types/resort';

interface RequestsViewProps {
  lang: Language;
  kb: RoyalOasisChatbotData;
  requests: GuestRequest[];
  onOpenNewRequest: (type: BookingRequestType) => void;
}

export const RequestsView: React.FC<RequestsViewProps> = ({
  lang,
  kb,
  requests,
  onOpenNewRequest,
}) => {
  const t = UI_STRINGS[lang];

  const resolveItemLabel = (req: GuestRequest): string | null => {
    if (req.requestType === 'room' && req.accommodationId) {
      return (
        kb.accommodations.find((a) => a.id === req.accommodationId)?.title[lang] ??
        req.accommodationId
      );
    }
    if (req.requestType === 'package' && req.packageId) {
      return kb.packages.find((p) => p.id === req.packageId)?.title[lang] ?? req.packageId;
    }
    if (req.requestType === 'dining' && req.venueId) {
      return (
        kb.diningAndServices.find((d) => d.id === req.venueId)?.name[lang] ?? req.venueId
      );
    }
    if (req.requestType === 'spa' && req.treatment) {
      return req.treatment;
    }
    if (req.requestType === 'padel' && req.durationHours) {
      const coachLabel = req.needsCoach ? t.coachYes : t.coachNo;
      return `${req.durationHours}h · ${coachLabel}`;
    }
    return null;
  };

  return (
    <section aria-label={t.requestsTitle} className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-headline text-xl sm:text-2xl font-semibold text-on-surface">
            {t.requestsTitle}
          </h2>
          <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
            {t.requestsSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenNewRequest('room')}
          className="min-h-[40px] px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.newRequestBtn}</span>
        </button>
      </div>

      {requests.length === 0 ? (
        <div className="rounded-2xl bg-surface-container border border-outline p-8 text-center">
          <p className="text-sm text-on-surface-variant">{t.noRequests}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => {
            const isHandled = req.status === 'handled_by_staff';
            const itemLabel = resolveItemLabel(req);

            return (
              <article
                key={req.id}
                className="rounded-2xl bg-surface-container border border-outline p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                    <span className="font-mono text-secondary font-medium">
                      {req.referenceCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{req.guestName}</span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                      isHandled
                        ? 'text-success'
                        : req.status === 'in_progress'
                          ? 'text-secondary'
                          : 'text-on-surface-variant'
                    }`}
                  >
                    {isHandled ? (
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{getStatusLabel(req.status, lang)}</span>
                  </span>
                </div>

                <div>
                  <h3 className="font-headline text-lg font-semibold text-on-surface">
                    {getBookingTypeLabel(req.requestType, lang)}
                  </h3>
                  {itemLabel && (
                    <p className="text-xs text-secondary mt-0.5">{itemLabel}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-surface-variant tabular-nums">
                  {req.checkIn && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                      {req.checkIn}
                      {req.checkOut ? ` → ${req.checkOut}` : ''}
                    </span>
                  )}
                  {req.date && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                      {req.date}
                      {req.time ? ` · ${req.time}` : ''}
                    </span>
                  )}
                  {req.guests !== undefined && (
                    <span>
                      {t.fieldGuests}: {req.guests}
                    </span>
                  )}
                  <span dir="ltr" className="inline-flex items-center gap-1">
                    <Phone className="w-3 h-3 text-secondary" aria-hidden="true" />
                    {req.phone}
                  </span>
                </div>

                {req.notes && (
                  <p className="text-xs text-on-surface/85 bg-surface-container-low border border-outline rounded-xl px-3 py-2">
                    {req.notes}
                  </p>
                )}

                {req.staffNote && (
                  <div className="text-xs text-secondary bg-primary-container/50 border border-outline-variant rounded-xl px-3 py-2">
                    <span className="font-medium">{t.adminStaffNoteLabel}: </span>
                    <span className="text-on-surface">{req.staffNote}</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

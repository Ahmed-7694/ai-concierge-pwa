import React, { useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { UI_STRINGS } from '../data/uiStrings';
import { Language } from '../types/resort';

interface QrModalProps {
  lang: Language;
  resortName: string;
  isOpen: boolean;
  onClose: () => void;
}

export const QrModal: React.FC<QrModalProps> = ({ lang, resortName, isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const t = UI_STRINGS[lang];

  if (!isOpen) return null;

  const liveUrl = typeof window !== 'undefined' ? window.location.href : '';
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(liveUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleShare = async () => {
    if (!canShare) return;
    try {
      await navigator.share({
        title: resortName,
        text: t.qrSubtitle,
        url: liveUrl,
      });
    } catch {
      // Cancelled by user
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-3xl bg-surface-container border border-outline-variant p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="qr-modal-title" className="font-headline text-xl font-semibold text-on-surface">
              {t.qrTitle}
            </h2>
            <p className="mt-1 text-xs text-on-surface-variant leading-relaxed">
              {t.qrSubtitle}
            </p>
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

        <div className="mt-5 flex flex-col items-center">
          <div className="p-4 rounded-2xl bg-[#F8F6F0] border border-[#D4AF37]/40 shadow-inner">
            <QRCodeSVG
              value={liveUrl}
              size={200}
              bgColor="#F8F6F0"
              fgColor="#0C0D10"
              level="M"
              includeMargin={false}
            />
          </div>

          <p
            dir="ltr"
            className="mt-3 w-full truncate text-center font-mono text-[11px] text-on-surface-variant bg-surface-container-low border border-outline rounded-lg px-3 py-2"
          >
            {liveUrl}
          </p>
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>{t.copiedUrl}</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>{t.copyUrl}</span>
              </>
            )}
          </button>

          {canShare && (
            <button
              type="button"
              onClick={handleShare}
              className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-surface-container-high border border-outline-variant text-on-surface text-sm font-medium hover:border-primary transition-colors"
            >
              <Share2 className="w-4 h-4 text-secondary" aria-hidden="true" />
              <span>{t.shareUrl}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { Square, Volume2, VolumeX } from 'lucide-react';
import { UI_STRINGS } from '../data/uiStrings';
import { Language } from '../types/resort';

interface ConciergeStageProps {
  lang: Language;
  isListening: boolean;
  isSpeaking: boolean;
  isLoading: boolean;
  voiceEnabled: boolean;
  interimTranscript: string;
  speechOutputSupported: boolean;
  onToggleVoiceOutput: () => void;
  onStopSpeaking: () => void;
  onAvatarClick: () => void;
}

const WAVE_BARS = [
  { x: 8, y: 9, h: 6, delay: '0ms', fill: '#D4AF37' },
  { x: 17, y: 6, h: 12, delay: '140ms', fill: '#D4AF37' },
  { x: 26, y: 4, h: 16, delay: '280ms', fill: '#E5C76B' },
  { x: 35, y: 7, h: 10, delay: '420ms', fill: '#D4AF37' },
  { x: 44, y: 3, h: 18, delay: '560ms', fill: '#E5C76B' },
  { x: 53, y: 5, h: 14, delay: '700ms', fill: '#D4AF37' },
  { x: 62, y: 2, h: 20, delay: '840ms', fill: '#E5C76B' },
  { x: 71, y: 2, h: 20, delay: '700ms', fill: '#E5C76B' },
  { x: 80, y: 5, h: 14, delay: '560ms', fill: '#D4AF37' },
  { x: 89, y: 3, h: 18, delay: '420ms', fill: '#E5C76B' },
  { x: 98, y: 7, h: 10, delay: '280ms', fill: '#D4AF37' },
  { x: 107, y: 4, h: 16, delay: '140ms', fill: '#E5C76B' },
  { x: 116, y: 6, h: 12, delay: '70ms', fill: '#D4AF37' },
  { x: 125, y: 9, h: 6, delay: '0ms', fill: '#D4AF37' },
];

export const ConciergeStage: React.FC<ConciergeStageProps> = ({
  lang,
  isListening,
  isSpeaking,
  isLoading,
  voiceEnabled,
  interimTranscript,
  speechOutputSupported,
  onToggleVoiceOutput,
  onStopSpeaking,
  onAvatarClick,
}) => {
  const t = UI_STRINGS[lang];
  const isActive = isListening || isSpeaking || isLoading;

  const statusText = isListening
    ? interimTranscript
      ? `"${interimTranscript}"`
      : t.voiceListening
    : isSpeaking
      ? t.voiceSpeaking
      : isLoading
        ? t.voiceThinking
        : t.voiceReady;

  const barClass = isListening || isSpeaking
    ? 'wave-bar-active'
    : isLoading
      ? 'wave-bar'
      : 'wave-bar-idle';

  return (
    <section
      aria-label="Voice concierge stage"
      className="flex flex-col items-center justify-center pt-1 pb-2 gap-3 relative"
    >
      {speechOutputSupported && (
        <div className="w-full flex flex-wrap items-center justify-end gap-2">
          {isSpeaking && (
            <button
              type="button"
              onClick={onStopSpeaking}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-full bg-primary-container border border-primary/60 text-xs font-medium text-secondary hover:opacity-90 transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Square className="w-3 h-3 fill-current" aria-hidden="true" />
              <span>{t.voiceStopSpeaking}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleVoiceOutput}
            aria-pressed={voiceEnabled}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-full bg-surface-container border border-outline text-xs font-medium text-on-surface-variant hover:text-on-surface hover:border-outline-variant transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {voiceEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-on-surface-variant" aria-hidden="true" />
            )}
            <span>{voiceEnabled ? t.voiceOn : t.voiceMuted}</span>
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onAvatarClick}
        aria-label={isSpeaking ? t.voiceSpeaking : t.micAria}
        className="group relative flex items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary transition-transform active:scale-[0.98]"
      >
        <svg
          width="196"
          height="196"
          viewBox="0 0 210 210"
          fill="none"
          role="img"
          aria-label="Poised Royal Oasis hotel concierge avatar with active gold voice halo"
          className="w-[172px] h-[172px] sm:w-[196px] sm:h-[196px]"
        >
          <defs>
            <radialGradient id="goldHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#D4AF37" stopOpacity={isActive ? '0.34' : '0.2'} />
              <stop offset="55%" stopColor="#D4AF37" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#0C0D10" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E5C76B" />
              <stop offset="50%" stopColor="#D4AF37" />
              <stop offset="100%" stopColor="#8D7521" />
            </linearGradient>
            <linearGradient id="suitGrad" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#1E2028" />
              <stop offset="100%" stopColor="#121419" />
            </linearGradient>
            <clipPath id="avatarClip">
              <circle cx="105" cy="105" r="56" />
            </clipPath>
          </defs>

          <circle cx="105" cy="105" r="100" fill="url(#goldHalo)" />

          <circle
            className="halo-ring"
            cx="105"
            cy="105"
            r="94"
            stroke="#D4AF37"
            strokeWidth={isActive ? '1.1' : '0.75'}
            strokeOpacity={isActive ? '0.38' : '0.22'}
            strokeDasharray="3 5"
          />
          <circle
            className="halo-ring"
            cx="105"
            cy="105"
            r="80"
            stroke="#E5C76B"
            strokeWidth={isActive ? '1.25' : '1'}
            strokeOpacity={isActive ? '0.52' : '0.34'}
            style={{ animationDelay: '400ms' }}
          />
          <circle
            className="halo-ring"
            cx="105"
            cy="105"
            r="68"
            stroke="#D4AF37"
            strokeWidth={isActive ? '1.5' : '1.2'}
            strokeOpacity={isActive ? '0.72' : '0.48'}
            style={{ animationDelay: '800ms' }}
          />

          <circle
            cx="105"
            cy="105"
            r="57"
            fill="#15171D"
            stroke="url(#ringGrad)"
            strokeWidth="1.75"
          />

          <g clipPath="url(#avatarClip)">
            <path
              d="M62 162V106C62 82.2518 81.2518 63 105 63C128.748 63 148 82.2518 148 106V162H62Z"
              fill="#181A22"
            />
            <path
              d="M74 162V108C74 90.8792 87.8792 77 105 77C122.121 77 136 90.8792 136 108V162"
              stroke="#2A261D"
              strokeWidth="1"
            />
            <path
              d="M56 164C58 140 74 129 93 126L105 138L117 126C136 129 152 140 154 164H56Z"
              fill="url(#suitGrad)"
              stroke="#2A261D"
              strokeWidth="1"
            />
            <path
              d="M93 126L105 144L117 126L112 123H98L93 126Z"
              fill="#F8F6F0"
              fillOpacity="0.92"
            />
            <path
              d="M89 127L101 146L95 149L85 131L89 127Z"
              fill="#232630"
              stroke="#D4AF37"
              strokeWidth="0.6"
              strokeOpacity="0.5"
            />
            <path
              d="M121 127L109 146L115 149L125 131L121 127Z"
              fill="#232630"
              stroke="#D4AF37"
              strokeWidth="0.6"
              strokeOpacity="0.5"
            />
            <path
              d="M100 128L105 130.5L110 128V133L105 130.5L100 133V128Z"
              fill="#D4AF37"
            />
            <circle cx="116" cy="140" r="1.6" fill="#E5C76B" />
            <path
              d="M98 117V126C98 128.5 101 130 105 130C109 130 112 128.5 112 126V117H98Z"
              fill="#DFC7A7"
            />
            <path
              d="M89 96C89 85.5 96.2 78 105 78C113.8 78 121 85.5 121 96V102C121 112.5 113.8 120 105 120C96.2 120 89 112.5 89 102V96Z"
              fill="#EBD6BA"
            />
            <path
              d="M88 97C88 83.5 95.5 75 105 75C114.5 75 122 83.5 122 97C120 89.5 115 85 105 85C95 85 90 89.5 88 97Z"
              fill="#1C1915"
            />
            <path
              d="M89 93C92 84 98 81 105 81C112 81 118 84 121 93"
              stroke="#D4AF37"
              strokeWidth="0.65"
              strokeOpacity="0.45"
            />
            <path
              d="M97 97.5C98 96.5 100 96.5 101 97.5"
              stroke="#2A261D"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <path
              d="M109 97.5C110 96.5 112 96.5 113 97.5"
              stroke="#2A261D"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <path
              d="M101.5 108.5C103.5 110 106.5 110 108.5 108.5"
              stroke="#9E7B56"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </button>

      <div className="flex flex-col items-center gap-2">
        <svg width="136" height="24" viewBox="0 0 136 24" fill="none" aria-hidden="true">
          {WAVE_BARS.map((bar) => (
            <rect
              key={bar.x}
              className={barClass}
              x={bar.x}
              y={bar.y}
              width="2.5"
              height={bar.h}
              rx="1.25"
              fill={bar.fill}
              style={{ animationDelay: bar.delay }}
            />
          ))}
        </svg>

        <p
          aria-live="polite"
          className="text-xs font-medium text-secondary tracking-wide text-center px-4"
        >
          {statusText}
        </p>
      </div>
    </section>
  );
};

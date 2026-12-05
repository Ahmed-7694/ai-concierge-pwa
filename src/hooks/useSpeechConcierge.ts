import { useCallback, useEffect, useRef, useState } from 'react';
import { Language } from '../types/resort';

export type SpeechNoticeType =
  | 'unsupported'
  | 'denied'
  | 'no_speech'
  | 'insecure'
  | 'arabic_voice_unavailable'
  | null;

function sanitizeTextForSpeech(text: string, targetLang: Language): string {
  const currencyReplacement = targetLang === 'ar' ? ' دولار ' : ' US dollars ';
  return text
    .replace(/\bUSD\b/gi, currencyReplacement)
    .replace(/[—–•*·→←]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike extends Event {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

export function useSpeechConcierge(
  lang: Language,
  onTranscriptReady: (transcript: string) => void
) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speechNotice, setSpeechNotice] = useState<SpeechNoticeType>(null);
  const [interimTranscript, setInterimTranscript] = useState('');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const listeningTimeoutRef = useRef<number | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const onTranscriptRef = useRef(onTranscriptReady);
  onTranscriptRef.current = onTranscriptReady;

  const speechInputSupported =
    typeof window !== 'undefined' &&
    Boolean((window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition);

  const speechOutputSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const clearListeningTimer = useCallback(() => {
    if (listeningTimeoutRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(listeningTimeoutRef.current);
      listeningTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!speechOutputSupported) return;

    const loadVoices = () => {
      try {
        const list = window.speechSynthesis.getVoices();
        if (list.length > 0) {
          voicesRef.current = list;
        }
      } catch {
        // ignore browser voice enumeration failures
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [speechOutputSupported]);

  const stopSpeaking = useCallback(() => {
    if (speechOutputSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore cancel errors
      }
    }
    utteranceRef.current = null;
    setIsSpeaking(false);
  }, [speechOutputSupported]);

  const speak = useCallback(
    (text: string, targetLang: Language, options?: { force?: boolean }): boolean => {
      const shouldSpeak = options?.force ? true : voiceEnabled;
      if (!speechOutputSupported || !shouldSpeak || !text.trim()) return false;

      const cleanedText = sanitizeTextForSpeech(text, targetLang);
      if (!cleanedText) return false;

      try {
        window.speechSynthesis.cancel();
        utteranceRef.current = null;

        const availableVoices =
          voicesRef.current.length > 0
            ? voicesRef.current
            : window.speechSynthesis.getVoices();

        const isArabic = targetLang.toLowerCase().startsWith('ar');

        if (isArabic) {
          const arabicVoice =
            availableVoices.find((v) => v.lang.toLowerCase().startsWith('ar-sa')) ??
            availableVoices.find((v) => v.lang.toLowerCase().startsWith('ar'));

          if (!arabicVoice) {
            setIsSpeaking(false);
            setSpeechNotice('arabic_voice_unavailable');
            return false;
          }

          const utterance = new SpeechSynthesisUtterance(cleanedText);
          utterance.voice = arabicVoice;
          utterance.lang = arabicVoice.lang || 'ar-SA';
          utterance.rate = 0.96;
          utterance.pitch = 1;

          utteranceRef.current = utterance;
          utterance.onstart = () => {
            if (utteranceRef.current === utterance) {
              setIsSpeaking(true);
            }
          };
          utterance.onend = () => {
            if (utteranceRef.current === utterance) {
              utteranceRef.current = null;
              setIsSpeaking(false);
            }
          };
          utterance.onerror = () => {
            if (utteranceRef.current === utterance) {
              utteranceRef.current = null;
              setIsSpeaking(false);
            }
          };

          setSpeechNotice((prev) => (prev === 'arabic_voice_unavailable' ? null : prev));
          setIsSpeaking(true);
          window.speechSynthesis.speak(utterance);
          return true;
        }

        const englishVoice =
          availableVoices.find((v) => v.lang.toLowerCase().startsWith('en-us')) ??
          availableVoices.find((v) => v.lang.toLowerCase().startsWith('en'));

        const utterance = new SpeechSynthesisUtterance(cleanedText);
        if (englishVoice) {
          utterance.voice = englishVoice;
        }
        utterance.lang = englishVoice?.lang || 'en-US';
        utterance.rate = 0.98;
        utterance.pitch = 1;

        utteranceRef.current = utterance;
        utterance.onstart = () => {
          if (utteranceRef.current === utterance) {
            setIsSpeaking(true);
          }
        };
        utterance.onend = () => {
          if (utteranceRef.current === utterance) {
            utteranceRef.current = null;
            setIsSpeaking(false);
          }
        };
        utterance.onerror = () => {
          if (utteranceRef.current === utterance) {
            utteranceRef.current = null;
            setIsSpeaking(false);
          }
        };

        setSpeechNotice((prev) => (prev === 'arabic_voice_unavailable' ? null : prev));
        setIsSpeaking(true);
        window.speechSynthesis.speak(utterance);
        return true;
      } catch {
        utteranceRef.current = null;
        setIsSpeaking(false);
        return false;
      }
    },
    [speechOutputSupported, voiceEnabled]
  );

  const stopListening = useCallback(() => {
    clearListeningTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore stop/abort errors
        }
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
  }, [clearListeningTimer]);

  // Ensure switching UI language resets active microphone/speech cleanly on mobile
  useEffect(() => {
    stopListening();
    stopSpeaking();
  }, [lang, stopListening, stopSpeaking]);

  const toggleListening = useCallback(async () => {
    if (isListening) {
      stopListening();
      return;
    }

    stopSpeaking();
    setSpeechNotice(null);

    if (typeof window === 'undefined') {
      setSpeechNotice('unsupported');
      return;
    }

    if (!window.isSecureContext) {
      setSpeechNotice('insecure');
      return;
    }

    if (!speechInputSupported) {
      setSpeechNotice('unsupported');
      return;
    }

    const win = window as SpeechWindow;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechNotice('unsupported');
      return;
    }

    // Pre-check microphone permission when supported by the browser (Safari skips safely)
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      try {
        const perm = await navigator.permissions.query({
          name: 'microphone' as PermissionName,
        });
        if (perm.state === 'denied') {
          setSpeechNotice('denied');
          return;
        }
      } catch {
        // Ignore Permissions API unsupported errors on Safari/iOS WebKit
      }
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = lang === 'ar' ? 'ar-SA' : 'en-US';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        let finalText = '';
        let interim = '';
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? '';
          if (result.isFinal) {
            finalText += text;
          } else {
            interim += text;
          }
        }
        if (interim) {
          setInterimTranscript(interim);
        }
        if (finalText.trim()) {
          clearListeningTimer();
          setInterimTranscript('');
          setIsListening(false);
          recognitionRef.current = null;
          onTranscriptRef.current(finalText.trim());
        }
      };

      recognition.onerror = (ev) => {
        clearListeningTimer();
        setIsListening(false);
        setInterimTranscript('');
        recognitionRef.current = null;
        if (
          ev.error === 'not-allowed' ||
          ev.error === 'service-not-allowed' ||
          ev.error === 'audio-capture'
        ) {
          setSpeechNotice('denied');
        } else if (ev.error === 'no-speech') {
          setSpeechNotice('no_speech');
        } else if (ev.error !== 'aborted') {
          setSpeechNotice('unsupported');
        }
      };

      recognition.onend = () => {
        clearListeningTimer();
        setIsListening(false);
        setInterimTranscript('');
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsListening(true);

      // Guard against mobile browsers where onend occasionally fails to fire
      listeningTimeoutRef.current = window.setTimeout(() => {
        if (recognitionRef.current) {
          try {
            recognitionRef.current.stop();
          } catch {
            // ignore timeout stop error
          }
          recognitionRef.current = null;
        }
        setIsListening(false);
        setInterimTranscript('');
      }, 12000);

      recognition.start();
    } catch {
      clearListeningTimer();
      recognitionRef.current = null;
      setIsListening(false);
      setSpeechNotice('denied');
    }
  }, [clearListeningTimer, isListening, lang, speechInputSupported, stopListening, stopSpeaking]);

  useEffect(() => {
    return () => {
      clearListeningTimer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      if (speechOutputSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [clearListeningTimer, speechOutputSupported]);

  return {
    isListening,
    isSpeaking,
    voiceEnabled,
    setVoiceEnabled,
    speechNotice,
    clearSpeechNotice: () => setSpeechNotice(null),
    interimTranscript,
    speechInputSupported,
    speechOutputSupported,
    toggleListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Language } from '../types/resort';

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
  const [speechNotice, setSpeechNotice] = useState<'unsupported' | 'denied' | null>(null);
  const [interimTranscript, setInterimTranscript] = useState('');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onTranscriptRef = useRef(onTranscriptReady);
  onTranscriptRef.current = onTranscriptReady;

  const speechInputSupported =
    typeof window !== 'undefined' &&
    Boolean((window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition);

  const speechOutputSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const stopSpeaking = useCallback(() => {
    if (speechOutputSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [speechOutputSupported]);

  const speak = useCallback(
    (text: string, targetLang: Language) => {
      if (!speechOutputSupported || !voiceEnabled || !text.trim()) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = targetLang === 'ar' ? 'ar-SA' : 'en-US';
        utterance.rate = 0.98;
        const voices = window.speechSynthesis.getVoices();
        const prefix = targetLang === 'ar' ? 'ar' : 'en';
        const match = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
        if (match) {
          utterance.voice = match;
        }
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [speechOutputSupported, voiceEnabled]
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
      return;
    }

    stopSpeaking();
    setSpeechNotice(null);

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
          setInterimTranscript('');
          setIsListening(false);
          onTranscriptRef.current(finalText.trim());
        }
      };

      recognition.onerror = (ev) => {
        setIsListening(false);
        setInterimTranscript('');
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setSpeechNotice('denied');
        } else if (ev.error !== 'aborted' && ev.error !== 'no-speech') {
          setSpeechNotice('unsupported');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setSpeechNotice('unsupported');
    }
  }, [isListening, lang, speechInputSupported, stopListening, stopSpeaking]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      if (speechOutputSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechOutputSupported]);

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

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  MessageSquare,
  ShieldCheck,
  Square,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { AdminView } from './components/AdminView';
import { ConciergeStage } from './components/ConciergeStage';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QrModal } from './components/QrModal';
import { RequestsView } from './components/RequestsView';
import { ResortDirectory } from './components/ResortDirectory';
import { ServiceRequestModal } from './components/ServiceRequestModal';
import { getBookingTypeLabel, UI_STRINGS } from './data/uiStrings';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useSpeechConcierge } from './hooks/useSpeechConcierge';
import {
  BookingRequestType,
  ChatMessage,
  GuestRequest,
  Language,
  RequestStatus,
  RoyalOasisChatbotData,
} from './types/resort';
import {
  deleteGuestRequest,
  loadGuestRequests,
  loadKnowledgeBase,
  resetKnowledgeBase,
  saveGuestRequest,
  saveKnowledgeBase,
  updateGuestRequest,
} from './utils/kbStorage';
import { detectQueryLanguage, searchKnowledgeBaseOffline } from './utils/localConcierge';

type ActiveView = 'concierge' | 'directory' | 'requests' | 'admin';
type DirectoryTab = 'accommodations' | 'facilities' | 'packages' | 'faq';

const CONCIERGE_API_URL =
  (import.meta.env.VITE_CONCIERGE_API_URL as string | undefined)?.trim() || '/api/concierge';

function buildWelcomeGreeting(kb: RoyalOasisChatbotData, lang: Language): string {
  if (lang === 'ar') {
    return `أهلاً بك في ${kb.resort.name.ar} — ${kb.resort.tagline.ar}. كيف يمكنني مساعدتك اليوم؟`;
  }
  return `Welcome to ${kb.resort.name.en} — ${kb.resort.tagline.en}. How may I assist you today?`;
}

export default function App() {
  const [kb, setKb] = useState<RoyalOasisChatbotData>(() => loadKnowledgeBase());
  const [lang, setLang] = useState<Language>(() => kb.botPolicy.defaultLanguage ?? 'ar');
  const [activeView, setActiveView] = useState<ActiveView>('concierge');
  const [directoryTab, setDirectoryTab] = useState<DirectoryTab>('accommodations');

  const [requests, setRequests] = useState<GuestRequest[]>(() => loadGuestRequests());

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const initialKb = loadKnowledgeBase();
    const initialLang = initialKb.botPolicy.defaultLanguage ?? 'ar';
    return [
      {
        id: 'init-greeting',
        role: 'concierge',
        text: buildWelcomeGreeting(initialKb, initialLang),
        timestamp: new Date().toISOString(),
        source: 'system',
      },
    ];
  });

  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  const [qrOpen, setQrOpen] = useState(false);
  const [bookingModalState, setBookingModalState] = useState<{
    open: boolean;
    type: BookingRequestType;
    itemId?: string;
  }>({
    open: false,
    type: 'room',
  });

  const isOnline = useOnlineStatus();
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const t = UI_STRINGS[lang];

  useEffect(() => {
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    document.documentElement.setAttribute('lang', lang);
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'init-greeting') {
        return [{ ...prev[0], text: buildWelcomeGreeting(kb, lang) }];
      }
      return prev;
    });
  }, [lang, kb]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isLoading]);

  const sendQuery = useCallback(
    async (rawQuery: string) => {
      const trimmed = rawQuery.trim();
      if (!trimmed || isLoading) return;

      const replyLang = detectQueryLanguage(trimmed, lang, kb.botPolicy.matchUserLanguage);

      const guestMsg: ChatMessage = {
        id: `msg-${Date.now()}-g`,
        role: 'guest',
        text: trimmed,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, guestMsg]);
      setInputText('');
      setIsLoading(true);

      const handleLocalMatch = () => {
        const localRes = searchKnowledgeBaseOffline(trimmed, kb, replyLang);
        const msgId = `msg-${Date.now()}-c`;
        const replyMsg: ChatMessage = {
          id: msgId,
          role: 'concierge',
          text: localRes.reply,
          timestamp: new Date().toISOString(),
          source: 'knowledge_base',
          suggestedBookingType: localRes.suggestedBookingType,
          suggestedItemId: localRes.suggestedItemId,
        };
        setMessages((prev) => [...prev, replyMsg]);
        if (speak(localRes.reply, localRes.replyLanguage)) {
          setSpeakingMessageId(msgId);
        }
      };

      if (!isOnline) {
        handleLocalMatch();
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch(CONCIERGE_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: trimmed,
            language: replyLang,
            kb,
            history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          }),
        });

        if (!res.ok) {
          handleLocalMatch();
          return;
        }

        const data = (await res.json()) as {
          reply?: string;
          fallback?: boolean;
          suggestedBookingType?: BookingRequestType;
          suggestedItemId?: string;
        };

        const replyText = data.reply?.trim();
        if (data.fallback || !replyText) {
          handleLocalMatch();
          return;
        }

        const msgId = `msg-${Date.now()}-c`;
        const aiMsg: ChatMessage = {
          id: msgId,
          role: 'concierge',
          text: replyText,
          timestamp: new Date().toISOString(),
          source: 'ai',
          suggestedBookingType: data.suggestedBookingType,
          suggestedItemId: data.suggestedItemId,
        };
        setMessages((prev) => [...prev, aiMsg]);
        if (speak(replyText, replyLang)) {
          setSpeakingMessageId(msgId);
        }
      } catch {
        handleLocalMatch();
      } finally {
        setIsLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isLoading, isOnline, kb, lang, messages]
  );

  const {
    isListening,
    isSpeaking,
    voiceEnabled,
    setVoiceEnabled,
    speechNotice,
    clearSpeechNotice,
    interimTranscript,
    speechOutputSupported,
    toggleListening,
    stopListening,
    speak,
    stopSpeaking,
  } = useSpeechConcierge(lang, (transcript) => {
    void sendQuery(transcript);
  });

  useEffect(() => {
    if (!isSpeaking) {
      setSpeakingMessageId(null);
    }
  }, [isSpeaking]);

  const handleOpenBookingModal = (type: BookingRequestType, itemId?: string) => {
    setBookingModalState({
      open: true,
      type,
      itemId,
    });
  };

  const handleCreateRequest = (
    payload: Omit<GuestRequest, 'id' | 'referenceCode' | 'createdAt' | 'status'>
  ) => {
    const saved = saveGuestRequest(payload);
    setRequests(loadGuestRequests());
    return saved;
  };

  const handleUpdateRequest = (
    id: string,
    updates: { status?: RequestStatus; staffNote?: string }
  ) => {
    setRequests(updateGuestRequest(id, updates));
  };

  const handleDeleteRequest = (id: string) => {
    setRequests(deleteGuestRequest(id));
  };

  const handleSaveKb = (updated: RoyalOasisChatbotData) => {
    saveKnowledgeBase(updated);
    setKb(updated);
  };

  const handleResetKb = () => {
    const fresh = resetKnowledgeBase();
    setKb(fresh);
  };

  const handleAvatarClick = () => {
    if (isSpeaking) {
      stopSpeaking();
    } else {
      void toggleListening();
    }
  };

  const handleLanguageToggle = () => {
    stopListening();
    stopSpeaking();
    clearSpeechNotice();
    setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));
  };

  return (
    <div className="min-h-screen w-full bg-surface text-on-surface flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 w-full bg-surface/95 backdrop-blur-md border-b border-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          {/* Brand Monogram & Title */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-surface-container border border-outline flex items-center justify-center shrink-0">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="10" stroke="#D4AF37" strokeWidth="1.2" strokeOpacity="0.45" />
                <path
                  d="M12 5L7.2 17.5H9.1L10.3 14.2H13.7L14.9 17.5H16.8L12 5ZM10.9 12.6L12 9.4L13.1 12.6H10.9Z"
                  fill="#E5C76B"
                />
                <path d="M6.5 19H17.5" stroke="#D4AF37" strokeWidth="1.1" strokeLinecap="round" />
              </svg>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-lg sm:text-xl font-semibold text-on-surface tracking-wide truncate">
                {kb.resort.name[lang]}
              </span>
              <span className="text-[11px] text-on-surface-variant truncate">
                {kb.resort.tagline[lang]}
              </span>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav aria-label="Workspace views" className="hidden lg:flex items-center gap-6">
            {(
              [
                { id: 'directory', label: t.navDirectory },
                { id: 'requests', label: `${t.navRequests} (${requests.length})` },
                { id: 'admin', label: t.navAdmin },
              ] as const
            ).map((navItem) => {
              const isCurrent =
                activeView === navItem.id ||
                (activeView === 'concierge' && navItem.id === 'directory');
              return (
                <button
                  key={navItem.id}
                  type="button"
                  onClick={() => setActiveView(navItem.id)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors ${
                    isCurrent
                      ? 'text-secondary border-primary'
                      : 'text-on-surface-variant border-transparent hover:text-on-surface'
                  }`}
                >
                  {navItem.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: PWA Install, AR/EN Toggle, QR Modal */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton lang={lang} />

            <button
              type="button"
              onClick={handleLanguageToggle}
              aria-label={t.langSwitchLabel}
              className="inline-flex items-center gap-1 min-h-[40px] px-3 py-1.5 rounded-full bg-surface-container border border-outline text-xs font-medium hover:border-outline-variant hover:bg-surface-container-high transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className={lang === 'ar' ? 'text-secondary font-semibold' : 'text-on-surface-variant'}>
                عربي
              </span>
              <span className="text-on-surface-variant" aria-hidden="true">/</span>
              <span className={lang === 'en' ? 'text-secondary font-semibold' : 'text-on-surface-variant'}>
                EN
              </span>
            </button>

            <button
              type="button"
              onClick={() => setQrOpen(true)}
              aria-label={t.qrButtonLabel}
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container border border-outline text-on-surface hover:border-outline-variant hover:bg-surface-container-high transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 8V6C4 4.89543 4.89543 4 6 4H8" stroke="#E5C76B" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M16 4H18C19.1046 4 20 4.89543 20 6V8" stroke="#E5C76B" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M20 16V18C20 19.1046 19.1046 20 18 20H16" stroke="#E5C76B" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M8 20H6C4.89543 20 4 19.1046 4 18V16" stroke="#E5C76B" strokeWidth="1.6" strokeLinecap="round" />
                <rect x="7.5" y="7.5" width="3.5" height="3.5" rx="0.75" stroke="#F8F6F0" strokeWidth="1.4" />
                <rect x="13" y="7.5" width="3.5" height="3.5" rx="0.75" stroke="#F8F6F0" strokeWidth="1.4" />
                <rect x="7.5" y="13" width="3.5" height="3.5" rx="0.75" stroke="#F8F6F0" strokeWidth="1.4" />
                <path d="M13 13H16.5V16.5H14.75" stroke="#D4AF37" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>

        {/* Offline Connectivity Banner */}
        {!isOnline && (
          <div className="bg-primary-container border-t border-outline px-4 py-1.5 flex items-center justify-center gap-2 text-xs text-secondary">
            <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.offlineNotice}</span>
          </div>
        )}
      </header>

      {/* Main Responsive Layout */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-3 pb-24 lg:pb-8 grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-6 items-start">
        {/* Left Column: Interactive Voice & Chat Concierge Stage */}
        <section
          aria-label="Private concierge conversation"
          className={`${
            activeView === 'concierge' ? 'flex' : 'hidden lg:flex'
          } flex-col gap-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pe-1`}
        >
          <ConciergeStage
            lang={lang}
            isListening={isListening}
            isSpeaking={isSpeaking}
            isLoading={isLoading}
            voiceEnabled={voiceEnabled}
            interimTranscript={interimTranscript}
            speechOutputSupported={speechOutputSupported}
            onToggleVoiceOutput={() => {
              if (voiceEnabled) stopSpeaking();
              setVoiceEnabled((v) => !v);
            }}
            onStopSpeaking={stopSpeaking}
            onAvatarClick={handleAvatarClick}
          />

          {/* Speech fallback / permission notice */}
          {speechNotice && (
            <div className="rounded-xl bg-surface-container border border-outline px-3.5 py-2.5 text-xs text-on-surface-variant flex items-center justify-between gap-2">
              <span>
                {speechNotice === 'denied'
                  ? t.voicePermissionDenied
                  : speechNotice === 'no_speech'
                    ? t.voiceNoSpeech
                    : speechNotice === 'arabic_voice_unavailable'
                      ? t.voiceArabicUnavailable
                      : t.voiceFallbackNotice}
              </span>
              <button
                type="button"
                onClick={clearSpeechNotice}
                className="text-secondary font-medium shrink-0"
              >
                {t.close}
              </button>
            </div>
          )}

          {/* Conversation Feed */}
          <div className="flex flex-col gap-2.5 max-h-[260px] sm:max-h-[300px] overflow-y-auto pe-1">
            {messages.map((msg) => {
              const isPlayingThis = isSpeaking && speakingMessageId === msg.id;
              const msgLang = detectQueryLanguage(msg.text, lang, true);
              return (
                <div
                  key={msg.id}
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'guest'
                      ? 'self-end bg-surface-container-high border border-outline-variant text-on-surface'
                      : 'self-start bg-surface-container border border-outline text-on-surface'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>

                  {msg.role === 'concierge' && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline/60 text-[11px] text-on-surface-variant">
                      <div className="flex items-center gap-2.5">
                        {msg.source && msg.source !== 'system' && (
                          <span>
                            {msg.source === 'ai' ? t.sourceAi : t.sourceKb}
                          </span>
                        )}

                        {speechOutputSupported && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isPlayingThis) {
                                stopSpeaking();
                              } else if (speak(msg.text, msgLang, { force: true })) {
                                setSpeakingMessageId(msg.id);
                              }
                            }}
                            className="inline-flex items-center gap-1 text-secondary hover:underline font-medium"
                          >
                            {isPlayingThis ? (
                              <>
                                <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                                <span>{t.voiceStopSpeaking}</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3 h-3" aria-hidden="true" />
                                <span>{t.voiceReplay}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      {msg.suggestedBookingType && (
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenBookingModal(msg.suggestedBookingType!, msg.suggestedItemId)
                          }
                          className="text-secondary font-medium hover:underline"
                        >
                          {t.requestStaffAction} →
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="self-start rounded-2xl bg-surface-container border border-outline px-4 py-3 text-xs text-secondary">
                {t.voiceThinking}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Replies from JSON */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-on-surface-variant">
              {t.quickRepliesTitle}
            </p>
            <div className="flex flex-wrap gap-2">
              {kb.quickReplies.map((qr) => (
                <button
                  key={qr.id}
                  type="button"
                  onClick={() => void sendQuery(qr[lang])}
                  className="min-h-[36px] px-3 py-1.5 rounded-full bg-surface-container border border-outline text-xs text-on-surface hover:border-primary hover:text-secondary transition-colors text-start"
                >
                  {qr[lang]}
                </button>
              ))}
            </div>
          </div>

          {/* BookingFlow Service Cards (mapped directly to bookingFlow.supportedRequests) */}
          <div className="space-y-2">
            <p className="text-[11px] font-medium text-on-surface-variant">
              {t.quickServicesTitle}
            </p>
            <div className="grid grid-cols-2 gap-3 items-stretch">
              {kb.bookingFlow.supportedRequests.map((reqType) => (
                <button
                  key={reqType}
                  type="button"
                  onClick={() => handleOpenBookingModal(reqType)}
                  className={`min-h-[54px] h-full text-start rounded-2xl bg-surface-container border border-outline p-3 flex items-center justify-between gap-2 transition-colors hover:border-outline-variant hover:bg-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    reqType === 'dining' ? 'col-span-2' : ''
                  }`}
                >
                  <span className="text-xs sm:text-sm font-medium text-on-surface">
                    {getBookingTypeLabel(reqType, lang)}
                  </span>
                  <span className="text-xs text-secondary shrink-0">
                    {lang === 'ar' ? '←' : '→'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Concierge Input Dock */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuery(inputText);
            }}
            className="flex items-center gap-2 rounded-full bg-surface-container border border-outline ps-4 pe-1.5 py-1.5 focus-within:border-primary"
          >
            <label htmlFor="concierge-input" className="sr-only">
              {t.inputPlaceholder}
            </label>
            <input
              id="concierge-input"
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={t.inputPlaceholder}
              className="flex-1 min-w-0 bg-transparent border-0 p-0 text-sm text-on-surface placeholder:text-on-surface-variant focus:ring-0 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void toggleListening()}
              aria-label={t.micAria}
              className={`inline-flex items-center justify-center w-11 h-11 rounded-full shrink-0 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary ${
                isListening
                  ? 'bg-error text-on-error animate-pulse'
                  : 'bg-primary text-on-primary hover:opacity-90'
              }`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="9" y="4" width="6" height="10" rx="3" stroke="currentColor" strokeWidth="1.75" />
                <path d="M6 11C6 14.3137 8.68629 17 12 17C15.3137 17 18 14.3137 18 11" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                <path d="M12 17V20" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              </svg>
            </button>
            <button
              type="submit"
              disabled={!inputText.trim() || isLoading}
              aria-label={t.sendAria}
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container-high border border-outline-variant text-on-surface shrink-0 transition-colors hover:border-primary disabled:opacity-45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className={lang === 'ar' ? 'rotate-180' : ''}
              >
                <path d="M5 12H19" stroke="#F8F6F0" strokeWidth="1.75" strokeLinecap="round" />
                <path d="M13 6L19 12L13 18" stroke="#E5C76B" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </form>
        </section>

        {/* Right Column (Desktop) / Switched View (Mobile): Directory, Requests, Admin */}
        <section
          aria-label="Resort directory and staff desk"
          className={`${activeView === 'concierge' ? 'hidden lg:block' : 'block'} min-w-0`}
        >
          {(activeView === 'directory' || activeView === 'concierge') && (
            <ResortDirectory
              lang={lang}
              kb={kb}
              activeTab={directoryTab}
              onTabChange={setDirectoryTab}
              onOpenBookingModal={handleOpenBookingModal}
            />
          )}

          {activeView === 'requests' && (
            <RequestsView
              lang={lang}
              kb={kb}
              requests={requests}
              onOpenNewRequest={(type) => handleOpenBookingModal(type)}
            />
          )}

          {activeView === 'admin' && (
            <AdminView
              lang={lang}
              kb={kb}
              requests={requests}
              onUpdateRequest={handleUpdateRequest}
              onDeleteRequest={handleDeleteRequest}
              onSaveKb={handleSaveKb}
              onResetKb={handleResetKb}
            />
          )}
        </section>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface/95 backdrop-blur-md border-t border-outline"
      >
        <div className="grid grid-cols-4 h-16 max-w-md mx-auto">
          {(
            [
              { id: 'concierge', label: t.navConcierge, icon: MessageSquare },
              { id: 'directory', label: t.navDirectory, icon: BookOpen },
              {
                id: 'requests',
                label: requests.length > 0 ? `${t.navRequests} (${requests.length})` : t.navRequests,
                icon: ClipboardList,
              },
              { id: 'admin', label: t.navAdmin, icon: ShieldCheck },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? 'text-secondary' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="truncate max-w-[82px]">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Live URL QR Code Modal */}
      <QrModal
        lang={lang}
        resortName={kb.resort.name[lang]}
        isOpen={qrOpen}
        onClose={() => setQrOpen(false)}
      />

      {/* BookingFlow Staff Handoff Modal */}
      <ServiceRequestModal
        lang={lang}
        isOpen={bookingModalState.open}
        initialType={bookingModalState.type}
        initialItemId={bookingModalState.itemId}
        kb={kb}
        onClose={() => setBookingModalState((prev) => ({ ...prev, open: false }))}
        onSubmit={handleCreateRequest}
        onViewRequests={() => setActiveView('requests')}
      />
    </div>
  );
}

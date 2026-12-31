import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Volume2,
  X,
  ArrowRight,
  PhoneOff,
  MessageSquare,
} from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  type ChatMessage,
  type LanguageCode,
  type PersonProfile,
} from '../types';

interface LiveTranslatorChatProps {
  open: boolean;
  initialMode?: 'chat' | 'video';
  people: PersonProfile[];
  activePerson: PersonProfile | null;
  messages: ChatMessage[];
  myLanguage: LanguageCode;
  onChangeMyLanguage: (lang: LanguageCode) => void;
  onSelectPerson: (person: PersonProfile) => void;
  onSendMessage: (payload: {
    roomId: string;
    text: string;
    sourceLang: LanguageCode;
    targetLang: LanguageCode;
    translatedText?: string;
    isVoice?: boolean;
  }) => void;
  onClose: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export const LiveTranslatorChat: React.FC<LiveTranslatorChatProps> = ({
  open,
  initialMode = 'chat',
  people,
  activePerson,
  messages,
  myLanguage,
  onChangeMyLanguage,
  onSelectPerson,
  onSendMessage,
  onClose,
}) => {
  const [viewMode, setViewMode] = useState<'chat' | 'video'>(initialMode);
  const [draft, setDraft] = useState('');
  const [translating, setTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [camEnabled, setCamEnabled] = useState(false);
  const [lastSubtitle, setLastSubtitle] = useState<{
    original: string;
    translated: string;
    from: string;
    to: string;
  } | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setViewMode(initialMode);
  }, [initialMode, open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activePerson?.id, viewMode]);

  // Manage optional webcam preview in live video translator mode
  useEffect(() => {
    if (!open || viewMode !== 'video' || !camEnabled) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }

    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: true, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        setCamEnabled(false);
        setError('Brak dostępu do kamery — używamy widoku awatara.');
      });

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [open, viewMode, camEnabled]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  if (!open) return null;

  const peer = activePerson ?? people[0];
  if (!peer) return null;

  const targetLang: LanguageCode = peer.language;
  const roomMessages = messages.filter((m) => m.roomId === peer.id);

  const speakText = (text: string, langCode: LanguageCode) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const meta = SUPPORTED_LANGUAGES.find((l) => l.code === langCode);
    utter.lang = meta?.speechLang || 'pl-PL';
    window.speechSynthesis.speak(utter);
  };

  const translateAndSend = async (textToSend: string, isVoice = false) => {
    const clean = textToSend.trim();
    if (!clean) return;
    setError(null);
    setTranslating(true);

    let translatedText: string | undefined;
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: clean,
          sourceLang: myLanguage,
          targetLang: targetLang === myLanguage ? (myLanguage === 'pl' ? 'en' : 'pl') : targetLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Nie udało się przetłumaczyć wiadomości.');
      } else {
        translatedText = data.translatedText;
        const resolvedTo = (data.targetLang || targetLang).toUpperCase();
        setLastSubtitle({
          original: clean,
          translated: data.translatedText,
          from: myLanguage.toUpperCase(),
          to: resolvedTo,
        });
      }
    } catch {
      setError('Błąd połączenia z serwerem tłumaczeń.');
    } finally {
      setTranslating(false);
    }

    onSendMessage({
      roomId: peer.id,
      text: clean,
      sourceLang: myLanguage,
      targetLang: targetLang === myLanguage ? (myLanguage === 'pl' ? 'en' : 'pl') : targetLang,
      translatedText,
      isVoice,
    });
    setDraft('');
  };

  const handleToggleVoice = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setError('Ta przeglądarka nie obsługuje rozpoznawania mowy — wpisz wiadomość ręcznie.');
      return;
    }
    const rec = new SR();
    const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === myLanguage);
    rec.lang = langMeta?.speechLang || 'pl-PL';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setDraft(transcript);
        void translateAndSend(transcript, true);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    setError(null);
    rec.start();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void translateAndSend(draft, false);
  };

  const activeSubtitle =
    lastSubtitle ||
    (roomMessages.length > 0
      ? {
          original: roomMessages[roomMessages.length - 1].text,
          translated: roomMessages[roomMessages.length - 1].translatedText || roomMessages[roomMessages.length - 1].text,
          from: roomMessages[roomMessages.length - 1].sourceLang.toUpperCase(),
          to: (roomMessages[roomMessages.length - 1].targetLang || myLanguage).toUpperCase(),
        }
      : {
          original: 'Hello! Are you ready to start today?',
          translated: 'Cześć! Czy możesz zacząć jeszcze dzisiaj?',
          from: 'EN',
          to: 'PL',
        });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Komunikator z tłumaczeniem na żywo"
    >
      <div className="flex h-[90vh] max-h-[760px] w-full max-w-4xl overflow-hidden rounded-2xl border border-emerald-100 bg-white/95 shadow-2xl">
        {/* Conversation list sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-emerald-100 bg-white/95 md:flex">
          <div className="border-b border-emerald-100 px-4 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Tłumaczenie Live</h2>
            <p className="mt-0.5 text-[11px] text-slate-600">Wybierz rozmówcę</p>
          </div>
          <div className="flex-1 overflow-y-auto custom-scroll p-2">
            {people.map((p) => {
              const active = p.id === peer.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPerson(p)}
                  className={`mb-1 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors ${
                    active
                      ? 'bg-emerald-500/15 text-white ring-1 ring-emerald-500/40'
                      : 'text-slate-700 hover:bg-white/95'
                  }`}
                >
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-slate-900"
                    style={{ backgroundColor: p.shirtColor }}
                  >
                    {p.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-semibold">{p.name}</span>
                      <span className="font-mono text-[10px] uppercase text-emerald-700">{p.language}</span>
                    </div>
                    <p className="truncate text-[11px] text-slate-600">{p.cityName}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Chat / Video Stage */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header */}
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-slate-900"
                style={{ backgroundColor: peer.shirtColor }}
              >
                {peer.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-slate-900">{peer.name}</div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                  <span>{peer.cityName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono uppercase text-emerald-700">
                    {myLanguage} → {targetLang === myLanguage ? (myLanguage === 'pl' ? 'en' : 'pl') : targetLang}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Twój język"
                value={myLanguage}
                onChange={(e) => onChangeMyLanguage(e.target.value as LanguageCode)}
                className="h-9 rounded-lg border border-emerald-100 bg-white/95 px-2.5 text-xs font-medium text-slate-900 focus:border-emerald-400 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    Ja: {l.short}
                  </option>
                ))}
              </select>

              <div className="flex rounded-lg bg-white/95 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('chat')}
                  className={`flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                    viewMode === 'chat' ? 'bg-emerald-500 text-slate-950' : 'text-slate-700 hover:text-emerald-700'
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Czat</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('video')}
                  className={`flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
                    viewMode === 'video' ? 'bg-amber-500 text-slate-950' : 'text-slate-700 hover:text-emerald-700'
                  }`}
                >
                  <Video className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Wideo</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Zamknij komunikator"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-100 text-slate-700 hover:bg-white/95 hover:text-emerald-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Body: either Chat messages OR Live Video Subtitles Stage */}
          {viewMode === 'video' ? (
            <div className="relative flex flex-1 flex-col justify-between overflow-hidden bg-gradient-to-b from-[#0e1a30] via-[#13223b] to-[#08101d] p-4 sm:p-6">
              {/* Two participant avatar/video stage matching demo frames 00:19-00:20 */}
              <div className="grid flex-1 grid-cols-2 items-center gap-4">
                {/* You */}
                <div className="relative flex h-full max-h-[340px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-emerald-500/30 bg-white/95 p-4">
                  {camEnabled ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      muted
                      playsInline
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-emerald-600 text-3xl font-bold text-white shadow-lg sm:h-28 sm:w-28">
                      TY
                    </div>
                  )}
                  <div className="absolute bottom-3 left-3 rounded-lg bg-white/85 px-2.5 py-1 text-xs font-medium text-slate-900">
                    Ty · {myLanguage.toUpperCase()}
                  </div>
                </div>

                {/* Peer */}
                <div className="relative flex h-full max-h-[340px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-amber-500/30 bg-white/95 p-4">
                  <div
                    className="flex h-24 w-24 items-center justify-center rounded-2xl text-3xl font-bold text-slate-900 shadow-lg sm:h-28 sm:w-28"
                    style={{ backgroundColor: peer.shirtColor }}
                  >
                    {peer.name.slice(0, 2).toUpperCase()}
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-900">{peer.name}</p>
                  <p className="text-xs text-slate-600">{peer.cityName}</p>
                  <div className="absolute bottom-3 left-3 rounded-lg bg-white/85 px-2.5 py-1 text-xs font-medium text-amber-700">
                    {peer.name} · {peer.language.toUpperCase()}
                  </div>
                </div>
              </div>

              {/* Live Translated Subtitle Box */}
              <div className="mx-auto my-4 w-full max-w-xl rounded-2xl border border-emerald-100 bg-white/95 p-4 shadow-xl">
                <div className="flex items-center justify-between text-[11px] font-medium text-emerald-700">
                  <span>Napisy na żywo</span>
                  <span className="font-mono">
                    {activeSubtitle.from} → {activeSubtitle.to}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">{activeSubtitle.original}</p>
                <div className="mt-2 flex items-center gap-2 text-base font-semibold text-slate-900">
                  <ArrowRight className="h-4 w-4 shrink-0 text-amber-400" />
                  <span>{activeSubtitle.translated}</span>
                  <button
                    type="button"
                    aria-label="Odsłuchaj tłumaczenie"
                    onClick={() => speakText(activeSubtitle.translated, targetLang)}
                    className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-100 text-slate-700 hover:text-emerald-700"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Quick controls */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMicMuted((m) => !m);
                    if (!listening) handleToggleVoice();
                    else {
                      recognitionRef.current?.stop();
                      setListening(false);
                    }
                  }}
                  className={`flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors ${
                    listening
                      ? 'bg-emerald-500 text-slate-950'
                      : micMuted
                        ? 'bg-white/95 text-slate-600'
                        : 'border border-emerald-100 bg-white/95 text-white hover:bg-emerald-50'
                  }`}
                >
                  {listening ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                  <span>{listening ? 'Słucham...' : 'Mów i tłumacz'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCamEnabled((v) => !v)}
                  className={`flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors ${
                    camEnabled
                      ? 'bg-emerald-500 text-slate-950'
                      : 'border border-emerald-100 bg-white/95 text-white hover:bg-emerald-50'
                  }`}
                >
                  {camEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                  <span>{camEnabled ? 'Kamera włączona' : 'Włącz kamerę'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode('chat')}
                  className="flex h-11 items-center gap-2 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-500"
                >
                  <PhoneOff className="h-4 w-4" />
                  <span>Zakończ wideo</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 space-y-3 overflow-y-auto custom-scroll p-4">
              {roomMessages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <MessageSquare className="h-8 w-8 text-slate-600" />
                  <p className="mt-2 text-sm font-medium text-slate-700">
                    Rozpocznij rozmowę z {peer.name}
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-slate-600">
                    Każda wiadomość zostanie automatycznie przetłumaczona na język rozmówcy ({peer.language.toUpperCase()}).
                  </p>
                </div>
              ) : (
                roomMessages.map((msg) => {
                  const isMe = msg.senderId === 'me';
                  return (
                    <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm ${
                          isMe
                            ? 'bg-emerald-500/20 text-white ring-1 ring-emerald-500/35'
                            : 'bg-white/95 text-slate-900 ring-1 ring-slate-700'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-3 text-[11px] text-slate-600">
                          <span className="font-medium text-slate-800">{msg.senderName}</span>
                          <span className="font-mono uppercase">
                            {msg.sourceLang}
                            {msg.targetLang ? ` → ${msg.targetLang}` : ''}
                          </span>
                        </div>
                        <p className="leading-relaxed">{msg.text}</p>
                        {msg.translatedText && (
                          <div className="mt-2 flex items-start gap-2 border-t border-white/10 pt-2 text-xs text-emerald-800">
                            <span className="flex-1 leading-relaxed">{msg.translatedText}</span>
                            <button
                              type="button"
                              aria-label="Odtwórz tłumaczenie"
                              onClick={() => speakText(msg.translatedText!, msg.targetLang || myLanguage)}
                              className="shrink-0 rounded p-1 text-slate-700 hover:bg-white/10 hover:text-emerald-700"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>
          )}

          {/* Error banner */}
          {error && (
            <div className="border-t border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          {/* Message composer (works in both Chat and Video mode!) */}
          <form onSubmit={handleFormSubmit} className="flex items-center gap-2 border-t border-emerald-100 bg-white/95 p-3">
            <button
              type="button"
              onClick={handleToggleVoice}
              aria-label={listening ? 'Zatrzymaj nagrywanie' : 'Dyktuj wiadomość'}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                listening
                  ? 'bg-rose-500 text-white'
                  : 'border border-emerald-100 bg-white/95 text-slate-800 hover:border-emerald-400'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Napisz po ${myLanguage.toUpperCase()} — przetłumaczymy na ${targetLang.toUpperCase()}...`}
              className="h-10 min-w-0 flex-1 rounded-xl border border-emerald-100 bg-white/95 px-3.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />

            <button
              type="submit"
              disabled={translating || !draft.trim()}
              className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{translating ? 'Tłumaczę...' : 'Wyślij'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

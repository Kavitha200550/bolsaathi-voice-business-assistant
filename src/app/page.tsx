"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Languages, Volume2, VolumeX, X, SendHorizonal, AlertCircle, ShoppingCart, HandCoins, BarChart3, Bell } from "lucide-react";
import { Lang, LANGS, ui, CHIPS, REPLIES, TILES } from "@/lib/i18n";
import { useSpeech } from "@/lib/useSpeech";
import type { CommandResult } from "@/lib/engine";
import Chat, { Msg } from "@/components/Chat";
import MicButton, { MicOrb } from "@/components/MicButton";
import BottomNav, { Tab } from "@/components/BottomNav";
import LanguageSheet from "@/components/LanguageSheet";
import Dashboard from "@/components/Dashboard";
import Transactions from "@/components/Transactions";
import StockTab from "@/components/StockTab";

let msgId = 1;
const nextId = () => msgId++;

const TILE_META = {
  sale: { icon: ShoppingCart, cls: "bg-neonlime/12 text-neonlime border-neonlime/30" },
  udhaar: { icon: HandCoins, cls: "bg-neonrose/12 text-neonrose border-neonrose/30" },
  report: { icon: BarChart3, cls: "bg-gold/12 text-gold border-gold/30" },
  reminder: { icon: Bell, cls: "bg-neonviolet/12 text-neonviolet border-neonviolet/30" },
} as const;

export default function Page() {
  const [lang, setLang] = useState<Lang>("en");
  const [tab, setTab] = useState<Tab>("home");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [pending, setPending] = useState<CommandResult["pending"]>(null);
  const [interim, setInterim] = useState("");
  const [processing, setProcessing] = useState(false);
  const [activeConfirmId, setActiveConfirmId] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [showLang, setShowLang] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [reminderCount, setReminderCount] = useState(0);

  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  const langRef = useRef(lang);
  langRef.current = lang;
  const voiceSessionRef = useRef(false);
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = useCallback((text: string) => {
    setNotice(text);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 6000);
  }, []);

  // ── speech wiring ──────────────────────────────────────────
  const sendRef = useRef<(t: string) => void>(() => {});
  const { state: speechState, startListening, stopListening, speak, stopSpeaking } = useSpeech(lang, {
    onFinal: (text) => { setInterim(""); sendRef.current(text); },
    onInterim: (t) => setInterim(t),
    onError: (kind) => {
      setInterim("");
      if (kind === "blocked") showNotice(ui(langRef.current, "micBlocked"));
      else showNotice(ui(langRef.current, "noSpeech"));
    },
  });

  const addBot = useCallback((r: { text: string; card?: Msg["card"] }, activatesPending: boolean): number => {
    const id = nextId();
    setMessages((prev) => [...prev, { id, role: "bot", text: r.text, card: r.card }]);
    if (activatesPending) setActiveConfirmId(id);
    return id;
  }, []);

  const speakReplies = useCallback(
    (texts: string[], then?: () => void) => {
      if (!soundRef.current) { then?.(); return; }
      speak(texts.join(" "), langRef.current, then);
    },
    [speak]
  );

  const applyResult = useCallback(
    (result: CommandResult) => {
      setProcessing(false);
      setPending(result.pending);
      pendingRef.current = result.pending;
      if (!result.pending) setActiveConfirmId(null);
      for (const r of result.replies) addBot(r, !!result.pending && result.pending.stage === "confirm");
      if (result.refresh) setRefreshKey((k) => k + 1);
      speakReplies(result.replies.map((r) => r.text), () => {
        if (pendingRef.current && voiceSessionRef.current) {
          setTimeout(() => { if (pendingRef.current && voiceSessionRef.current) startListening(); }, 300);
        }
      });
    },
    [addBot, speakReplies, startListening]
  );

  const sendText = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || processing) return;
      setMessages((prev) => [...prev, { id: nextId(), role: "user", text: trimmed }]);
      setProcessing(true);
      navigator.vibrate?.(15);
      try {
        const res = await fetch("/api/command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: trimmed, lang: langRef.current, pending: pendingRef.current }),
        });
        if (!res.ok) throw new Error("bad");
        applyResult((await res.json()) as CommandResult);
      } catch {
        applyResult({ replies: [{ text: REPLIES.unclear[langRef.current] }], pending: pendingRef.current, refresh: false });
      }
    },
    [processing, applyResult]
  );
  sendRef.current = sendText;

  // ── confirm / cancel ───────────────────────────────────────
  const doConfirm = useCallback(async () => {
    const p = pendingRef.current;
    if (!p) return;
    setProcessing(true);
    navigator.vibrate?.([20, 40, 20]);
    try {
      const res = await fetch("/api/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pending: p, lang: langRef.current }),
      });
      if (!res.ok) throw new Error("bad");
      applyResult((await res.json()) as CommandResult);
    } catch {
      setProcessing(false);
    }
  }, [applyResult]);

  const doCancel = useCallback(() => {
    setPending(null);
    pendingRef.current = null;
    setActiveConfirmId(null);
    const text = REPLIES.cancelled[langRef.current];
    addBot({ text }, false);
    speakReplies([text]);
  }, [addBot, speakReplies]);

  // ── mic button ─────────────────────────────────────────────
  const onMic = useCallback(() => {
    if (speechState === "listening") { stopListening(); voiceSessionRef.current = false; return; }
    if (speechState === "speaking") stopSpeaking();
    voiceSessionRef.current = true;
    setTab("home");
    const ok = startListening();
    if (!ok) showNotice(ui(langRef.current, "micNotSupported"));
  }, [speechState, startListening, stopListening, stopSpeaking, showNotice]);

  // ── guided tiles: tap → guided voice conversation ──────────
  const onTile = useCallback(
    (say: string) => {
      setTab("home");
      voiceSessionRef.current = true; // keep the guided flow hands-free
      sendText(say);
    },
    [sendText]
  );

  // ── lifecycle ──────────────────────────────────────────────
  useEffect(() => {
    const saved = (typeof window !== "undefined" && (localStorage.getItem("bolsaathi-lang") as Lang)) || null;
    const initial = saved && LANGS.some((l) => l.code === saved) ? saved : "en";
    setLang(initial);
    langRef.current = initial;
    setMessages([{ id: nextId(), role: "bot", text: REPLIES.welcome[initial] }]);
    fetch("/api/seed", { method: "POST" })
      .catch(() => undefined)
      .finally(() => setRefreshKey((k) => k + 1));
    window.speechSynthesis?.getVoices();
  }, []);

  const loadReminderCount = useCallback(() => {
    fetch("/api/reminders")
      .then((r) => (r.ok ? r.json() : { reminders: [] }))
      .then((d) => setReminderCount((d.reminders as { done: boolean }[]).filter((r) => !r.done).length))
      .catch(() => undefined);
  }, []);

  useEffect(() => { loadReminderCount(); }, [refreshKey, loadReminderCount]);

  const changeLang = useCallback(
    (l: Lang) => {
      setLang(l);
      langRef.current = l;
      localStorage.setItem("bolsaathi-lang", l);
      setShowLang(false);
      const text = REPLIES.welcome[l];
      addBot({ text }, false);
      speakReplies([text]);
    },
    [addBot, speakReplies]
  );

  const onReplay = useCallback(
    (text: string) => { voiceSessionRef.current = false; speak(text, langRef.current); },
    [speak]
  );

  const hero = messages.length <= 1 && !processing;
  const listening = speechState === "listening";

  return (
    <div className="app-shell relative flex min-h-dvh flex-col">
      {/* header — simple: logo + big language button */}
      <header className="z-10 flex items-center justify-between px-4 pb-2 pt-[max(0.9rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-3">
          <MicOrb listening={false} size={46} iconSize={20} minimal />
          <div>
            <h1 className="font-display text-glow-neon text-2xl font-extrabold leading-none tracking-tight text-neon">
              BolSaathi
            </h1>
            <p className="mt-0.5 text-[11px] font-semibold text-mute">{ui(lang, "tagline")}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundOn((s) => !s)}
            aria-label="Toggle voice replies"
            className={`rounded-full p-3 active:scale-90 ${
              soundOn ? "bg-cyber/15 text-cyber" : "border border-white/8 bg-panel text-mute"
            }`}
            style={soundOn ? { boxShadow: "0 0 14px rgba(34,211,238,0.3)" } : undefined}
          >
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            onClick={() => setShowLang(true)}
            aria-label={ui(lang, "chooseLanguage")}
            className="flex items-center gap-1.5 rounded-full border border-neon/40 bg-neon/10 px-4 py-3 text-sm font-bold text-gold active:scale-95"
            style={{ boxShadow: "0 0 16px rgba(255,149,0,0.2)" }}
          >
            <Languages size={16} className="text-neon" />
            {LANGS.find((l) => l.code === lang)?.native}
          </button>
        </div>
      </header>

      {/* notice banner */}
      {notice && (
        <div className="mx-4 mb-1 flex items-center gap-2 rounded-2xl border border-neonrose/40 bg-neonrose/12 px-3.5 py-2.5 text-[13px] font-semibold text-neonrose animate-fade-up">
          <AlertCircle size={16} className="shrink-0" />
          <span className="flex-1">{notice}</span>
          <button onClick={() => setNotice(null)} aria-label="Dismiss"><X size={15} /></button>
        </div>
      )}

      {/* main content */}
      {tab === "home" ? (
        <>
          <Chat
            messages={messages}
            lang={lang}
            interim={interim}
            processing={processing}
            activeConfirmId={activeConfirmId}
            onConfirm={doConfirm}
            onCancel={doCancel}
            chips={hero ? CHIPS[lang] : []}
            onChip={(c) => sendText(c)}
            onReplay={onReplay}
          />

          {/* hero mic — always dominant when starting out */}
          {hero && (
            <div className="flex flex-col items-center gap-2 px-6 pb-3 animate-fade-up">
              <MicButton state={speechState} onClick={onMic} lang={lang} size="lg" />
              <p className="text-center text-[13px] font-semibold text-mute">{ui(lang, "tapMicHint")}</p>
            </div>
          )}

          {/* big guided action tiles — no need to know what to say */}
          <div className="grid shrink-0 grid-cols-4 gap-2 px-4 pb-3">
            {TILES[lang].map((t) => {
              const meta = TILE_META[t.key];
              const Icon = meta.icon;
              return (
                <button
                  key={t.key}
                  onClick={() => onTile(t.say)}
                  className={`flex flex-col items-center gap-1.5 rounded-3xl border bg-panel/80 px-1 py-3 backdrop-blur transition-transform active:scale-95 ${meta.cls.split(" ").filter((c) => c.startsWith("border")).join(" ")}`}
                >
                  <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${meta.cls}`}>
                    <Icon size={21} strokeWidth={2.4} />
                  </span>
                  <span className="text-center text-[11px] font-bold leading-tight text-ink">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* input row */}
          <div className="px-4 pb-3">
            <div className="flex items-center gap-3">
              <div
                className="flex h-14 flex-1 items-center rounded-full border border-white/10 bg-panel/90 pl-4 pr-1.5 backdrop-blur transition-all focus-within:border-neon/60"
                style={{ boxShadow: "0 10px 30px -12px rgba(0,0,0,0.8)" }}
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { voiceSessionRef.current = false; sendText(input); setInput(""); } }}
                  placeholder={ui(lang, "typeHere")}
                  aria-label={ui(lang, "typeHere")}
                  className="h-full flex-1 bg-transparent text-base font-medium text-ink outline-none placeholder:text-mute/60"
                />
                <button
                  onClick={() => { voiceSessionRef.current = false; sendText(input); setInput(""); }}
                  disabled={!input.trim()}
                  aria-label={ui(lang, "send")}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-[linear-gradient(135deg,#a78bfa,#22d3ee)] text-black active:scale-90 disabled:opacity-30"
                >
                  <SendHorizonal size={18} strokeWidth={2.5} />
                </button>
              </div>
              {!hero && (
                <button
                  onClick={onMic}
                  aria-label={listening ? ui(lang, "listening") : ui(lang, "tapToSpeak")}
                  className="relative shrink-0 transition-transform active:scale-90"
                >
                  {listening && <span className="pulse-ring absolute inset-0 rounded-full bg-neon" aria-hidden />}
                  <MicOrb listening={listening} speaking={speechState === "speaking"} size={58} iconSize={24} minimal />
                </button>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          {tab === "report" && <Dashboard lang={lang} refreshKey={refreshKey} onRemindersChange={loadReminderCount} />}
          {tab === "hisaab" && <Transactions lang={lang} refreshKey={refreshKey} />}
          {tab === "stock" && <StockTab lang={lang} refreshKey={refreshKey} />}

          {/* floating mic — voice is always one tap away */}
          <button
            onClick={onMic}
            aria-label={ui(lang, "tapToSpeak")}
            className="absolute bottom-24 right-4 z-30 transition-transform active:scale-90"
          >
            {listening && <span className="pulse-ring absolute inset-0 rounded-full bg-neon" aria-hidden />}
            <MicOrb listening={listening} speaking={speechState === "speaking"} size={64} iconSize={26} />
          </button>
        </div>
      )}

      <BottomNav tab={tab} onTab={setTab} lang={lang} reminderCount={reminderCount} />
      <LanguageSheet open={showLang} current={lang} onSelect={changeLang} onClose={() => setShowLang(false)} />
    </div>
  );
}

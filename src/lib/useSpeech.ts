"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Lang, LANGS } from "./i18n";

export type SpeechState = "idle" | "listening" | "speaking";

// Minimal typing for the Web Speech API
interface SRResult {
  isFinal: boolean;
  [index: number]: { transcript: string };
}
interface SREvent {
  resultIndex: number;
  results: { length: number; [index: number]: SRResult };
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

export interface SpeechCallbacks {
  onFinal: (text: string) => void;
  onInterim?: (text: string) => void;
  onError?: (kind: "blocked" | "nospeech" | "network" | "other") => void;
}

export function useSpeech(lang: Lang, cb: SpeechCallbacks) {
  const [state, setState] = useState<SpeechState>("idle");
  const [supported, setSupported] = useState(true);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cbRef = useRef(cb);
  cbRef.current = cb;
  const langRef = useRef(lang);
  langRef.current = lang;
  const wantListenRef = useRef(false);

  useEffect(() => {
    const ok = typeof window !== "undefined" && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    setSupported(ok);
    // warm up native voices (loaded async in many browsers)
    const load = () => window.speechSynthesis?.getVoices();
    load();
    window.speechSynthesis?.addEventListener?.("voiceschanged", load);
    return () => window.speechSynthesis?.removeEventListener?.("voiceschanged", load);
  }, []);

  const beep = useCallback((freq = 880, dur = 0.09) => {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.02);
      osc.onended = () => ctx.close();
    } catch { /* audio not available */ }
  }, []);

  const stopListening = useCallback(() => {
    wantListenRef.current = false;
    try { recRef.current?.stop(); } catch { /* noop */ }
    setState((s) => (s === "listening" ? "idle" : s));
  }, []);

  const startListening = useCallback(() => {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) { setSupported(false); return false; }
    try { recRef.current?.abort(); } catch { /* noop */ }
    window.speechSynthesis?.cancel();
    try { audioRef.current?.pause(); } catch { /* noop */ }

    const rec = new Ctor();
    recRef.current = rec;
    rec.lang = LANGS.find((l) => l.code === langRef.current)?.speechLang ?? "en-IN";
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    wantListenRef.current = true;

    let gotFinal = false;
    rec.onstart = () => { setState("listening"); beep(); navigator.vibrate?.(20); };
    rec.onresult = (e: SREvent) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) {
          gotFinal = true;
          cbRef.current.onFinal(r[0].transcript);
        } else {
          interim += r[0].transcript;
        }
      }
      if (interim) cbRef.current.onInterim?.(interim);
    };
    rec.onerror = (e) => {
      wantListenRef.current = false;
      setState("idle");
      if (e.error === "not-allowed" || e.error === "service-not-allowed") cbRef.current.onError?.("blocked");
      else if (e.error === "no-speech" || e.error === "audio-capture") cbRef.current.onError?.("nospeech");
      else if (e.error === "network") cbRef.current.onError?.("network");
      else cbRef.current.onError?.("other");
    };
    rec.onend = () => {
      setState((s) => (s === "listening" ? "idle" : s));
      if (!gotFinal && wantListenRef.current) wantListenRef.current = false;
    };
    try {
      rec.start();
      return true;
    } catch {
      setState("idle");
      cbRef.current.onError?.("other");
      return false;
    }
  }, [beep]);

  // Native speechSynthesis fallback — best-effort voice per language
  const speakNative = useCallback((text: string, speakLang: Lang, onDone: () => void) => {
    if (!window.speechSynthesis) { onDone(); return; }
    window.speechSynthesis.cancel();
    const target = LANGS.find((l) => l.code === speakLang)?.speechLang ?? "en-IN";
    const prefix = target.split("-")[0];
    const voices = window.speechSynthesis.getVoices();
    const matching = voices.filter((v) => v.lang?.toLowerCase().startsWith(prefix));
    const voice =
      matching.find((v) => /google/i.test(v.name)) ??
      matching.find((v) => !v.localService) ??
      matching[0] ??
      voices.find((v) => v.lang?.startsWith("en"));

    const chunks = text.replace(/[₹]/g, " ₹").split(/(?<=[.!?।])\s+/).filter(Boolean).slice(0, 4);
    if (chunks.length === 0) { onDone(); return; }
    let idx = 0;
    const next = () => {
      if (idx >= chunks.length) { onDone(); return; }
      const u = new SpeechSynthesisUtterance(chunks[idx]);
      u.lang = target;
      if (voice) u.voice = voice;
      u.rate = 0.92;
      u.pitch = 1.02;
      u.onend = () => { idx++; next(); };
      u.onerror = () => { idx++; next(); };
      window.speechSynthesis.speak(u);
    };
    next();
  }, []);

  // Primary: server neural TTS (clear, native voice for every language).
  // Fallback: browser speechSynthesis when offline / upstream fails.
  const speak = useCallback(
    (text: string, speakLang: Lang, onDone?: () => void) => {
      if (typeof window === "undefined") { onDone?.(); return; }
      window.speechSynthesis?.cancel();
      try { audioRef.current?.pause(); } catch { /* noop */ }

      let finished = false;
      const finish = () => {
        if (!finished) {
          finished = true;
          setState((s) => (s === "speaking" ? "idle" : s));
          onDone?.();
        }
      };

      setState("speaking");
      const url = `/api/tts?lang=${speakLang}&text=${encodeURIComponent(text.slice(0, 500))}`;
      let audio = audioRef.current;
      if (!audio) {
        audio = new Audio();
        audioRef.current = audio;
      }
      audio.onended = finish;
      audio.onerror = () => speakNative(text, speakLang, finish);
      audio.src = url;
      const p = audio.play();
      if (p) p.catch(() => speakNative(text, speakLang, finish));
      // safety net for stalled playback
      setTimeout(() => { if (!finished && audio && audio.paused && !audio.src.startsWith("blob:")) finish(); }, 25000);
    },
    [speakNative]
  );

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel();
    try { audioRef.current?.pause(); } catch { /* noop */ }
    setState((s) => (s === "speaking" ? "idle" : s));
  }, []);

  return { state, supported, startListening, stopListening, speak, stopSpeaking };
}

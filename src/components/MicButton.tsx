"use client";

import { Mic } from "lucide-react";
import type { SpeechState } from "@/lib/useSpeech";
import { ui, Lang } from "@/lib/i18n";

// ── The glowing mic orb: rotating conic neon ring + orbiting sparks ──
export function MicOrb({
  listening,
  speaking,
  size = 84,
  iconSize = 34,
  minimal = false,
}: {
  listening: boolean;
  speaking?: boolean;
  size?: number;
  iconSize?: number;
  minimal?: boolean;
}) {
  return (
    <div className="relative" style={{ width: size, height: size }}>
      {/* rotating conic neon ring */}
      <div className="neon-ring spin-slow absolute rounded-full" style={{ inset: -size * 0.09 }} />
      {!minimal && (
        <>
          {/* orbiting sparks */}
          <div className="spin-rev absolute rounded-full" style={{ inset: -size * 0.2 }}>
            <span
              className="absolute left-1/2 top-0 -translate-x-1/2 rounded-full bg-cyber"
              style={{ width: 5, height: 5, boxShadow: "0 0 10px 2px rgba(34,211,238,0.9)" }}
            />
          </div>
          <div className="spin-slow absolute rounded-full" style={{ inset: -size * 0.28, animationDuration: "8s" }}>
            <span
              className="absolute left-1/2 top-0 -translate-x-1/2 rounded-full bg-gold"
              style={{ width: 4, height: 4, boxShadow: "0 0 10px 2px rgba(255,214,10,0.9)" }}
            />
          </div>
        </>
      )}
      {/* core orb */}
      <div
        className={`absolute inset-0 flex items-center justify-center rounded-full transition-all duration-300 ${
          listening
            ? "bg-[linear-gradient(140deg,#ffb300,#ff5e3a_60%,#e11d48)]"
            : speaking
              ? "border border-cyber/60 bg-[radial-gradient(circle_at_32%_26%,#16323c,#0a0a18_75%)]"
              : "border border-neon/50 bg-[radial-gradient(circle_at_32%_26%,#3b2b17,#0b0b18_74%)]"
        }`}
        style={{
          boxShadow: listening
            ? "0 0 34px rgba(255,120,0,0.75), 0 0 90px rgba(255,94,58,0.35), inset 0 2px 10px rgba(255,255,255,0.25)"
            : speaking
              ? "0 0 24px rgba(34,211,238,0.5), 0 0 60px rgba(34,211,238,0.2)"
              : "0 0 22px rgba(255,149,0,0.35), 0 0 60px rgba(255,149,0,0.12), inset 0 2px 8px rgba(255,255,255,0.08)",
        }}
      >
        {/* glass highlight */}
        <span className="pointer-events-none absolute left-[14%] top-[9%] h-[34%] w-[46%] rounded-full bg-white/12 blur-[6px]" aria-hidden />
        {listening ? (
          <span className="flex items-center gap-[4px]" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className="wave-bar rounded-full bg-white"
                style={{ width: Math.max(3, size * 0.045), height: size * 0.32, animationDelay: `${i * 0.12}s`, boxShadow: "0 0 8px rgba(255,255,255,0.8)" }}
              />
            ))}
          </span>
        ) : (
          <Mic
            size={iconSize}
            strokeWidth={2.3}
            className={speaking ? "text-cyber" : "text-neon"}
            style={{ filter: speaking ? "drop-shadow(0 0 8px rgba(34,211,238,0.9))" : "drop-shadow(0 0 8px rgba(255,149,0,0.9))" }}
          />
        )}
      </div>
    </div>
  );
}

export default function MicButton({
  state,
  onClick,
  lang,
  size = "lg",
  showLabel = true,
  disabled,
}: {
  state: SpeechState;
  onClick: () => void;
  lang: Lang;
  size?: "lg" | "md";
  showLabel?: boolean;
  disabled?: boolean;
}) {
  const listening = state === "listening";
  const speaking = state === "speaking";
  const dim = size === "lg" ? 92 : 62;
  return (
    <div className="relative flex flex-col items-center gap-2">
      <div className="relative">
        {listening && (
          <>
            <span className="pulse-ring absolute inset-0 rounded-full bg-neon" aria-hidden />
            <span className="pulse-ring delay absolute inset-0 rounded-full bg-neonhot" aria-hidden />
          </>
        )}
        <button
          onClick={onClick}
          disabled={disabled}
          aria-label={listening ? ui(lang, "listening") : ui(lang, "tapToSpeak")}
          className={`relative block rounded-full transition-transform active:scale-90 disabled:opacity-50 ${!listening && !speaking ? "breathe" : ""}`}
        >
          <MicOrb listening={listening} speaking={speaking} size={dim} iconSize={size === "lg" ? 38 : 26} />
        </button>
      </div>
      {showLabel && (
        <span className={`text-xs font-bold tracking-wide ${listening ? "text-neon text-glow-neon" : speaking ? "text-cyber" : "text-mute"}`}>
          {listening ? ui(lang, "listening") : speaking ? ui(lang, "processing") : ui(lang, "tapToSpeak")}
        </span>
      )}
    </div>
  );
}

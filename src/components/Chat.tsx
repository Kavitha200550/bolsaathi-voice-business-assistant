"use client";

import { useEffect, useRef } from "react";
import { Check, X, Volume2, Sparkles, TrendingUp, ListChecks, AlertTriangle } from "lucide-react";
import type { Card } from "@/lib/engine";
import { ui, Lang } from "@/lib/i18n";

export interface Msg {
  id: number;
  role: "user" | "bot";
  text: string;
  card?: Card;
}

export default function Chat({
  messages, lang, interim, processing, activeConfirmId,
  onConfirm, onCancel, chips, onChip, onReplay,
}: {
  messages: Msg[];
  lang: Lang;
  interim: string;
  processing: boolean;
  activeConfirmId: number | null;
  onConfirm: () => void;
  onCancel: () => void;
  chips: string[];
  onChip: (c: string) => void;
  onReplay: (text: string) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, interim, processing]);

  return (
    <div ref={scrollRef} className="nice-scroll flex-1 overflow-y-auto px-4 pt-3 pb-2" role="log" aria-live="polite">
      <div className="flex flex-col gap-3">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"} animate-fade-up`}>
            {m.role === "bot" && (
              <div
                className="mr-2 mt-1 h-9 w-9 shrink-0 rounded-full bg-[linear-gradient(135deg,#a78bfa,#22d3ee)] flex items-center justify-center text-void"
                style={{ boxShadow: "0 0 14px rgba(167,139,250,0.5)" }}
              >
                <Sparkles size={16} strokeWidth={2.5} />
              </div>
            )}
            <div className={`max-w-[82%] ${m.role === "user" ? "order-1" : ""}`}>
              <div
                className={`rounded-3xl px-4 py-3.5 text-base leading-relaxed ${
                  m.role === "user"
                    ? "rounded-br-md bg-[linear-gradient(135deg,#ff9500,#ff5e3a)] text-white"
                    : "rounded-bl-md border border-white/10 bg-panel/85 text-ink backdrop-blur"
                }`}
                style={m.role === "user" ? { boxShadow: "0 8px 26px -8px rgba(255,110,0,0.55)" } : undefined}
              >
                {m.text}
                {m.role === "bot" && (
                  <button
                    onClick={() => onReplay(m.text)}
                    aria-label="Speak again"
                    className="ml-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-cyber/15 text-cyber align-middle active:scale-90"
                  >
                    <Volume2 size={13} />
                  </button>
                )}
              </div>

              {m.card && (
                <div
                  className={`mt-2 rounded-3xl border bg-panel/90 p-4 backdrop-blur ${
                    m.card.kind === "confirm" ? "border-neon/40" : "border-white/10"
                  }`}
                  style={m.card.kind === "confirm" ? { boxShadow: "0 0 28px rgba(255,149,0,0.18)" } : { boxShadow: "0 10px 30px -14px rgba(0,0,0,0.8)" }}
                >
                  <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-mute">
                    {m.card.kind === "confirm" && <ListChecks size={13} className="text-neon" />}
                    {m.card.kind === "report" && <TrendingUp size={13} className="text-neonlime" />}
                    {m.card.kind === "list" && <ListChecks size={13} className="text-cyber" />}
                    {m.card.title}
                  </div>
                  {m.card.big && (
                    <div className="font-display text-glow-gold text-4xl font-bold text-gold">{m.card.big}</div>
                  )}
                  {m.card.subtitle && <div className="text-xs font-medium text-mute">{m.card.subtitle}</div>}
                  {m.card.rows && m.card.rows.length > 0 && (
                    <div className="mt-2 divide-y divide-white/6">
                      {m.card.rows.map((r, i) => (
                        <div key={i} className="flex items-center justify-between py-2 text-sm">
                          <span className="text-mute">{r.label}</span>
                          <span className={`font-bold ${r.warn ? "flex items-center gap-1 text-neonrose" : "text-ink"}`}>
                            {r.warn && <AlertTriangle size={13} />}
                            {r.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {m.card.kind === "confirm" && m.id === activeConfirmId && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        onClick={onConfirm}
                        className="flex items-center justify-center gap-1.5 rounded-2xl bg-neonlime px-3 py-4 text-base font-extrabold text-black active:scale-95"
                        style={{ boxShadow: "0 0 22px rgba(163,230,53,0.4)" }}
                      >
                        <Check size={19} strokeWidth={3} /> {ui(lang, "confirm")}
                      </button>
                      <button
                        onClick={onCancel}
                        className="flex items-center justify-center gap-1.5 rounded-2xl border-2 border-neonrose/50 bg-transparent px-3 py-4 text-base font-bold text-neonrose active:scale-95"
                      >
                        <X size={19} strokeWidth={3} /> {ui(lang, "cancel")}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        {interim && (
          <div className="flex justify-end animate-fade-up">
            <div className="max-w-[82%] rounded-3xl rounded-br-md border border-gold/40 bg-gold/10 px-4 py-3 text-[15px] italic text-gold">
              {interim}…
            </div>
          </div>
        )}

        {processing && (
          <div className="flex justify-start animate-fade-up">
            <div
              className="mr-2 mt-1 h-9 w-9 shrink-0 rounded-full bg-[linear-gradient(135deg,#a78bfa,#22d3ee)] flex items-center justify-center text-void"
              style={{ boxShadow: "0 0 14px rgba(167,139,250,0.5)" }}
            >
              <Sparkles size={16} strokeWidth={2.5} />
            </div>
            <div className="flex items-center gap-1.5 rounded-3xl rounded-bl-md border border-white/10 bg-panel/85 px-5 py-4">
              {[0, 1, 2].map((i) => (
                <span key={i} className="typing-dot h-2 w-2 rounded-full bg-neon" style={{ animationDelay: `${i * 0.18}s` }} />
              ))}
            </div>
          </div>
        )}
      </div>

      {chips.length > 0 && !processing && (
        <div className="mt-4">
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-mute">{ui(lang, "trySaying")}</div>
          <div className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <button
                key={c}
                onClick={() => onChip(c)}
                className="rounded-full border border-gold/30 bg-gold/8 px-3.5 py-2 text-[13px] font-semibold text-gold active:scale-95"
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

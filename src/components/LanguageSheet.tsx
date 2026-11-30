"use client";

import { X, Check, Languages } from "lucide-react";
import { LANGS, Lang, ui } from "@/lib/i18n";

export default function LanguageSheet({
  open, current, onSelect, onClose,
}: {
  open: boolean;
  current: Lang;
  onSelect: (l: Lang) => void;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center" role="dialog" aria-modal="true">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/70 backdrop-blur-[3px] animate-fade-up" />
      <div
        className="relative w-full rounded-t-[28px] border-t border-neon/25 bg-panel px-5 pb-8 pt-4 animate-fade-up"
        style={{ boxShadow: "0 -20px 60px rgba(0,0,0,0.8), 0 -1px 30px rgba(255,149,0,0.15)" }}
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/15" />
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-cyber/15 text-cyber">
              <Languages size={18} />
            </span>
            <h2 className="font-display text-xl font-bold text-ink">{ui(current, "chooseLanguage")}</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-full bg-white/6 p-2 text-mute active:scale-90">
            <X size={18} />
          </button>
        </div>
        <div className="flex flex-col gap-2.5">
          {LANGS.map((l) => {
            const active = l.code === current;
            return (
              <button
                key={l.code}
                onClick={() => onSelect(l.code)}
                className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3.5 text-left transition-all active:scale-[0.98] ${
                  active ? "border-neon bg-neon/10" : "border-white/8 bg-white/4"
                }`}
                style={active ? { boxShadow: "0 0 24px rgba(255,149,0,0.25)" } : undefined}
              >
                <span>
                  <span className={`block text-lg font-bold ${active ? "text-neon text-glow-neon" : "text-ink"}`}>{l.native}</span>
                  <span className="block text-xs text-mute">{l.name} · {l.hint}</span>
                </span>
                {active && (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-neon text-black" style={{ boxShadow: "0 0 14px rgba(255,149,0,0.7)" }}>
                    <Check size={16} strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

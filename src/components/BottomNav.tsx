"use client";

import { Mic2, BarChart3, BookOpen, Boxes } from "lucide-react";
import { ui, Lang } from "@/lib/i18n";

export type Tab = "home" | "report" | "hisaab" | "stock";

export default function BottomNav({
  tab, onTab, lang, reminderCount,
}: {
  tab: Tab;
  onTab: (t: Tab) => void;
  lang: Lang;
  reminderCount: number;
}) {
  const items: { key: Tab; icon: typeof Mic2; label: string; badge?: number }[] = [
    { key: "home", icon: Mic2, label: ui(lang, "tabHome") },
    { key: "report", icon: BarChart3, label: ui(lang, "dashboardTitle"), badge: reminderCount },
    { key: "hisaab", icon: BookOpen, label: ui(lang, "tabHisaab") },
    { key: "stock", icon: Boxes, label: ui(lang, "tabStock") },
  ];
  return (
    <nav className="relative z-20 border-t border-white/8 bg-panel/90 backdrop-blur-md">
      <div className="grid grid-cols-4">
        {items.map(({ key, icon: Icon, label, badge }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              onClick={() => onTab(key)}
              aria-label={label}
              className={`relative flex flex-col items-center gap-1 py-2.5 pb-[max(0.6rem,env(safe-area-inset-bottom))] transition-colors ${
                active ? "text-neon" : "text-mute"
              }`}
            >
              <span
                className={`relative rounded-2xl px-5 py-1.5 ${active ? "bg-neon/12" : ""}`}
                style={active ? { boxShadow: "0 0 18px rgba(255,149,0,0.25)" } : undefined}
              >
                <Icon size={24} strokeWidth={active ? 2.6 : 2} style={active ? { filter: "drop-shadow(0 0 6px rgba(255,149,0,0.8))" } : undefined} />
                {badge != null && badge > 0 && (
                  <span className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-neonrose px-1 text-[10px] font-extrabold text-black">
                    {badge}
                  </span>
                )}
              </span>
              <span className={`text-[11px] leading-none ${active ? "font-bold" : "font-medium"}`}>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { Wallet, Receipt, HandCoins, AlertTriangle, Bell, BellRing, RefreshCw, Check } from "lucide-react";
import { ui, Lang, fmtRs, unitLabel } from "@/lib/i18n";

export interface DashData {
  todaySales: number;
  todayCount: number;
  totalTx: number;
  pendingUdhaar: number;
  topDebtors: { name: string; amount: number }[];
  week: { day: number; total: number }[];
  productsCount: number;
  lowStock: { id: number; names: Record<Lang, string>; name: string; stock: number; unit: string }[];
  stockValue: number;
  remindersCount: number;
  upcoming: { id: number; text: string; dueAt: string }[];
}

interface Reminder { id: number; text: string; dueAt: string; done: boolean }

const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

const cardCls = "rounded-[28px] border border-white/8 bg-panel/80 backdrop-blur";
const cardShadow = { boxShadow: "0 14px 40px -18px rgba(0,0,0,0.85)" };

export default function Dashboard({
  lang, refreshKey, onRemindersChange,
}: {
  lang: Lang;
  refreshKey: number;
  onRemindersChange?: () => void;
}) {
  const [data, setData] = useState<DashData | null>(null);
  const [rems, setRems] = useState<Reminder[]>([]);
  const [spinning, setSpinning] = useState(false);

  const load = useCallback(async () => {
    try {
      const [d, r] = await Promise.all([fetch("/api/dashboard"), fetch("/api/reminders")]);
      if (d.ok) setData(await d.json());
      if (r.ok) setRems(((await r.json()).reminders as Reminder[]).filter((x) => !x.done));
    } catch { /* offline */ }
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  const refresh = async () => {
    setSpinning(true);
    await load();
    setTimeout(() => setSpinning(false), 500);
  };

  const toggleReminder = async (id: number) => {
    setRems((prev) => prev.filter((r) => r.id !== id));
    await fetch("/api/reminders", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, done: true }),
    });
    onRemindersChange?.();
  };

  const whenLabel = (iso: string) => {
    const d = new Date(iso);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const that = new Date(d); that.setHours(0, 0, 0, 0);
    const diff = Math.round((that.getTime() - today.getTime()) / 86400000);
    const time = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
    if (diff <= 0) return `${ui(lang, "today")} · ${time}`;
    if (diff === 1) return `${ui(lang, "tomorrow")} · ${time}`;
    return `${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · ${time}`;
  };

  const maxWeek = Math.max(1, ...(data?.week.map((w) => w.total) ?? [1]));

  return (
    <div className="nice-scroll flex-1 overflow-y-auto px-4 pb-6 pt-3">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold text-ink">{ui(lang, "dashboardTitle")}</h2>
        <button onClick={refresh} aria-label={ui(lang, "refresh")} className="rounded-full border border-white/10 bg-panel p-3 text-mute active:scale-90">
          <RefreshCw size={18} className={spinning ? "animate-spin" : ""} />
        </button>
      </div>

      {!data ? (
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-[28px] bg-panel/70" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {/* hero: today's sale — the number that matters most */}
          <div
            className="animate-pop-in overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#ff9500,#ff5e3a_55%,#e11d48)] p-6 text-white"
            style={{ boxShadow: "0 0 40px rgba(255,110,0,0.4), 0 18px 40px -14px rgba(0,0,0,0.8)" }}
          >
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-white/85">
              <Wallet size={15} /> {ui(lang, "todaySale")}
            </span>
            <div className="font-display mt-1 text-6xl font-extrabold tracking-tight" style={{ textShadow: "0 2px 22px rgba(0,0,0,0.35)" }}>
              {fmtRs(data.todaySales)}
            </div>
            <div className="mt-1.5 text-sm font-medium text-white/85">
              {data.todayCount} {ui(lang, "transactions").toLowerCase()} · {ui(lang, "today").toLowerCase()}
            </div>
          </div>

          {/* udhaar + total transactions — two big simple cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className={`${cardCls} p-4`} style={cardShadow}>
              <HandCoins size={20} className="mb-2 text-neonrose" style={{ filter: "drop-shadow(0 0 7px rgba(251,94,126,0.7))" }} />
              <div className="font-display text-3xl font-bold text-ink">{fmtRs(data.pendingUdhaar)}</div>
              <div className="mt-0.5 text-xs font-semibold leading-tight text-mute">{ui(lang, "pendingUdhaar")}</div>
            </div>
            <div className={`${cardCls} p-4`} style={cardShadow}>
              <Receipt size={20} className="mb-2 text-cyber" style={{ filter: "drop-shadow(0 0 7px rgba(34,211,238,0.7))" }} />
              <div className="font-display text-3xl font-bold text-ink">{data.totalTx}</div>
              <div className="mt-0.5 text-xs font-semibold leading-tight text-mute">{ui(lang, "totalTx")} {ui(lang, "transactions").toLowerCase()}</div>
            </div>
          </div>

          {/* reminders — interactive, tap check to finish */}
          <div className={`${cardCls} p-4`} style={cardShadow}>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-mute">
              <Bell size={14} className="text-neonviolet" /> {ui(lang, "upcomingReminders")}
            </div>
            {rems.length === 0 ? (
              <div className="py-1 text-sm text-mute">{ui(lang, "noReminders")}</div>
            ) : (
              <div className="flex flex-col gap-2">
                {rems.slice(0, 4).map((r) => {
                  const overdue = new Date(r.dueAt) < new Date();
                  return (
                    <div key={r.id} className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/4 px-3 py-2.5">
                      <span className={`shrink-0 ${overdue ? "text-neonrose" : "text-neonviolet"}`}>
                        {overdue ? <BellRing size={17} /> : <Bell size={17} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold text-ink">{r.text}</div>
                        <div className={`text-[11px] font-semibold ${overdue ? "text-neonrose" : "text-mute"}`}>{whenLabel(r.dueAt)}</div>
                      </div>
                      <button
                        onClick={() => toggleReminder(r.id)}
                        aria-label={ui(lang, "done")}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-neonlime/50 text-neonlime active:scale-90 active:bg-neonlime active:text-black"
                      >
                        <Check size={17} strokeWidth={3} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* low stock */}
          <div className={`${cardCls} p-4`} style={cardShadow}>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-mute">
              <AlertTriangle size={14} className="text-neonrose" /> {ui(lang, "lowStock")}
            </div>
            {data.lowStock.length === 0 ? (
              <div className="py-1 text-sm font-semibold text-neonlime">{ui(lang, "allGood")}</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {data.lowStock.map((p) => (
                  <span key={p.id} className="rounded-full border border-neonrose/40 bg-neonrose/10 px-3 py-1.5 text-xs font-bold text-neonrose">
                    {p.names?.[lang] || p.name} · {p.stock} {unitLabel(p.unit, lang)}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* udhaar list */}
          <div className={`${cardCls} p-4`} style={cardShadow}>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-mute">
              <HandCoins size={14} className="text-neon" /> {ui(lang, "topUdhaar")}
            </div>
            {data.topDebtors.length === 0 ? (
              <div className="py-1 text-sm font-semibold text-neonlime">✓ 0</div>
            ) : (
              <div className="divide-y divide-white/6">
                {data.topDebtors.map((d) => (
                  <div key={d.name} className="flex items-center justify-between py-2.5">
                    <span className="flex items-center gap-2.5 text-[15px] font-semibold text-ink">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-neonviolet/40 bg-neonviolet/12 font-display text-base font-bold text-neonviolet">
                        {d.name.charAt(0)}
                      </span>
                      {d.name}
                    </span>
                    <span className="font-display text-lg font-bold text-neonrose">{fmtRs(d.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* weekly chart */}
          <div className={`${cardCls} p-4`} style={cardShadow}>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-mute">{ui(lang, "weeklySale")}</span>
              <span className="font-display text-glow-lime text-sm font-bold text-neonlime">
                {fmtRs(data.week.reduce((a, w) => a + w.total, 0))}
              </span>
            </div>
            <div className="flex h-28 items-end gap-2">
              {data.week.map((w, i) => {
                const isToday = i === data.week.length - 1;
                const h = Math.max(6, Math.round((w.total / maxWeek) * 100));
                return (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <span className={`text-[10px] font-bold ${w.total > 0 ? "text-ink" : "text-mute/40"}`}>
                      {w.total > 0 ? `₹${w.total >= 1000 ? `${(w.total / 1000).toFixed(1)}k` : w.total}` : ""}
                    </span>
                    <div
                      className={`w-full rounded-t-xl rounded-b-md transition-all ${
                        isToday ? "bg-[linear-gradient(to_top,#ff9500,#ffd60a)]" : "bg-[linear-gradient(to_top,rgba(34,211,238,0.25),rgba(167,139,250,0.55))]"
                      }`}
                      style={{ height: `${h}%`, boxShadow: isToday ? "0 0 18px rgba(255,170,0,0.5)" : undefined }}
                    />
                    <span className={`text-[10px] ${isToday ? "font-bold text-neon" : "font-medium text-mute"}`}>
                      {ui(lang, DAY_KEYS[w.day])}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

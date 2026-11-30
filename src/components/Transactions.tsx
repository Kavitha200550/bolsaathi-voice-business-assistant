"use client";

import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, HandCoins } from "lucide-react";
import { ui, Lang, fmtRs, unitLabel } from "@/lib/i18n";

interface Tx {
  id: number;
  type: string;
  productName: string | null;
  quantity: number | null;
  unit: string | null;
  amount: number;
  customerName: string | null;
  createdAt: string;
}

type Filter = "all" | "sale" | "credit" | "payment";

export default function Transactions({ lang, refreshKey }: { lang: Lang; refreshKey: number }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [txs, setTxs] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/transactions?filter=${filter}`)
      .then((r) => (r.ok ? r.json() : { transactions: [] }))
      .then((d) => { if (!cancelled) { setTxs(d.transactions); setLoading(false); } })
      .catch(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [filter, refreshKey]);

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: ui(lang, "all") },
    { key: "sale", label: ui(lang, "sales") },
    { key: "credit", label: ui(lang, "udhaar") },
    { key: "payment", label: ui(lang, "payments") },
  ];

  const dayLabel = (iso: string) => {
    const d = new Date(iso);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const that = new Date(d); that.setHours(0, 0, 0, 0);
    const diff = Math.round((today.getTime() - that.getTime()) / 86400000);
    if (diff === 0) return ui(lang, "today");
    if (diff === 1) return ui(lang, "yesterday");
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  };

  const groups: { label: string; items: Tx[] }[] = [];
  for (const t of txs) {
    const label = dayLabel(t.createdAt);
    const g = groups.find((x) => x.label === label);
    if (g) g.items.push(t);
    else groups.push({ label, items: [t] });
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="px-4 pt-3">
        <h2 className="font-display mb-2.5 text-2xl font-bold text-ink">{ui(lang, "historyTitle")}</h2>
        <div className="nice-scroll mb-2 flex gap-2 overflow-x-auto pb-1">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition-all active:scale-95 ${
                filter === f.key
                  ? "bg-neon text-black"
                  : "border border-white/10 bg-panel text-mute"
              }`}
              style={filter === f.key ? { boxShadow: "0 0 18px rgba(255,149,0,0.45)" } : undefined}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <div className="nice-scroll flex-1 overflow-y-auto px-4 pb-6">
        {loading ? (
          <div className="flex flex-col gap-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-3xl bg-panel/70" />)}</div>
        ) : txs.length === 0 ? (
          <div className="mt-10 text-center text-sm font-medium text-mute">{ui(lang, "noTransactions")}</div>
        ) : (
          groups.map((g) => (
            <div key={g.label} className="mb-3">
              <div className="sticky top-0 z-10 -mx-1 bg-void/85 px-1 py-1.5 text-[11px] font-bold uppercase tracking-widest text-mute backdrop-blur-sm">
                {g.label}
              </div>
              <div className="flex flex-col gap-2">
                {g.items.map((t) => (
                  <div key={t.id} className="animate-fade-up flex items-center gap-3 rounded-3xl border border-white/8 bg-panel/80 p-3.5">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                        t.type === "sale" ? "bg-neonlime/12 text-neonlime" : t.type === "credit" ? "bg-neonrose/12 text-neonrose" : "bg-cyber/12 text-cyber"
                      }`}
                    >
                      {t.type === "sale" ? <ArrowUpRight size={19} /> : t.type === "credit" ? <HandCoins size={19} /> : <ArrowDownLeft size={19} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-bold text-ink">
                        {t.type === "sale" ? t.productName ?? ui(lang, "sale") : t.customerName ?? ""}
                      </div>
                      <div className="text-xs font-medium text-mute">
                        {t.type === "sale" ? ui(lang, "sale") : t.type === "credit" ? ui(lang, "credit") : ui(lang, "payment")}
                        {t.quantity ? ` · ${t.quantity} ${unitLabel(t.unit, lang)}` : ""} ·{" "}
                        {new Date(t.createdAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}
                      </div>
                    </div>
                    <div className={`font-display text-lg font-bold ${t.type === "payment" ? "text-cyber" : t.type === "credit" ? "text-neonrose" : "text-neonlime"}`}>
                      {t.type === "credit" ? "" : t.type === "payment" ? "−" : "+"}{fmtRs(t.amount)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

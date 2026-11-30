"use client";

import { useEffect, useState } from "react";
import { Minus, Plus, PackagePlus, X, Boxes } from "lucide-react";
import { ui, Lang, fmtRs, unitLabel } from "@/lib/i18n";

interface Product {
  id: number;
  name: string;
  names: Record<Lang, string>;
  stock: number;
  unit: string;
  price: number;
  threshold: number;
}

const UNITS = ["kg", "g", "L", "ml", "pkt", "pc", "dozen"];

export default function StockTab({ lang, refreshKey }: { lang: Lang; refreshKey: number }) {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");
  const [unit, setUnit] = useState("kg");
  const [price, setPrice] = useState("");

  const load = async () => {
    try {
      const res = await fetch("/api/stock");
      if (res.ok) setItems((await res.json()).products);
    } catch { /* offline */ }
    setLoading(false);
  };
  useEffect(() => { load(); }, [refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const adjust = async (id: number, delta: number) => {
    setItems((prev) => prev.map((p) => (p.id === id ? { ...p, stock: Math.max(0, p.stock + delta) } : p)));
    await fetch("/api/stock", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, delta }) });
  };

  const addItem = async () => {
    if (!name.trim()) return;
    await fetch("/api/stock", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), quantity: Number(qty) || 0, unit, price: Number(price) || 0 }),
    });
    setAdding(false); setName(""); setQty(""); setPrice("");
    load();
  };

  const inputCls = "rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-[15px] font-semibold text-ink outline-none placeholder:text-mute/50 focus:border-neon/60";

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 pb-2 pt-3">
        <h2 className="font-display text-2xl font-bold text-ink">{ui(lang, "stockTitle")}</h2>
        <button
          onClick={() => setAdding(!adding)}
          className={`flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[13px] font-extrabold active:scale-95 ${
            adding ? "border border-white/15 bg-panel text-mute" : "bg-neon text-black"
          }`}
          style={adding ? undefined : { boxShadow: "0 0 18px rgba(255,149,0,0.4)" }}
        >
          {adding ? <X size={15} /> : <PackagePlus size={15} />} {adding ? ui(lang, "cancel") : ui(lang, "addItem")}
        </button>
      </div>

      {adding && (
        <div className="mx-4 mb-3 rounded-3xl border border-neon/30 bg-panel/90 p-4 animate-pop-in" style={{ boxShadow: "0 0 30px rgba(255,149,0,0.15)" }}>
          <div className="grid grid-cols-2 gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={ui(lang, "itemName")} className={`col-span-2 ${inputCls}`} />
            <input value={qty} onChange={(e) => setQty(e.target.value)} placeholder={ui(lang, "quantity")} inputMode="numeric" className={inputCls} />
            <input value={price} onChange={(e) => setPrice(e.target.value)} placeholder={ui(lang, "price")} inputMode="numeric" className={inputCls} />
            <div className="col-span-2 flex flex-wrap gap-1.5">
              {UNITS.map((u) => (
                <button
                  key={u} onClick={() => setUnit(u)}
                  className={`rounded-full px-3.5 py-2 text-xs font-bold ${unit === u ? "bg-gold text-black" : "bg-white/6 text-mute"}`}
                >
                  {unitLabel(u, lang)}
                </button>
              ))}
            </div>
            <button
              onClick={addItem}
              className="col-span-2 rounded-2xl bg-neonlime py-3.5 text-sm font-extrabold text-black active:scale-95"
              style={{ boxShadow: "0 0 22px rgba(163,230,53,0.35)" }}
            >
              {ui(lang, "save")}
            </button>
          </div>
        </div>
      )}

      <div className="nice-scroll flex-1 overflow-y-auto px-4 pb-6">
        {loading ? (
          <div className="flex flex-col gap-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-3xl bg-panel/70" />)}</div>
        ) : items.length === 0 ? (
          <div className="mt-10 text-center text-sm font-medium text-mute">{ui(lang, "noStock")}</div>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            {items.map((p) => {
              const low = p.stock <= p.threshold;
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-3 rounded-3xl border bg-panel/80 p-3.5 ${low ? "border-neonrose/40" : "border-white/8"}`}
                  style={low ? { boxShadow: "0 0 20px rgba(251,94,126,0.12)" } : undefined}
                >
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${low ? "bg-neonrose/12 text-neonrose" : "bg-neonlime/12 text-neonlime"}`}>
                    <Boxes size={19} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[15px] font-bold text-ink">{p.names?.[lang] || p.name}</span>
                      {low && <span className="rounded-full bg-neonrose px-2 py-0.5 text-[9px] font-extrabold uppercase text-black">{ui(lang, "low")}</span>}
                    </div>
                    <div className="text-xs font-medium text-mute">
                      {p.price > 0 ? `${fmtRs(p.price)}/${unitLabel(p.unit, lang)}` : "—"}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => adjust(p.id, -1)} aria-label="decrease" className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/6 text-ink active:scale-90">
                      <Minus size={16} strokeWidth={2.6} />
                    </button>
                    <div className="min-w-14 text-center">
                      <div className={`font-display text-xl font-bold leading-none ${low ? "text-neonrose" : "text-ink"}`}>{p.stock}</div>
                      <div className="text-[10px] font-bold uppercase text-mute">{unitLabel(p.unit, lang)}</div>
                    </div>
                    <button
                      onClick={() => adjust(p.id, 1)} aria-label="increase"
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-neon text-black active:scale-90"
                      style={{ boxShadow: "0 0 12px rgba(255,149,0,0.4)" }}
                    >
                      <Plus size={16} strokeWidth={2.6} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

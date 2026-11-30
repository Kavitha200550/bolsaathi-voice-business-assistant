import { NextResponse } from "next/server";
import { db } from "@/db";
import { products, transactions, reminders } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export async function GET() {
  try {
    const tx = await db.select().from(transactions).orderBy(desc(transactions.createdAt));
    const prods = await db.select().from(products);
    const rems = await db.select().from(reminders).where(eq(reminders.done, false));

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayTx = tx.filter((t) => new Date(t.createdAt) >= todayStart);
    const todaySales = todayTx.filter((t) => t.type === "sale").reduce((a, t) => a + t.amount, 0);

    const creditTotal = tx.filter((t) => t.type === "credit").reduce((a, t) => a + t.amount, 0);
    const paymentTotal = tx.filter((t) => t.type === "payment").reduce((a, t) => a + t.amount, 0);
    const pendingUdhaar = Math.max(0, creditTotal - paymentTotal);

    // per-customer udhaar
    const map = new Map<string, number>();
    for (const t of tx) {
      if (!t.customerName) continue;
      const cur = map.get(t.customerName) ?? 0;
      map.set(t.customerName, cur + (t.type === "credit" ? t.amount : t.type === "payment" ? -t.amount : 0));
    }
    const topDebtors = [...map.entries()]
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, amount]) => ({ name, amount }));

    // weekly sales (last 7 days, oldest → newest)
    const week: { day: number; total: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      const total = tx
        .filter((t) => t.type === "sale" && new Date(t.createdAt) >= d && new Date(t.createdAt) < next)
        .reduce((a, t) => a + t.amount, 0);
      week.push({ day: d.getDay(), total });
    }

    const lowStock = prods
      .filter((p) => p.stock <= p.threshold)
      .map((p) => ({ id: p.id, names: p.names, name: p.name, stock: p.stock, unit: p.unit }));

    const upcoming = rems
      .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())
      .slice(0, 4)
      .map((r) => ({ id: r.id, text: r.text, dueAt: r.dueAt }));

    return NextResponse.json({
      todaySales,
      todayCount: todayTx.length,
      totalTx: tx.length,
      pendingUdhaar,
      topDebtors,
      week,
      productsCount: prods.length,
      lowStock,
      stockValue: prods.reduce((a, p) => a + p.stock * p.price, 0),
      remindersCount: rems.length,
      upcoming,
    });
  } catch (e) {
    console.error("dashboard error", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}

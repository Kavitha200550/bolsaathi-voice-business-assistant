import { NextResponse } from "next/server";
import { db } from "@/db";
import { products, customers, transactions, reminders } from "@/db/schema";
import { gte, eq, sql } from "drizzle-orm";

// Idempotent seed — fills the shop with realistic sample data once.
export async function POST() {
  try {
    const existing = await db.select({ id: products.id }).from(products).limit(1);

    // Self-healing demo boost: if a new day has started and there are no
    // transactions today, drop in a few fresh ones so the dashboard is alive.
    if (existing.length > 0) {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayRows = await db.select({ id: transactions.id }).from(transactions)
        .where(gte(transactions.createdAt, todayStart)).limit(1);
      let boosted = false;
      if (todayRows.length === 0) {
        const boost: { productName: string; quantity: number; unit: string; amount: number; hour: number }[] = [
          { productName: "Milk", quantity: 4, unit: "L", amount: 112, hour: 8 },
          { productName: "Rice", quantity: 2, unit: "kg", amount: 80, hour: 9 },
          { productName: "Eggs", quantity: 6, unit: "pc", amount: 36, hour: 10 },
        ];
        for (const b of boost) {
          const d = new Date();
          d.setHours(Math.min(b.hour, new Date().getHours()), Math.floor(Math.random() * 50) + 5, 0, 0);
          await db.insert(transactions).values({
            type: "sale", productName: b.productName, quantity: b.quantity, unit: b.unit,
            amount: b.amount, lang: "en", createdAt: d,
          });
        }
        // refresh overdue demo reminders to tomorrow morning
        await db.execute(sql`DELETE FROM reminders WHERE done = false AND due_at < now() - interval '1 day'`);
        const active = await db.select({ id: reminders.id }).from(reminders)
          .where(eq(reminders.done, false)).limit(1);
        if (active.length === 0) {
          const t = new Date();
          t.setDate(t.getDate() + 1);
          t.setHours(8, 0, 0, 0);
          await db.insert(reminders).values({ text: "Order milk from dairy", dueAt: t });
        }
        boosted = true;
      }
      return NextResponse.json({ seeded: false, boosted });
    }

    await db.insert(products).values([
      { name: "Rice", names: { en: "Rice", hi: "चावल", kn: "ಅಕ್ಕಿ", ta: "அரிசி", te: "బియ్యం" },
        aliases: ["rice", "chawal", "chaval", "chaawal", "चावल", "चामल", "ಅಕ್ಕಿ", "akki", "அரிசி", "arisi", "బియ్యం", "biyyam"],
        stock: 45, unit: "kg", price: 40, threshold: 10 },
      { name: "Wheat Flour", names: { en: "Wheat Flour", hi: "गेहूं आटा", kn: "ಗೋಧಿ ಹಿಟ್ಟು", ta: "கோதுமை மாவு", te: "గోధుమ పిండి" },
        aliases: ["atta", "aata", "flour", "gehun", "wheat", "आटा", "गेहूं", "ಗೋಧಿ", "ಹಿಟ್ಟು", "hittu", "கோதுமை", "மாவு", "maavu", "గోధుమ", "పిండి", "pindi"],
        stock: 30, unit: "kg", price: 35, threshold: 8 },
      { name: "Sugar", names: { en: "Sugar", hi: "चीनी", kn: "ಸಕ್ಕರೆ", ta: "சர்க்கரை", te: "చక్కెర" },
        aliases: ["sugar", "cheeni", "chini", "चीनी", "ಸಕ್ಕರೆ", "sakkare", "சர்க்கரை", "sarkkarai", "చక్కెర", "chakkera", "panchasara"],
        stock: 12, unit: "kg", price: 45, threshold: 5 },
      { name: "Milk", names: { en: "Milk", hi: "दूध", kn: "ಹಾಲು", ta: "பால்", te: "పాలు" },
        aliases: ["milk", "doodh", "dudh", "दूध", "ಹಾಲು", "haalu", "halu", "பால்", "paal", "పాలు", "paalu"],
        stock: 20, unit: "L", price: 28, threshold: 6 },
      { name: "Tea Powder", names: { en: "Tea Powder", hi: "चाय पत्ती", kn: "ಚಹಾ", ta: "தேயிலை", te: "టీ పొడి" },
        aliases: ["tea", "chai", "chaya", "चाय", "ಚಹಾ", "chaha", "தேயிலை", "theyilai", "టీ", "tee"],
        stock: 15, unit: "pkt", price: 25, threshold: 5 },
      { name: "Cooking Oil", names: { en: "Cooking Oil", hi: "तेल", kn: "ಎಣ್ಣೆ", ta: "எண்ணெய்", te: "నూనె" },
        aliases: ["oil", "tel", "तेल", "ಎಣ್ಣೆ", "enne", "எண்ணெய்", "ennai", "నూనె", "noone", "nune"],
        stock: 4, unit: "L", price: 140, threshold: 5 },
      { name: "Toor Dal", names: { en: "Toor Dal", hi: "तूर दाल", kn: "ತೊಗರಿ ಬೇಳೆ", ta: "துவரம் பருப்பு", te: "కంది పప్పు" },
        aliases: ["dal", "daal", "toor", "arhar", "दाल", "दाल".slice(0), "तूर", "अरहर", "ತೊಗರಿ", "ಬೇಳೆ", "bele", "togari", "துவரம்", "பருப்பு", "paruppu", "కంది", "పప్పు", "pappu", "kandi"],
        stock: 18, unit: "kg", price: 120, threshold: 5 },
      { name: "Salt", names: { en: "Salt", hi: "नमक", kn: "ಉಪ್ಪು", ta: "உப்பு", te: "ఉప్పు" },
        aliases: ["salt", "namak", "नमक", "ಉಪ್ಪು", "uppu", "உப்பு", "ఉప్పు"],
        stock: 25, unit: "kg", price: 20, threshold: 5 },
      { name: "Soap", names: { en: "Soap", hi: "साबुन", kn: "ಸೋಪು", ta: "சோப்பு", te: "సబ్బు" },
        aliases: ["soap", "sabun", "saboon", "साबुन", "ಸೋಪು", "sopu", "சோப்பு", "సబ్బు", "sabbu"],
        stock: 40, unit: "pc", price: 25, threshold: 10 },
      { name: "Biscuits", names: { en: "Biscuits", hi: "बिस्कुट", kn: "ಬಿಸ್ಕೇಟ್", ta: "பிஸ்கட்", te: "బిస్కెట్" },
        aliases: ["biscuit", "biscuits", "biskut", "बिस्कुट", "बिस्किट", "ಬಿಸ್ಕೇಟ್", "bisket", "பிஸ்கட்", "బిస్కెట్"],
        stock: 60, unit: "pkt", price: 10, threshold: 15 },
      { name: "Onion", names: { en: "Onion", hi: "प्याज", kn: "ಈರುಳ್ಳಿ", ta: "வெங்காயம்", te: "ఉల్లిపాయ" },
        aliases: ["onion", "pyaz", "pyaaz", "kanda", "प्याज", "प्याज़", "कांदा", "ಈರುಳ್ಳಿ", "eerulli", "வெங்காயம்", "vengayam", "ఉల్లిపాయ", "ullipaya"],
        stock: 10, unit: "kg", price: 30, threshold: 5 },
      { name: "Eggs", names: { en: "Eggs", hi: "अंडे", kn: "ಮೊಟ್ಟೆ", ta: "முட்டை", te: "గుడ్లు" },
        aliases: ["egg", "eggs", "anda", "ande", "अंडा", "अंडे", "ಮೊಟ್ಟೆ", "motte", "முட்டை", "muttai", "గుడ్లు", "gudlu"],
        stock: 30, unit: "pc", price: 6, threshold: 12 },
    ]);

    await db.insert(customers).values([
      { name: "Ramesh Kumar" }, { name: "Lakshmi Devi" }, { name: "Abdul Khan" },
      { name: "Sita Bai" }, { name: "Murugan" },
    ]);

    // Transactions over the past 7 days
    type Tx = { type: string; productName?: string; quantity?: number; unit?: string; amount: number; customerName?: string; daysAgo: number; hour: number };
    const sale = (productName: string, quantity: number, unit: string, amount: number, daysAgo: number, hour: number): Tx =>
      ({ type: "sale", productName, quantity, unit, amount, daysAgo, hour });
    const T: Tx[] = [
      // 6 days ago
      sale("Rice", 5, "kg", 200, 6, 9), sale("Milk", 2, "L", 56, 6, 10), sale("Biscuits", 4, "pkt", 40, 6, 12),
      sale("Sugar", 2, "kg", 90, 6, 16), sale("Eggs", 6, "pc", 36, 6, 18),
      // 5 days ago
      sale("Wheat Flour", 5, "kg", 175, 5, 10), sale("Tea Powder", 2, "pkt", 50, 5, 11),
      sale("Milk", 3, "L", 84, 5, 8), sale("Onion", 2, "kg", 60, 5, 17), sale("Soap", 3, "pc", 75, 5, 19),
      // 4 days ago
      sale("Rice", 10, "kg", 400, 4, 9), sale("Toor Dal", 1, "kg", 120, 4, 13),
      sale("Cooking Oil", 1, "L", 140, 4, 15), sale("Biscuits", 6, "pkt", 60, 4, 18), sale("Salt", 2, "kg", 40, 4, 19),
      // 3 days ago
      sale("Milk", 4, "L", 112, 3, 8), sale("Sugar", 3, "kg", 135, 3, 11),
      sale("Eggs", 12, "pc", 72, 3, 12), sale("Rice", 2, "kg", 80, 3, 17),
      { type: "credit", amount: 200, customerName: "Ramesh Kumar", daysAgo: 3, hour: 14 },
      // 2 days ago
      sale("Wheat Flour", 3, "kg", 105, 2, 9), sale("Tea Powder", 1, "pkt", 25, 2, 10),
      sale("Onion", 3, "kg", 90, 2, 12), sale("Milk", 2, "L", 56, 2, 18), sale("Toor Dal", 2, "kg", 240, 2, 19),
      { type: "credit", amount: 150, customerName: "Lakshmi Devi", daysAgo: 2, hour: 13 },
      // yesterday
      sale("Rice", 5, "kg", 200, 1, 9), sale("Cooking Oil", 1, "L", 140, 1, 11),
      sale("Biscuits", 5, "pkt", 50, 1, 13), sale("Milk", 3, "L", 84, 1, 17), sale("Soap", 2, "pc", 50, 1, 18),
      { type: "credit", amount: 500, customerName: "Abdul Khan", daysAgo: 1, hour: 15 },
      { type: "payment", amount: 100, customerName: "Ramesh Kumar", daysAgo: 1, hour: 19 },
      // today
      sale("Milk", 5, "L", 140, 0, 8), sale("Rice", 2, "kg", 80, 0, 9),
      sale("Eggs", 6, "pc", 36, 0, 10), sale("Sugar", 1, "kg", 45, 0, 11),
      { type: "credit", amount: 80, customerName: "Sita Bai", daysAgo: 0, hour: 10 },
    ];
    for (const t of T) {
      const d = new Date();
      d.setDate(d.getDate() - t.daysAgo);
      d.setHours(t.hour, Math.floor(Math.random() * 50) + 5, 0, 0);
      await db.insert(transactions).values({
        type: t.type,
        productName: t.productName ?? null,
        quantity: t.quantity ?? null,
        unit: t.unit ?? null,
        amount: t.amount,
        customerName: t.customerName ?? null,
        lang: "hi",
        createdAt: d,
      });
    }

    const tomorrow8 = new Date(); tomorrow8.setDate(tomorrow8.getDate() + 1); tomorrow8.setHours(8, 0, 0, 0);
    const dayAfter10 = new Date(); dayAfter10.setDate(dayAfter10.getDate() + 2); dayAfter10.setHours(10, 0, 0, 0);
    const todayEve = new Date(); todayEve.setHours(18, 0, 0, 0);
    await db.insert(reminders).values([
      { text: "Order milk from dairy", dueAt: tomorrow8 },
      { text: "Pay supplier Sharma ji", dueAt: dayAfter10 },
      { text: "Cooking oil stock low — order 5 L", dueAt: todayEve },
    ]);

    return NextResponse.json({ seeded: true });
  } catch (e) {
    console.error("seed error", e);
    return NextResponse.json({ error: "failed", detail: String(e) }, { status: 500 });
  }
}

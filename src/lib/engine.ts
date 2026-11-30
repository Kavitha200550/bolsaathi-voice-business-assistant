// ─────────────────────────────────────────────────────────────
// BolSaathi engine — conversation state machine + DB writes.
// Every write goes through explicit confirmation. Nothing is
// ever saved automatically when uncertain.
// ─────────────────────────────────────────────────────────────
import { db } from "@/db";
import { products, transactions, reminders } from "@/db/schema";
import { sql, desc } from "drizzle-orm";
import { Lang, fmtRs, unitLabel } from "./i18n";
import {
  normalize, detectIntent, findAmounts, pickAmount, findQuantity,
  matchProduct, extractName, findDue, extractReminderTask, isYes, isNo,
  ProductLike, IntentName,
} from "./parser";

export interface Slots {
  productId?: number | null;
  productName?: string | null;
  quantity?: number | null;
  unit?: string | null;
  amount?: number | null;
  customer?: string | null;
  reminderText?: string | null;
  dueAt?: string | null;
}

export interface Pending {
  intent: IntentName;
  slots: Slots;
  stage: "slots" | "confirm";
  missing?: string;
}

export interface Card {
  kind: "confirm" | "report" | "list";
  title: string;
  big?: string;
  subtitle?: string;
  rows?: { label: string; value: string; warn?: boolean }[];
}

export interface BotReply { text: string; card?: Card }
export interface CommandResult { replies: BotReply[]; pending: Pending | null; refresh: boolean }

// ── Localized static strings used by the engine ──────────────
const S = {
  greeting: {
    en: "Namaste! How can I help? Record a sale, note udhaar, check stock or set a reminder — just speak.",
    hi: "नमस्ते! बताइए कैसे मदद करूँ? बिक्री, उधार, स्टॉक या याद — बस बोलिए।",
    kn: "ನಮಸ್ಕಾರ! ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ? ಮಾರಾಟ, ಸಾಲ, ಸ್ಟಾಕ್ ಅಥವಾ ಜ್ಞಾಪನೆ — ಕೇವಲ ಹೇಳಿ.",
    ta: "வணக்கம்! எப்படி உதவட்டும்? விற்பனை, கடன், ஸ்டாக் அல்லது நினைவூட்டல் — பேசுங்கள்.",
    te: "నమస్కారం! ఎలా సహాయం చేయాలి? అమ్మకం, బాకీ, స్టాక్ లేదా రిమైండర్ — చెప్పండి.",
  },
  unclear: {
    en: "Sorry, I did not understand. Please say it again — like “sold rice for 500 rupees” or “how much did I earn today?”.",
    hi: "माफ़ कीजिए, समझ नहीं आया। फिर से बोलिए — जैसे “चावल 500 रुपये का बेचा” या “आज कितनी कमाई हुई?”",
    kn: "ಕ್ಷಮಿಸಿ, ಅರ್ಥವಾಗಲಿಲ್ಲ. ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ — “ಅಕ್ಕಿ 500 ರೂಪಾಯಿಗೆ ಮಾರಿದ್ದೇನೆ” ಅಥವಾ “ಇಂದು ಎಷ್ಟು ಮಾರಾಟ?”",
    ta: "மன்னிக்கவும், புரியவில்லை. மீண்டும் சொல்லுங்கள் — “அரிசி 500 ரூபாய்க்கு விற்றேன்” அல்லது “இன்று எவ்வளவு விற்பனை?”",
    te: "క్షమించండి, అర్థం కాలేదు. మళ్ళీ చెప్పండి — “బియ్యం 500 రూపాయలకు అమ్మాను” లేదా “ఈరోజు ఎంత అమ్మకం?”",
  },
  askAmount: {
    en: "For how many rupees?", hi: "कितने रुपये का?", kn: "ಎಷ್ಟು ರೂಪಾಯಿಗೆ?",
    ta: "எத்தனை ரூபாய்க்கு?", te: "ఎన్ని రూపాయలకు?",
  },
  askProduct: {
    en: "Which item?", hi: "कौन सी चीज़?", kn: "ಯಾವ ವಸ್ತು?", ta: "எந்த பொருள்?", te: "ఏ వస్తువు?",
  },
  askCustomer: {
    en: "Which customer? Please tell me the name.", hi: "किस ग्राहक का? नाम बताइए।",
    kn: "ಯಾವ ಗ್ರಾಹಕ? ಹೆಸರು ಹೇಳಿ.", ta: "எந்த வாடிக்கையாளர்? பெயர் சொல்லுங்கள்.", te: "ఏ కస్టమర్? పేరు చెప్పండి.",
  },
  askReminderTask: {
    en: "What should I remind you about?", hi: "किस बात की याद दिलाऊँ?", kn: "ಯಾವ ವಿಷಯ ನೆನಪಿಸಬೇಕು?",
    ta: "எதை நினைவூட்ட வேண்டும்?", te: "ఏ విషయం గుర్తుచేయాలి?",
  },
  askYesNo: {
    en: "Please say “yes” to save or “no” to cancel.", hi: "सेव करने के लिए “हाँ”, रद्द करने के लिए “नहीं” बोलिए।",
    kn: "ಉಳಿಸಲು “ಹೌದು”, ರದ್ದು ಮಾಡಲು “ಬೇಡ” ಹೇಳಿ.", ta: "சேமிக்க “ஆம்”, ரத்து “வேண்டாம்” சொல்லுங்கள்.",
    te: "సేవ్ చేయ “అవును”, రద్దు చేయ “వద్దు” చెప్పండి.",
  },
  cancelled: {
    en: "Okay, cancelled. Nothing was saved.", hi: "ठीक है, रद्द कर दिया। कुछ भी सेव नहीं हुआ।",
    kn: "ಸರಿ, ರದ್ದು ಮಾಡಿದೆ. ಏನೂ ಉಳಿಸಲಾಗಿಲ್ಲ.", ta: "சரி, ரத்து செய்தேன். எதுவும் சேமிக்கப்படவில்லை.",
    te: "సరే, రద్దు చేశాను. ఏమీ సేవ్ కాలేదు.",
  },
  help: {
    en: "You can say: “sold rice for 500”, “Ramesh owes me 200”, “how much did I earn today?”, “sugar stock?” or “remind me to order milk tomorrow”.",
    hi: "आप ऐसे बोल सकते हैं: “चावल 500 का बेचा”, “रमेश का 200 उधार”, “आज कितनी कमाई?”, “चीनी का स्टॉक?” या “कल दूध मंगवाने की याद दिलाना”।",
    kn: "ನೀವು ಹೀಗೆ ಹೇಳಬಹುದು: “ಅಕ್ಕಿ 500 ಕ್ಕೆ ಮಾರಿದ್ದೇನೆ”, “ರಮೇಶ್ 200 ಬಾಕಿ”, “ಇಂದು ಎಷ್ಟು ಮಾರಾಟ?”, “ಸಕ್ಕರೆ ಸ್ಟಾಕ್?” ಅಥವಾ “ನಾಳೆ ಹಾಲು ತರಲು ನೆನಪಿಸು”.",
    ta: "நீங்கள் சொல்லலாம்: “அரிசி 500 க்கு விற்றேன்”, “ரமேஷ் 200 கடன்”, “இன்று எவ்வளவு விற்பனை?”, “சர்க்கரை ஸ்டாக்?” அல்லது “நாளை பால் ஆர்டர் நினைவூட்டு”.",
    te: "మీరు చెప్పవచ్చు: “బియ్యం 500 కి అమ్మాను”, “రమేష్ 200 బాకీ”, “ఈరోజు ఎంత అమ్మకం?”, “చక్కెర స్టాక్?” లేదా “రేపు పాలు తెమ్మని గుర్తుచేయి”.",
  },
  saleSaved: {
    en: (a: string, p: string) => `Done! Sale of ${p} for ${a} saved.`,
    hi: (a: string, p: string) => `हो गया! ${p} की ${a} की बिक्री सेव हो गई।`,
    kn: (a: string, p: string) => `ಆಯಿತು! ${p} — ${a} ಮಾರಾಟ ಉಳಿಸಲಾಗಿದೆ.`,
    ta: (a: string, p: string) => `முடிந்தது! ${p} — ${a} விற்பனை சேமிக்கப்பட்டது.`,
    te: (a: string, p: string) => `పూర్తయింది! ${p} — ${a} అమ్మకం సేవ్ అయింది.`,
  },
  creditSaved: {
    en: (n: string, a: string) => `Done! ${a} udhaar noted for ${n}.`,
    hi: (n: string, a: string) => `हो गया! ${n} का ${a} उधार लिख लिया।`,
    kn: (n: string, a: string) => `ಆಯಿತು! ${n} — ${a} ಸಾಲ ಬರೆಯಲಾಗಿದೆ.`,
    ta: (n: string, a: string) => `முடிந்தது! ${n} — ${a} கடன் பதிவாயிற்று.`,
    te: (n: string, a: string) => `పూర్తయింది! ${n} — ${a} బాకీ నమోదైంది.`,
  },
  paymentSaved: {
    en: (n: string, a: string) => `Done! ${a} received from ${n}.`,
    hi: (n: string, a: string) => `हो गया! ${n} से ${a} जमा हो गया।`,
    kn: (n: string, a: string) => `ಆಯಿತು! ${n} ಕಡೆಯಿಂದ ${a} ಜಮಾ ಆಯಿತು.`,
    ta: (n: string, a: string) => `முடிந்தது! ${n} இடமிருந்து ${a} வசூலாயிற்று.`,
    te: (n: string, a: string) => `పూర్తయింది! ${n} నుండి ${a} వసూలైంది.`,
  },
  stockAdded: {
    en: (q: string, p: string) => `Done! Added ${q} ${p} to stock.`,
    hi: (q: string, p: string) => `हो गया! स्टॉक में ${q} ${p} जोड़ दिया।`,
    kn: (q: string, p: string) => `ಆಯಿತು! ಸ್ಟಾಕ್‌ಗೆ ${q} ${p} ಸೇರಿಸಲಾಗಿದೆ.`,
    ta: (q: string, p: string) => `முடிந்தது! ஸ்டாக்கில் ${q} ${p} சேர்க்கப்பட்டது.`,
    te: (q: string, p: string) => `పూర్తయింది! స్టాక్‌లో ${q} ${p} జోడించాను.`,
  },
  reminderSaved: {
    en: (t: string, w: string) => `Done! I will remind you ${w}: “${t}”.`,
    hi: (t: string, w: string) => `हो गया! ${w} याद दिला दूँगी: “${t}”।`,
    kn: (t: string, w: string) => `ಆಯಿತು! ${w} ನೆನಪಿಸುತ್ತೇನೆ: “${t}”.`,
    ta: (t: string, w: string) => `முடிந்தது! ${w} நினைவூட்டுகிறேன்: “${t}”.`,
    te: (t: string, w: string) => `పూర్తయింది! ${w} గుర్తుచేస్తాను: “${t}”.`,
  },
} as const;

async function getProducts(): Promise<ProductLike[]> {
  const rows = await db.select().from(products);
  return rows as unknown as ProductLike[];
}

function localName(p: ProductLike, lang: Lang): string {
  return p.names?.[lang] || p.name;
}

function qtyPrefix(s: Slots, lang: Lang): string {
  if (!s.quantity) return "";
  return `${s.quantity} ${unitLabel(s.unit, lang)} `;
}

export function whenLabel(dueAt: Date, lang: Lang): string {
  const now = new Date();
  const dayDiff = Math.round(
    (new Date(dueAt.getFullYear(), dueAt.getMonth(), dueAt.getDate()).getTime() -
      new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000
  );
  const dayWords: Record<Lang, [string, string, string]> = {
    en: ["today", "tomorrow", "day after tomorrow"],
    hi: ["आज", "कल", "परसों"],
    kn: ["ಇಂದು", "ನಾಳೆ", "ನಾಡಿದ್ದು"],
    ta: ["இன்று", "நாளை", "மறுநாள்"],
    te: ["ఈరోజు", "రేపు", "ఎల్లుండి"],
  };
  const day = dayDiff <= 0 ? dayWords[lang][0] : dayDiff === 1 ? dayWords[lang][1] : dayDiff === 2 ? dayWords[lang][2]
    : dueAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const time = dueAt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  return `${day}, ${time}`;
}

function confirmSummary(p: Pending, lang: Lang): string {
  const s = p.slots;
  const amt = s.amount != null ? fmtRs(s.amount) : "?";
  if (p.intent === "sale") {
    const item = `${qtyPrefix(s, lang)}${s.productName ?? "?"}`;
    const m: Record<Lang, string> = {
      en: `You sold ${item} for ${amt}. Shall I save it?`,
      hi: `आपने ${item} — ${amt} में बेचा। क्या सेव करूँ?`,
      kn: `ನೀವು ${item} ಅನ್ನು ${amt} ಗೆ ಮಾರಿದ್ದೀರಿ. ಉಳಿಸಬೇಕೆ?`,
      ta: `நீங்கள் ${item} ஐ ${amt} க்கு விற்றீர்கள். சேமிக்கவா?`,
      te: `మీరు ${item} ను ${amt} కి అమ్మారు. సేవ్ చేయాలా?`,
    };
    return m[lang];
  }
  if (p.intent === "credit") {
    const m: Record<Lang, string> = {
      en: `${s.customer} owes you ${amt}. Save this udhaar?`,
      hi: `${s.customer} का ${amt} उधार। क्या सेव करूँ?`,
      kn: `${s.customer} — ${amt} ಬಾಕಿ. ಉಳಿಸಬೇಕೆ?`,
      ta: `${s.customer} — ${amt} கடன். சேமிக்கவா?`,
      te: `${s.customer} — ${amt} బాకీ. సేవ్ చేయాలా?`,
    };
    return m[lang];
  }
  if (p.intent === "payment") {
    const m: Record<Lang, string> = {
      en: `${s.customer} paid you ${amt}. Save it?`,
      hi: `${s.customer} ने ${amt} जमा किया। क्या सेव करूँ?`,
      kn: `${s.customer} — ${amt} ಕೊಟ್ಟಿದ್ದಾರೆ. ಉಳಿಸಬೇಕೆ?`,
      ta: `${s.customer} — ${amt} கொடுத்தார். சேமிக்கவா?`,
      te: `${s.customer} — ${amt} ఇచ్చారు. సేవ్ చేయాలా?`,
    };
    return m[lang];
  }
  if (p.intent === "stock_add") {
    const q = `${s.quantity ?? ""} ${unitLabel(s.unit, lang)}`.trim();
    const m: Record<Lang, string> = {
      en: `Add ${q} ${s.productName} to stock. Correct?`,
      hi: `स्टॉक में ${q} ${s.productName} जोड़ें। सही है?`,
      kn: `ಸ್ಟಾಕ್‌ಗೆ ${q} ${s.productName} ಸೇರಿಸಿ. ಸರಿಯೇ?`,
      ta: `ஸ்டாக்கில் ${q} ${s.productName} சேர்க்கவா?`,
      te: `స్టాక్‌లో ${q} ${s.productName} జోడించాలా?`,
    };
    return m[lang];
  }
  const w = s.dueAt ? whenLabel(new Date(s.dueAt), lang) : "";
  const m: Record<Lang, string> = {
    en: `Reminder ${w}: “${s.reminderText}”. Save it?`,
    hi: `${w} याद दिलाऊँ: “${s.reminderText}”। सेव करूँ?`,
    kn: `${w} ನೆನಪಿಸಲಿ: “${s.reminderText}”. ಉಳಿಸಬೇಕೆ?`,
    ta: `${w} நினைவூட்டட்டும்: “${s.reminderText}”. சேமிக்கவா?`,
    te: `${w} గుర్తుచేయాలి: “${s.reminderText}”. సేవ్ చేయాలా?`,
  };
  return m[lang];
}

function confirmCard(p: Pending, lang: Lang): Card {
  const s = p.slots;
  const L = {
    item: { en: "Item", hi: "चीज़", kn: "ವಸ್ತು", ta: "பொருள்", te: "వస్తువు" }[lang],
    amount: { en: "Amount", hi: "रकम", kn: "ಮೊತ್ತ", ta: "தொகை", te: "మొత్తం" }[lang],
    customer: { en: "Customer", hi: "ग्राहक", kn: "ಗ್ರಾಹಕ", ta: "வாடிக்கையாளர்", te: "కస్టమర్" }[lang],
    qty: { en: "Quantity", hi: "मात्रा", kn: "ಪ್ರಮಾಣ", ta: "அளவு", te: "పరిమాణం" }[lang],
    when: { en: "When", hi: "कब", kn: "ಯಾವಾಗ", ta: "எப்போது", te: "ఎప్పుడు" }[lang],
    task: { en: "Task", hi: "काम", kn: "ಕೆಲಸ", ta: "வேலை", te: "పనி" }[lang],
  };
  const rows: { label: string; value: string }[] = [];
  if (p.intent === "sale" || p.intent === "stock_add") {
    if (s.productName) rows.push({ label: L.item, value: s.productName });
    if (s.quantity) rows.push({ label: L.qty, value: `${s.quantity} ${unitLabel(s.unit, lang)}` });
    if (s.amount != null && p.intent === "sale") rows.push({ label: L.amount, value: fmtRs(s.amount) });
  }
  if (p.intent === "credit" || p.intent === "payment") {
    if (s.customer) rows.push({ label: L.customer, value: s.customer });
    if (s.amount != null) rows.push({ label: L.amount, value: fmtRs(s.amount) });
  }
  if (p.intent === "reminder") {
    if (s.reminderText) rows.push({ label: L.task, value: s.reminderText });
    if (s.dueAt) rows.push({ label: L.when, value: whenLabel(new Date(s.dueAt), lang) });
  }
  const title = { en: "Please confirm", hi: "पक्का करें?", kn: "ದೃಢೀಕರಿಸಿ", ta: "உறுதி செய்க", te: "నిర్ధారించండి" }[lang];
  return { kind: "confirm", title, rows };
}

async function upsertCustomer(name: string) {
  await db.execute(sql`INSERT INTO customers (name) VALUES (${name}) ON CONFLICT (name) DO NOTHING`);
}

// ── Execute a confirmed action ───────────────────────────────
export async function executePending(p: Pending, lang: Lang): Promise<CommandResult> {
  const s = p.slots;
  try {
    if (p.intent === "sale") {
      await db.insert(transactions).values({
        type: "sale",
        productName: s.productName ?? "Item",
        quantity: s.quantity != null ? Math.round(s.quantity) : null,
        unit: s.unit ?? null,
        amount: Math.round(s.amount ?? 0),
        lang,
      });
      if (s.productId && s.quantity) {
        await db.execute(sql`UPDATE products SET stock = GREATEST(0, stock - ${Math.round(s.quantity)}) WHERE id = ${s.productId}`);
      }
      return { replies: [{ text: S.saleSaved[lang](fmtRs(s.amount ?? 0), s.productName ?? "") }], pending: null, refresh: true };
    }
    if (p.intent === "credit") {
      await upsertCustomer(s.customer!);
      await db.insert(transactions).values({
        type: "credit", customerName: s.customer!, amount: Math.round(s.amount ?? 0), note: "udhaar", lang,
      });
      return { replies: [{ text: S.creditSaved[lang](s.customer!, fmtRs(s.amount ?? 0)) }], pending: null, refresh: true };
    }
    if (p.intent === "payment") {
      await upsertCustomer(s.customer!);
      await db.insert(transactions).values({
        type: "payment", customerName: s.customer!, amount: Math.round(s.amount ?? 0), note: "payment received", lang,
      });
      return { replies: [{ text: S.paymentSaved[lang](s.customer!, fmtRs(s.amount ?? 0)) }], pending: null, refresh: true };
    }
    if (p.intent === "stock_add") {
      if (s.productId) {
        await db.execute(sql`UPDATE products SET stock = stock + ${Math.round(s.quantity ?? 0)} WHERE id = ${s.productId}`);
      } else if (s.productName) {
        await db.insert(products).values({
          name: s.productName,
          names: { en: s.productName, hi: "", kn: "", ta: "", te: "" },
          aliases: [s.productName.toLowerCase()],
          stock: Math.round(s.quantity ?? 0),
          unit: s.unit ?? "pc",
          price: 0,
          threshold: 5,
        });
      }
      const q = `${s.quantity ?? ""} ${unitLabel(s.unit, lang)}`.trim();
      return { replies: [{ text: S.stockAdded[lang](q, s.productName ?? "") }], pending: null, refresh: true };
    }
    if (p.intent === "reminder") {
      const due = s.dueAt ? new Date(s.dueAt) : new Date(Date.now() + 24 * 3600 * 1000);
      await db.insert(reminders).values({ text: s.reminderText ?? "Reminder", dueAt: due });
      return { replies: [{ text: S.reminderSaved[lang](s.reminderText ?? "", whenLabel(due, lang)) }], pending: null, refresh: true };
    }
  } catch (e) {
    console.error("executePending error", e);
  }
  return { replies: [{ text: S.unclear[lang] }], pending: null, refresh: false };
}

// ── Reports ──────────────────────────────────────────────────
async function earningsReport(lang: Lang): Promise<BotReply[]> {
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const rows = await db.select().from(transactions).orderBy(desc(transactions.createdAt));
  const todaySales = rows.filter((r) => r.type === "sale" && new Date(r.createdAt) >= todayStart);
  const todayTotal = todaySales.reduce((a, r) => a + r.amount, 0);
  const credits = rows.filter((r) => r.type === "credit").reduce((a, r) => a + r.amount, 0);
  const payments = rows.filter((r) => r.type === "payment").reduce((a, r) => a + r.amount, 0);
  const udhaar = Math.max(0, credits - payments);

  const labels = {
    title: { en: "Today's earnings", hi: "आज की कमाई", kn: "ಇಂದಿನ ಗಳಿಕೆ", ta: "இன்றைய வருமானம்", te: "నేటి సంపాదన" }[lang],
    sales: { en: "sales", hi: "बिक्री", kn: "ಮಾರಾಟಗಳು", ta: "விற்பனைகள்", te: "అమ్మకాలు" }[lang],
    udhaar: { en: "Udhaar pending", hi: "बाकी उधार", kn: "ಬಾಕಿ ಸಾಲ", ta: "நிலுவை கடன்", te: "బాకీ" }[lang],
  };
  const text: Record<Lang, string> = {
    en: `Today you earned ${fmtRs(todayTotal)} from ${todaySales.length} sales. Udhaar pending: ${fmtRs(udhaar)}.`,
    hi: `आज आपने ${todaySales.length} बिक्री से ${fmtRs(todayTotal)} कमाए। बाकी उधार: ${fmtRs(udhaar)}।`,
    kn: `ಇಂದು ${todaySales.length} ಮಾರಾಟದಿಂದ ${fmtRs(todayTotal)} ಗಳಿಕೆ. ಬಾಕಿ ಸಾಲ: ${fmtRs(udhaar)}.`,
    ta: `இன்று ${todaySales.length} விற்பனையில் ${fmtRs(todayTotal)} வருமானம். நிலுவை கடன்: ${fmtRs(udhaar)}.`,
    te: `ఈరోజు ${todaySales.length} అమ్మకాల నుండి ${fmtRs(todayTotal)} సంపాదన. బాకీ: ${fmtRs(udhaar)}.`,
  };
  return [{
    text: text[lang],
    card: {
      kind: "report", title: labels.title, big: fmtRs(todayTotal),
      subtitle: `${todaySales.length} ${labels.sales}`,
      rows: [{ label: labels.udhaar, value: fmtRs(udhaar), warn: udhaar > 0 }],
    },
  }];
}

async function udhaarReport(lang: Lang): Promise<BotReply[]> {
  const rows = await db.select().from(transactions);
  const map = new Map<string, number>();
  for (const r of rows) {
    if (!r.customerName) continue;
    const cur = map.get(r.customerName) ?? 0;
    map.set(r.customerName, cur + (r.type === "credit" ? r.amount : r.type === "payment" ? -r.amount : 0));
  }
  const debtors = [...map.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const total = debtors.reduce((a, [, v]) => a + v, 0);
  const labels = {
    title: { en: "Udhaar to collect", hi: "बाकी उधार", kn: "ಬಾಕಿ ಸಾಲ", ta: "நிலுவை கடன்", te: "బాకీలు" }[lang],
    people: { en: "customers", hi: "ग्राहक", kn: "ಗ್ರಾಹಕರು", ta: "வாடிக்கையாளர்கள்", te: "కస్టమర్లు" }[lang],
  };
  if (debtors.length === 0) {
    const none: Record<Lang, string> = {
      en: "No udhaar pending. Everyone has paid!",
      hi: "कोई उधार बाकी नहीं है। सबने पैसे दे दिए!",
      kn: "ಯಾವುದೇ ಸಾಲ ಬಾಕಿ ಇಲ್ಲ. ಎಲ್ಲರೂ ಕೊಟ್ಟಿದ್ದಾರೆ!",
      ta: "கடன் எதுவும் நிலுவையில் இல்லை. அனைவரும் செலுத்திவிட்டார்கள்!",
      te: "బాకీలు ఏమీ లేవు. అందరూ చెల్లించారు!",
    };
    return [{ text: none[lang] }];
  }
  const list = debtors.slice(0, 5).map(([n, v]) => `${n} ${fmtRs(v)}`).join(", ");
  const text: Record<Lang, string> = {
    en: `Total udhaar pending is ${fmtRs(total)} from ${debtors.length} customers: ${list}.`,
    hi: `कुल ${fmtRs(total)} उधार बाकी है, ${debtors.length} ग्राहकों पर: ${list}।`,
    kn: `ಒಟ್ಟು ${fmtRs(total)} ಸಾಲ ಬಾಕಿ, ${debtors.length} ಗ್ರಾಹಕರಿಂದ: ${list}.`,
    ta: `மொத்தம் ${fmtRs(total)} கடன் நிலுவையில், ${debtors.length} வாடிக்கையாளர்கள்: ${list}.`,
    te: `మొత్తం ${fmtRs(total)} బాకీ, ${debtors.length} కస్టమర్ల నుండి: ${list}.`,
  };
  return [{
    text: text[lang],
    card: {
      kind: "list", title: labels.title, big: fmtRs(total), subtitle: `${debtors.length} ${labels.people}`,
      rows: debtors.slice(0, 5).map(([n, v]) => ({ label: n, value: fmtRs(v) })),
    },
  }];
}

async function stockReport(lang: Lang, prods: ProductLike[], single?: ProductLike): Promise<BotReply[]> {
  if (single) {
    const nm = localName(single, lang);
    const q = `${single.stock} ${unitLabel(single.unit, lang)}`;
    const low = single.stock <= 5;
    const text: Record<Lang, string> = {
      en: `${nm}: ${q} in stock${low ? " — running low!" : "."}`,
      hi: `${nm}: ${q} स्टॉक में है${low ? " — कम हो रहा है!" : "।"}`,
      kn: `${nm}: ${q} ಸ್ಟಾಕ್‌ನಲ್ಲಿ ಇದೆ${low ? " — ಕಡಿಮೆ ಆಗುತ್ತಿದೆ!" : "."}`,
      ta: `${nm}: ${q} ஸ்டாக்கில் உள்ளது${low ? " — குறைகிறது!" : "."}`,
      te: `${nm}: ${q} స్టాక్‌లో ఉంది${low ? " — తగ్గుతోంది!" : "."}`,
    };
    return [{
      text: text[lang],
      card: { kind: "report", title: nm, big: q, subtitle: low ? "⚠" : undefined },
    }];
  }
  const low = prods.filter((p) => p.stock <= 5);
  const title = { en: "Stock", hi: "स्टॉक", kn: "ಸ್ಟಾಕ್", ta: "ஸ்டாக்", te: "స్టాక్" }[lang];
  if (low.length === 0) {
    const ok: Record<Lang, string> = {
      en: `All ${prods.length} items have good stock.`,
      hi: `सभी ${prods.length} चीज़ों का स्टॉक ठीक है।`,
      kn: `ಎಲ್ಲಾ ${prods.length} ವಸ್ತುಗಳ ಸ್ಟಾಕ್ ಚೆನ್ನಾಗಿದೆ.`,
      ta: `அனைத்து ${prods.length} பொருட்களும் நல்ல ஸ்டாக்கில் உள்ளன.`,
      te: `అన్ని ${prods.length} వస్తువుల స్టాక్ బాగుంది.`,
    };
    return [{ text: ok[lang], card: { kind: "list", title, big: String(prods.length), rows: prods.slice(0, 6).map((p) => ({ label: localName(p, lang), value: `${p.stock} ${unitLabel(p.unit, lang)}` })) } }];
  }
  const list = low.map((p) => `${localName(p, lang)} ${p.stock} ${unitLabel(p.unit, lang)}`).join(", ");
  const text: Record<Lang, string> = {
    en: `${low.length} items are running low: ${list}.`,
    hi: `${low.length} चीज़ें कम हो रही हैं: ${list}।`,
    kn: `${low.length} ವಸ್ತುಗಳು ಕಡಿಮೆ ಆಗುತ್ತಿವೆ: ${list}.`,
    ta: `${low.length} பொருட்கள் குறைகின்றன: ${list}.`,
    te: `${low.length} వస్తువులు తగ్గుతున్నాయి: ${list}.`,
  };
  return [{
    text: text[lang],
    card: {
      kind: "list", title, rows: low.map((p) => ({ label: localName(p, lang), value: `${p.stock} ${unitLabel(p.unit, lang)}`, warn: true })),
    },
  }];
}

// ── Slot-filling questions ───────────────────────────────────
function askFor(p: Pending, lang: Lang): CommandResult {
  const q =
    p.missing === "amount" ? S.askAmount[lang]
    : p.missing === "product" ? S.askProduct[lang]
    : p.missing === "customer" ? S.askCustomer[lang]
    : S.askReminderTask[lang];
  return { replies: [{ text: q }], pending: p, refresh: false };
}

// ── Main handler ─────────────────────────────────────────────
export async function handleCommand(rawText: string, lang: Lang, pending: Pending | null): Promise<CommandResult> {
  const text = normalize(rawText);
  if (!text) return { replies: [{ text: S.unclear[lang] }], pending, refresh: false };
  const prods = await getProducts();

  // 1) If awaiting confirmation → interpret yes/no
  if (pending?.stage === "confirm") {
    if (isYes(text)) return executePending(pending, lang);
    if (isNo(text)) return { replies: [{ text: S.cancelled[lang] }], pending: null, refresh: false };
    // maybe the user corrected the amount ("nahi 600")
    const hits = findAmounts(text);
    if ((pending.intent === "sale" || pending.intent === "credit" || pending.intent === "payment") && hits.length > 0) {
      const amt = pickAmount(text, hits);
      if (amt) {
        pending.slots.amount = Math.round(amt.value);
        return { replies: [{ text: confirmSummary(pending, lang), card: confirmCard(pending, lang) }], pending, refresh: false };
      }
    }
    return { replies: [{ text: `${confirmSummary(pending, lang)} ${S.askYesNo[lang]}`, card: confirmCard(pending, lang) }], pending, refresh: false };
  }

  // 2) If filling a missing slot → try to fill it
  if (pending?.stage === "slots") {
    const filled = fillSlot(pending, text, prods);
    if (filled) {
      const next = missingSlot(filled);
      if (next) return askFor({ ...filled, missing: next }, lang);
      const done: Pending = { ...filled, stage: "confirm" };
      return { replies: [{ text: confirmSummary(done, lang), card: confirmCard(done, lang) }], pending: done, refresh: false };
    }
    // couldn't fill → maybe a brand new command; fall through
  }

  // 3) Fresh intent detection
  const { intent, score } = detectIntent(text);

  if (intent === "greeting") return { replies: [{ text: S.greeting[lang] }], pending: null, refresh: false };
  if (intent === "help") return { replies: [{ text: S.help[lang] }], pending: null, refresh: false };
  if (intent === "earnings") return { replies: await earningsReport(lang), pending: null, refresh: false };
  if (intent === "udhaar_query") return { replies: await udhaarReport(lang), pending: null, refresh: false };
  if (intent === "stock_check") {
    const m = matchProduct(text, prods);
    return { replies: await stockReport(lang, prods, m?.product), pending: null, refresh: false };
  }

  if (intent === "sale") {
    const m = matchProduct(text, prods);
    const q = findQuantity(text);
    const amt = pickAmount(text, findAmounts(text));
    const p: Pending = {
      intent: "sale",
      slots: {
        productId: m?.product.id ?? null,
        productName: m ? localName(m.product, lang) : null,
        quantity: q?.qty ?? null,
        unit: q?.unit ?? (m ? m.product.unit : null),
        amount: amt ? Math.round(amt.value) : null,
      },
      stage: "slots",
    };
    const miss = missingSlot(p);
    if (miss) return askFor({ ...p, missing: miss }, lang);
    const done: Pending = { ...p, stage: "confirm" };
    return { replies: [{ text: confirmSummary(done, lang), card: confirmCard(done, lang) }], pending: done, refresh: false };
  }

  if (intent === "credit" || intent === "payment") {
    const name = extractName(text);
    const amt = pickAmount(text, findAmounts(text));
    const p: Pending = {
      intent,
      slots: { customer: name, amount: amt ? Math.round(amt.value) : null },
      stage: "slots",
    };
    const miss = missingSlot(p);
    if (miss) return askFor({ ...p, missing: miss }, lang);
    const done: Pending = { ...p, stage: "confirm" };
    return { replies: [{ text: confirmSummary(done, lang), card: confirmCard(done, lang) }], pending: done, refresh: false };
  }

  if (intent === "stock_add") {
    const m = matchProduct(text, prods);
    const q = findQuantity(text);
    const hits = findAmounts(text);
    const qty = q?.qty ?? (hits.length ? hits[0].value : null);
    const p: Pending = {
      intent: "stock_add",
      slots: {
        productId: m?.product.id ?? null,
        productName: m ? localName(m.product, lang) : null,
        quantity: qty != null ? Math.round(qty) : null,
        unit: q?.unit ?? (m ? m.product.unit : "pc"),
      },
      stage: "slots",
    };
    const miss = missingSlot(p);
    if (miss) return askFor({ ...p, missing: miss }, lang);
    const done: Pending = { ...p, stage: "confirm" };
    return { replies: [{ text: confirmSummary(done, lang), card: confirmCard(done, lang) }], pending: done, refresh: false };
  }

  if (intent === "reminder") {
    const task = extractReminderTask(text);
    const due = findDue(text);
    const dueAt = due?.dueAt ?? (() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d; })();
    const p: Pending = {
      intent: "reminder",
      slots: { reminderText: task || null, dueAt: dueAt.toISOString() },
      stage: "slots",
    };
    const miss = missingSlot(p);
    if (miss) return askFor({ ...p, missing: miss }, lang);
    const done: Pending = { ...p, stage: "confirm" };
    return { replies: [{ text: confirmSummary(done, lang), card: confirmCard(done, lang) }], pending: done, refresh: false };
  }

  // unknown — low confidence: politely ask to repeat (never guess-save)
  void score;
  return { replies: [{ text: S.unclear[lang] }], pending: null, refresh: false };
}

function missingSlot(p: Pending): string | null {
  const s = p.slots;
  if (p.intent === "sale") {
    if (!s.productName) return "product";
    if (s.amount == null) return "amount";
  }
  if (p.intent === "credit" || p.intent === "payment") {
    if (!s.customer) return "customer";
    if (s.amount == null) return "amount";
  }
  if (p.intent === "stock_add") {
    if (!s.productName) return "product";
    if (s.quantity == null) return "quantity";
  }
  if (p.intent === "reminder") {
    if (!s.reminderText) return "reminderText";
  }
  return null;
}

// Try to fill the currently-missing slot from the user's reply
function fillSlot(p: Pending, text: string, prods: ProductLike[]): Pending | null {
  const s = { ...p.slots };
  if (p.missing === "amount") {
    const amt = pickAmount(text, findAmounts(text));
    if (!amt) return null;
    s.amount = Math.round(amt.value);
    return { ...p, slots: s };
  }
  if (p.missing === "product") {
    const m = matchProduct(text, prods);
    if (m) {
      s.productId = m.product.id;
      s.productName = m.product.name;
      if (!s.unit) s.unit = m.product.unit;
    } else {
      // free-text product name (custom item the shopkeeper sells)
      const cleaned = text.replace(/\d+/g, "").trim();
      if (cleaned.length < 2) return null;
      s.productName = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
      s.productId = null;
    }
    // user may have said "rice 200" — grab amount & quantity too
    const amt = pickAmount(text, findAmounts(text));
    if (amt && s.amount == null) s.amount = Math.round(amt.value);
    const q = findQuantity(text);
    if (q && s.quantity == null) { s.quantity = q.qty; s.unit = q.unit; }
    return { ...p, slots: s };
  }
  if (p.missing === "customer") {
    const name = extractName(text) || (text.length >= 2 ? text.charAt(0).toUpperCase() + text.slice(1) : null);
    if (!name) return null;
    s.customer = name;
    // "ramesh 200" — capture the amount in the same breath
    const amt = pickAmount(text, findAmounts(text));
    if (amt && s.amount == null) s.amount = Math.round(amt.value);
    return { ...p, slots: s };
  }
  if (p.missing === "quantity") {
    const q = findQuantity(text);
    const hits = findAmounts(text);
    const qty = q?.qty ?? (hits.length ? hits[0].value : null);
    if (qty == null) return null;
    s.quantity = Math.round(qty);
    if (q) s.unit = q.unit;
    return { ...p, slots: s };
  }
  if (p.missing === "reminderText") {
    if (text.length < 2) return null;
    // "order milk tomorrow evening" — pick up the time if mentioned now
    const due = findDue(text);
    if (due) s.dueAt = due.dueAt.toISOString();
    const cleaned = extractReminderTask(text);
    const task = cleaned.length >= 2 ? cleaned : text;
    s.reminderText = task.charAt(0).toUpperCase() + task.slice(1);
    return { ...p, slots: s };
  }
  return null;
}

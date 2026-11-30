// ─────────────────────────────────────────────────────────────
// BolSaathi parser — multilingual, noise-tolerant command parsing
// Handles: Indic digits, number words (en/hi/kn/ta/te), mixed
// language (Hinglish etc.), fuzzy product matching, dates.
// ─────────────────────────────────────────────────────────────

export type IntentName =
  | "sale" | "credit" | "payment" | "stock_add" | "stock_check"
  | "earnings" | "udhaar_query" | "reminder" | "greeting" | "help" | "unknown";

// Normalize Indic-script digits → ASCII
const DIGIT_MAP: Record<string, string> = {};
"०१२३४५६७८९".split("").forEach((d, i) => (DIGIT_MAP[d] = String(i))); // Devanagari
"೦೧೨೩೪೫೬೭೮೯".split("").forEach((d, i) => (DIGIT_MAP[d] = String(i))); // Kannada
"౦౧౨౩౪౫౬౭౮౯".split("").forEach((d, i) => (DIGIT_MAP[d] = String(i))); // Telugu
"௦௧௨௩௪௫௬௭௮௯".split("").forEach((d, i) => (DIGIT_MAP[d] = String(i))); // Tamil

export function normalizeDigits(text: string): string {
  return text
    .split("")
    .map((c) => DIGIT_MAP[c] ?? c)
    .join("");
}

export function normalize(text: string): string {
  return normalizeDigits(text)
    .toLowerCase()
    .replace(/[?!.,;:"'\"”“।|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// ── Number words → values ────────────────────────────────────
// small numbers
const SMALL: Record<string, number> = {
  // english
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40,
  fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  // hindi (romanized + devanagari)
  ek: 1, एक: 1, do: 2, दो: 2, teen: 3, tin: 3, तीन: 3, char: 4, chaar: 4, चार: 4,
  paanch: 5, panch: 5, paach: 5, पांच: 5, पाँच: 5, chhe: 6, chah: 6, cheh: 6, छह: 6, छः: 6,
  saat: 7, sat: 7, सात: 7, aath: 8, aat: 8, आठ: 8, nau: 9, नौ: 9, das: 10, dus: 10, दस: 10,
  gyarah: 11, ग्यारह: 11, barah: 12, बारह: 12, terah: 13, तेरह: 13, chaudah: 14, चौदह: 14,
  pandrah: 15, पंद्रह: 15, solah: 16, सोलह: 16, satrah: 17, सत्रह: 17, atharah: 18, अठारह: 18,
  unnis: 19, उन्नीस: 19, bees: 20, बीस: 20, tees: 30, तीस: 30, chalis: 40, चालीस: 40,
  pachas: 50, pachaas: 50, पचास: 50, sath: 60, saath: 60, साठ: 60, sattar: 70, सत्तर: 70,
  assi: 80, अस्सी: 80, nabbe: 90, नब्बे: 90,
  // kannada
  ondu: 1, ಒಂದು: 1, eradu: 2, ಎರಡು: 2, muru: 3, ಮೂರು: 3, nalku: 4, ನಾಲ್ಕು: 4,
  aidu: 5, ಐದು: 5, aaru: 6, ಆರು: 6, elu: 7, ಏಳು: 7, entu: 8, ಎಂಟು: 8,
  ombattu: 9, ಒಂಬತ್ತು: 9, hattu: 10, ಹತ್ತು: 10, ippattu: 20, ಇಪ್ಪತ್ತು: 20,
  aivattu: 50, ಐವತ್ತು: 50,
  // tamil
  ondru: 1, ஒன்று: 1, irandu: 2, இரண்டு: 2, moondru: 3, மூன்று: 3, naangu: 4, நான்கு: 4,
  ainthu: 5, ஐந்து: 5, aaru_t: 6, ஆறு: 6, ezhu: 7, ஏழு: 7, ettu: 8, எட்டு: 8,
  onbathu: 9, ஒன்பது: 9, patthu: 10, பத்து: 10, irupathu: 20, இருபது: 20,
  aimbathu: 50, ஐம்பது: 50,
  // telugu
  okati: 1, ఒకటి: 1, rendu: 2, రెండు: 2, moodu: 3, మూడు: 3, nalugu: 4, నాలుగు: 4,
  aidu_t: 5, ఐదు: 5, aaru_te: 6, ఆరు: 6, edu: 7, ఏడు: 7, enimidi: 8, ఎనిమిది: 8,
  tommidi: 9, తొమ్మిది: 9, padi: 10, పది: 10, iravai: 20, ఇరవై: 20, yabhai: 50, యాభై: 50,
};
// multipliers
const MULT: Record<string, number> = {
  hundred: 100, sau: 100, so: 100, सौ: 100, ನೂರು: 100, nuru: 100, நூறு: 100, nooru: 100, వంద: 100, vanda: 100,
  thousand: 1000, hazaar: 1000, hazar: 1000, हज़ार: 1000, हजार: 1000, ಸಾವಿರ: 1000, savira: 1000,
  ஆயிரம்: 1000, aayiram: 1000, వేయి: 1000, veyi: 1000, వేలు: 1000,
};

const CURRENCY_WORDS = [
  "rupees", "rupee", "rupaye", "rupay", "rupya", "rs", "rs.", "₹",
  "रुपये", "रुपया", "रु", "ರೂಪಾಯಿ", "ರೂ", "ரூபாய்", "ரூ", "రూపాయలు", "రూపాయి", "రూ",
  "ka", "के", "ಕ್ಕೆ", "க்கு", "కి", "కు", // "500 ka becha" style marker (checked loosely)
];

export interface AmountHit { value: number; index: number; raw: string; kind: "digit" | "word" }

// Extract all numeric mentions (digits + word numbers) with positions
export function findAmounts(text: string): AmountHit[] {
  const hits: AmountHit[] = [];
  // digits
  const re = /(\d+(?:[.,]\d+)?)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    hits.push({ value: parseFloat(m[1].replace(",", "")), index: m.index, raw: m[1], kind: "digit" });
  }
  // word numbers — scan token sequences
  const tokens = text.split(" ");
  let pos = 0;
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    const start = pos;
    if (SMALL[t] !== undefined || MULT[t] !== undefined) {
      // consume consecutive number words
      let total = 0, current = 0, j = i;
      const raws: string[] = [];
      while (j < tokens.length && (SMALL[tokens[j]] !== undefined || MULT[tokens[j]] !== undefined)) {
        const w = tokens[j];
        raws.push(w);
        if (SMALL[w] !== undefined) current += SMALL[w];
        else if (MULT[w] === 100) { current = (current || 1) * 100; }
        else if (MULT[w] === 1000) { total += (current || 1) * 1000; current = 0; }
        j++;
      }
      total += current;
      // avoid duplicating a digit hit at same position
      if (!hits.some((h) => h.index === start)) {
        hits.push({ value: total, index: start, raw: raws.join(" "), kind: "word" });
      }
      pos += raws.join(" ").length + 1;
      i = j;
      continue;
    }
    pos += t.length + 1;
    i++;
  }
  return hits.sort((a, b) => a.index - b.index);
}

const UNIT_PATTERNS: [RegExp, string][] = [
  [/\b(kilo|kilos|kg|kgs|kilogram|kilograms)\b|किलो|कि\.ग्रा\.|ಕಿಲೋ|கிலோ|కిలో/gi, "kg"],
  [/\b(gram|grams|g)\b|ग्राम|ಗ್ರಾಂ|கிராம்|గ్రాములు|గ్రామ్/gi, "g"],
  [/\b(litre|liter|litres|liters|l)\b|लीटर|ಲೀಟರ್?|லிட்டர்|லிட்டர்|లీటర్?/gi, "L"],
  [/\b(ml|millilitre)\b|मिली/gi, "ml"],
  [/\b(dozen)\b|दर्जन|ಡಜನ್|டசன்|డజను/gi, "dozen"],
  [/\b(packet|packets|pack|packs|pkt)\b|पैकेट|ಪ್ಯಾಕೆಟ್?|பாக்கெட்?|ప్యాకెట్?/gi, "pkt"],
  [/\b(piece|pieces|pc|pcs)\b|पीस|ನಂಬರು|பீஸ்|పీసులు|పీస్/gi, "pc"],
];

export interface QtyHit { qty: number; unit: string }

// Find "5 kilo", "2 litre" patterns
export function findQuantity(text: string): QtyHit | null {
  const unitRe = /(\d+(?:\.\d+)?)\s*(kilo|kilos|kg|kgs|kilogram|kilograms|gram|grams|litre|liter|litres|liters|dozen|packet|packets|pack|packs|pkt|piece|pieces|pc|pcs|किलो|ग्राम|लीटर|दर्जन|पैकेट|पीस|ಕಿಲೋ|ಗ್ರಾಂ|ಲೀಟರ್?|ಡಜನ್|ಪ್ಯಾಕೆಟ್?|கிலோ|கிராம்|லிட்டர்|டசன்|பாக்கெட்?|பீஸ்|కిలో|గ్రాములు|గ్రామ్|లీటర్?|డజను|ప్యాకెట్?|పీసులు|పీస్)/i;
  const m = text.match(unitRe);
  if (!m) return null;
  const qty = parseFloat(m[1]);
  const u = m[2].toLowerCase();
  for (const [re, canon] of UNIT_PATTERNS) {
    re.lastIndex = 0;
    if (re.test(u)) return { qty, unit: canon };
  }
  return { qty, unit: "pc" };
}

// Decide the money amount among numeric hits (a qty-unit number is not money)
export function pickAmount(text: string, hits: AmountHit[]): AmountHit | null {
  if (hits.length === 0) return null;
  const qtyHit = findQuantity(text);
  const moneyHits = hits.filter((h) => !(qtyHit && Math.abs(h.value - qtyHit.qty) < 1e-9 && h.kind === "digit"));
  const pool = moneyHits.length > 0 ? moneyHits : hits;
  if (pool.length === 1) return pool[0];
  // prefer number adjacent to a currency word
  for (const h of pool) {
    const around = text.slice(Math.max(0, h.index - 12), h.index + h.raw.length + 12);
    if (CURRENCY_WORDS.some((c) => c.length > 1 && around.includes(c))) return h;
  }
  // otherwise the last number is usually the price ("5 kilo rice 200")
  return pool[pool.length - 1];
}

// ── Fuzzy product matching ───────────────────────────────────
function editDistance(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, a[i - 1] === b[j - 1] ? prev[j - 1] : prev[j - 1] + 1);
    }
    prev = cur;
  }
  return prev[n];
}

const isLatin = (s: string) => /^[\x20-\x7E]+$/.test(s);

// Command/action words that must never fuzzy-match a product ("sale" ≈ "salt"!)
const COMMAND_TOKENS = new Set([
  "sale", "sold", "sell", "selling", "record", "add", "stock", "udhaar", "udhar",
  "remind", "reminder", "want", "note", "save", "karo", "karna", "karni", "hai",
  "kitna", "kitne", "aaj", "kal", "report", "check", "show", "dikhao", "batao",
]);

export interface ProductLike {
  id: number;
  name: string;
  names: { en: string; hi: string; kn: string; ta: string; te: string };
  aliases: string[];
  stock: number;
  unit: string;
  price: number;
}

export interface ProductMatch { product: ProductLike; confidence: "high" | "medium" }

export function matchProduct(text: string, products: ProductLike[]): ProductMatch | null {
  let best: ProductMatch | null = null;
  let bestLen = 0;
  for (const p of products) {
    const allAliases = [p.name, p.names.en, p.names.hi, p.names.kn, p.names.ta, p.names.te, ...p.aliases];
    for (const aliasRaw of allAliases) {
      const alias = normalize(aliasRaw);
      if (!alias) continue;
      if (isLatin(alias)) {
        // word-boundary match for latin, with fuzzy tolerance
        const tokens = text.split(" ");
        for (const tok of tokens) {
          if (!/^[\x20-\x7E]+$/.test(tok)) continue;
          if (COMMAND_TOKENS.has(tok)) continue;
          const exact = tok === alias;
          const contains = alias.length >= 4 && tok.startsWith(alias);
          // fuzzy only for longer tokens — avoids "sale"→"salt" type collisions
          const fuzzy = alias.length >= 5 && tok.length >= 5 && editDistance(tok, alias) <= 1;
          if ((exact || contains || fuzzy) && alias.length > bestLen) {
            best = { product: p, confidence: exact ? "high" : "medium" };
            bestLen = alias.length;
          }
        }
        // multiword alias exact substring
        if (alias.includes(" ") && text.includes(alias) && alias.length > bestLen) {
          best = { product: p, confidence: "high" };
          bestLen = alias.length;
        }
      } else {
        // Indic scripts: substring match
        if (text.includes(alias) && alias.length > bestLen) {
          best = { product: p, confidence: "high" };
          bestLen = alias.length;
        }
      }
    }
  }
  return best;
}

// ── Intent keyword tables ────────────────────────────────────
const KW = {
  sell: [
    "sold", "sell", "sale", "becha", "bechi", "beche", "bika", "biki", "bikri", "bech", "sell kiya",
    "बेचा", "बेची", "बेचे", "बिक्री", "बिका", "बिकी",
    "ಮಾರಾಟ", "ಮಾರಿದ್ದೇನೆ", "ಮಾರಿದೆ", "ಮಾರಿದೆನು",
    "விற்றேன்", "விற்பனை", "விற்று", "விற்கிறேன்",
    "అమ్మాను", "అమ్మకం", "అమ్మి", "అమ్మేశాను",
  ].filter(Boolean),
  credit: [
    "udhaar", "udhar", "udar", "khata", "baaki", "bakaya", "owes", "owe", "dena hai", "due",
    "उधार", "उधारी", "बाकी", "देना है", "खाता",
    "ಬಾಕಿ", "ಸಾಲ", "கடன்", "வரவேண்டும்", "బాకీ", "అప్పు", "ఇవ్వాలి",
  ],
  payment: [
    "paid", "pay kiya", "diya", "diye", "jama", "vasool", "received", "wapsi", "wapas", "repay",
    "दिया", "दिए", "जमा", "वसूल", "वापस",
    "ಕೊಟ್ಟ", "ಕೊಟ್ಟಿದ್ದಾನೆ", "ತೀರಿಸಿದ", "கொடுத்தார்", "கொடுத்தான்", "செலுத்தினார்", "వసూలు", "ఇచ్చాడు", "చెల్లించాడు",
  ].filter(Boolean),
  question: [
    "kitna", "kitne", "kitni", "how much", "how many", "what is", "batao", "bataiye", "bata",
    "कितना", "कितने", "कितनी", "बताओ", "बताइए", "क्या है",
    "ಎಷ್ಟು", "ಎಷ್ಟಿದೆ", "எவ்வளவு", "எத்தனை", "ఎంత", "ఎన్ని", "ఎంతో",
  ],
  earn: [
    "earn", "earned", "earning", "kamai", "kamaya", "income", "total sale", "aaj ka sale",
    "report", "hisaab", "summary", "collection",
    "कमाई", "कमाया", "हिसाब", "रिपोर्ट", "बिक्री कितनी", "आज का",
    "ಗಳಿಕೆ", "ಎಷ್ಟು ಮಾರಾಟ", "ಹಿಸಾಬ್", "வருமானம்", "விற்பனை எவ்வளவு", "கணக்கு",
    "సంపాదన", "ఎంత అమ్మకం", "లెక్కలు", "నేటి అమ్మక",
  ],
  stock: [
    "stock", "saman", "maal", "bacha", "inventory",
    "स्टॉक", "स्टॉक में", "सामान", "बचा", "कितना बचा",
    "ಸ್ಟಾಕ್", "ಸಾಮಾನು", "ஸ்டாக்", "இருப்பு", "ஸ்டாக்கில்", "స్టాక్", "మిగిలి",
  ],
  stockAdd: [
    "add stock", "stock add", "stock mein dalo", "maal aaya", "naya maal", "khareeda", "kharida",
    "restock", "stock badhao", "स्टॉक जोड़ो", "स्टॉक में डालो", "माल आया", "खरीदा", "खरीद लाया",
    "ಸ್ಟಾಕ್ ಸೇರಿಸಿ", "ಹೊಸ ಸ್ಟಾಕ್", "ஸ்டாக் சேர்", "புதிய ஸ்டாக்", "స్టాక్ జోడించు", "కొత్త స్టాక్",
  ],
  stockAddVerb: [
    "add", "dalo", "daal", "jodo", "badhao", "bhar", "डालो", "डाल", "जोड़ो", "जोड़", "बढ़ाओ", "भर",
    "ಸೇರಿಸಿ", "ಹಾಕು", "சேர்", "போடு", "சேர்க்க", "జోడించు", "వేయి", "చేర్చు",
  ],
  reminder: [
    "remind", "reminder", "yaad", "yaad dilana", "yaad rakhna", "alarm",
    "याद", "याद दिलाना", "याद दिलाओ", "रिमाइंडर",
    "ನೆನಪಿಸು", "ನೆನಪು", "ಜ್ಞಾಪನೆ", "நினைவூட்டு", "ஞாபகப்படுத்து", "గుర్తుచేయి", "గుర్తు", "రిమైండర్",
  ],
  greeting: [
    "hello", "hi", "hey", "namaste", "namaskar", "namaskara", "vanakkam", "good morning", "good evening",
    "नमस्ते", "नमस्कार", "हैलो", "ಹಾಯ್", "ನಮಸ್ಕಾರ", "வணக்கம்", "హలో", "నమస్కారం", "నమస్తే",
  ],
  help: [
    "help", "madad", "sahayata", "udhavi", "मदद", "सहायता", "मदत", "ಸಹಾಯ", "உதவி", "సహాయం", "సహాయ",
  ],
  yes: [
    "yes", "haan", "ha", "han", "haanji", "ok", "okay", "theek", "theek hai", "sahi", "correct", "save", "sure", "done", "bilkul",
    "हाँ", "हां", "जी", "ठीक है", "ठीक", "सही", "सेव", "बिल्कुल",
    "ಹೌದು", "ಸರಿ", "ஆம்", "சரி", "ஓகே", "ஆமா", "అవును", "సరే", "ఓకే", "అలాగే",
  ],
  no: [
    "no", "nahi", "nahin", "nhi", "cancel", "galat", "ruk", "रद्द",
    "नहीं", "नही", "ना", "रद्द करो", "गलत", "रुको",
    "ಇಲ್ಲ", "ಬೇಡ",
    "இல்லை", "வேண்டாம்",
    "కాదు", "వద్దు", "ఓద్దు",
  ].filter(Boolean),
};

function hasAny(text: string, words: string[]): boolean {
  return words.some((w) => (isLatin(w) ? text.split(" ").some((t) => t === w || (w.length >= 4 && t.startsWith(w))) : text.includes(w)));
}
function includesAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w));
}

// ── Date parsing for reminders ───────────────────────────────
export interface DueHit { dueAt: Date; label: "today" | "tomorrow" | "dayAfter" }

export function findDue(text: string, now = new Date()): DueHit | null {
  let dayOffset: number | null = null;
  let label: DueHit["label"] = "tomorrow";
  if (includesAny(text, ["परसों", "parso", "day after"])) { dayOffset = 2; label = "dayAfter"; }
  else if (includesAny(text, ["tomorrow", "कल", "kal", "ನಾಳೆ", "naale", "நாளை", "naalai", "రేపు", "repu"])) { dayOffset = 1; label = "tomorrow"; }
  else if (includesAny(text, ["today", "आज", "aaj", "ಇಂದು", "indu", "இன்று", "inru", "ఈరోజు", "eroju"])) { dayOffset = 0; label = "today"; }
  if (dayOffset === null) return null;

  let hour = 9, minute = 0;
  if (includesAny(text, ["morning", "सुबह", "subah", "subeh", "ಬೆಳಿಗ್ಗೆ", "beligge", "காலை", "kaalai", "ఉదయం", "udayam"])) hour = 8;
  else if (includesAny(text, ["afternoon", "दोपहर", "dopahar", "ಮಧ್ಯಾಹ್ನ", "மதியம்", "మధ్యాహ్నం"])) hour = 14;
  else if (includesAny(text, ["evening", "शाम", "shaam", "sham", "ಸಂಜೆ", "sanje", "மாலை", "maalai", "సాయంత్రం", "sayantram"])) hour = 18;
  else if (includesAny(text, ["night", "रात", "raat", "ರಾತ್ರಿ", "இரவு", "iravu", "రాత్రి"])) hour = 20;
  const baje = text.match(/(\d{1,2})\s*(baje|बजे|ಗಂಟೆಗೆ|மணிக்கு|గంటలకు)/);
  if (baje) { hour = parseInt(baje[1], 10); if (hour < 7) hour += 12; }

  const d = new Date(now);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return { dueAt: d, label };
}

// ── Name extraction for credit/payment ───────────────────────
const NAME_STOP = new Set([
  "me", "mera", "mere", "ko", "ne", "ka", "ki", "ke", "se", "hai", "mein", "aur", "the", "a",
  "मुझे", "मेरा", "मेरे", "को", "ने", "का", "की", "के", "से", "है",
  "ಇದ್ದಾನೆ", "ಇದ್ದಾಳೆ", "ಗೆ", "ಕ್ಕೆ", "க்கு", "கிட்ட", "కి", "కు", "గారు",
  // action verbs / request words — never customer names
  "want", "note", "record", "add", "write", "please", "pls",
  "लिखना", "लिखनी", "लिखो", "लिखिए", "चाहिए", "करना", "करनी", "करो", "दिलाना", "दिलाओ",
  "ಬರೆಯಬೇಕು", "ಬರೆ", "ಬೇಕು", "ಮಾಡು", "ಮಾಡಬೇಕು", "ಆಗಬೇಕು",
  "எழுதணும்", "எழுது", "எழுதவும்", "வேண்டும்", "பதிவு", "செய்", "செய்ய", "செய்யணும்",
  "నమోదు", "చేయాలి", "చేయి", "కావాలి", "రాయి", "రాయాలి", "చేసి", "పెట్టు",
]);

export function extractName(text: string): string | null {
  const tokens = text.split(" ").filter(Boolean);
  // Strategy: token(s) immediately before a credit keyword or postposition (ne/ko/ने/को/garu)
  const anchors = ["owes", "owe", "ne", "ko", "ने", "को", "ಗಾರು", "గారు"];
  for (let i = 0; i < tokens.length; i++) {
    if (anchors.includes(tokens[i]) && i > 0) {
      const cand: string[] = [];
      for (let j = i - 1; j >= 0 && cand.length < 2; j--) {
        const t = tokens[j];
        if (NAME_STOP.has(t) || /\d/.test(t) || SMALL[t] !== undefined || MULT[t] !== undefined) break;
        if (isLatin(t) && t.length < 2) break;
        cand.unshift(t);
      }
      if (cand.length) return cand.map(capitalizeWord).join(" ");
    }
  }
  // Fallback: first token that isn't a stopword / number / keyword (works for
  // Indic-script names like రమేష్ or रमेश too)
  for (const t of tokens) {
    if (NAME_STOP.has(t) || /\d/.test(t) || SMALL[t] !== undefined || MULT[t] !== undefined) continue;
    if (hasAny(t, [...KW.sell, ...KW.credit, ...KW.payment, ...KW.reminder])) continue;
    if (CURRENCY_WORDS.includes(t) || KW.question.includes(t)) continue;
    if (isLatin(t) && t.length >= 3) return capitalizeWord(t);
    if (!isLatin(t) && t.length >= 2) return t;
  }
  return null;
}

function capitalizeWord(s: string): string {
  if (!isLatin(s)) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ── Main intent detection ────────────────────────────────────
export function detectIntent(text: string): { intent: IntentName; score: number } {
  const t = ` ${text} `;
  const words = text.split(" ");
  const isShort = words.length <= 3;

  const q = hasAny(text, KW.question);
  const hasCredit = hasAny(t, KW.credit);
  const hasPayment = hasAny(t, KW.payment);
  const hasSell = hasAny(t, KW.sell);
  const hasStock = hasAny(t, KW.stock);
  const hasStockAdd = includesAny(text, KW.stockAdd);
  const hasReminder = hasAny(t, KW.reminder);
  const hasEarn = hasAny(t, KW.earn);
  const hasGreet = hasAny(text, KW.greeting);
  const hasHelp = hasAny(text, KW.help);

  // reminder is very distinctive
  if (hasReminder) return { intent: "reminder", score: 0.9 };
  // udhaar query: question word + credit word, no sell verb
  if (q && hasCredit && !hasSell) return { intent: "udhaar_query", score: 0.85 };
  // payment (someone gave money back)
  if (hasPayment && !hasSell) return { intent: "payment", score: 0.8 };
  // credit record
  if (hasCredit && !q) return { intent: "credit", score: 0.85 };
  // earnings / report
  if ((q && (hasEarn || hasSell)) || hasEarn) return { intent: "earnings", score: 0.8 };
  // stock add before stock check ("add 20 kg rice to stock", "cheeni stock badhao")
  const hasAddVerb = hasAny(t, KW.stockAddVerb);
  if (hasStockAdd || (hasAddVerb && hasStock)) return { intent: "stock_add", score: 0.85 };
  if (hasStock) return { intent: "stock_check", score: 0.75 };
  // sale
  if (hasSell) return { intent: "sale", score: 0.85 };
  // greeting only when short
  if (hasGreet && isShort) return { intent: "greeting", score: 0.7 };
  if (hasHelp) return { intent: "help", score: 0.7 };
  // product + amount with no other marker → assume sale
  const hits = findAmounts(text);
  if (hits.length > 0) return { intent: "sale", score: 0.5 };
  return { intent: "unknown", score: 0 };
}

export function isYes(text: string): boolean {
  const words = text.split(" ");
  return KW.yes.some((w) => (isLatin(w) ? words.includes(w) : text.includes(w)));
}
export function isNo(text: string): boolean {
  const words = text.split(" ");
  return KW.no.some((w) => (isLatin(w) ? words.includes(w) : text.includes(w)));
}

// Remove trigger words to isolate reminder task text
const REMINDER_TRIGGERS = [
  "remind me to", "remind me", "mujhe yaad dilana", "yaad dilana", "yaad dilao", "yaad rakhna", "reminder",
  "याद दिलाना", "याद दिलाओ", "मुझे याद", "रिमाइंडर", "ನೆನಪಿಸು", "ನೆನಪು ಮಾಡು", "ಜ್ಞಾಪನೆ",
  "நினைவூட்டு", "ஞாபகப்படுத்து", "எனக்கு நினைவூட்டு", "గుర్తుచేయి", "గుర్తు చేయి", "నాకు గుర్తుచేయి", "రిమైండర్",
];
const DUE_WORDS = [
  "tomorrow", "today", "morning", "evening", "afternoon", "night", "day after tomorrow", "parso", "kal", "aaj",
  "आज", "कल", "परसों", "सुबह", "शाम", "रात", "दोपहर",
  "ನಾಳೆ", "ಇಂದು", "ಬೆಳಿಗ್ಗೆ", "ಸಂಜೆ", "ರಾತ್ರಿ", "நாளை", "இன்று", "காலை", "மாலை", "இரவு",
  "రేపు", "ఈరోజు", "ఉదయం", "సాయంత్రం", "రాత్రి",
];

export function extractReminderTask(text: string): string {
  let t = text;
  for (const tr of REMINDER_TRIGGERS) t = t.split(tr).join(" ");
  for (const dw of DUE_WORDS) {
    t = isLatin(dw) ? t.replace(new RegExp(`\\b${dw}\\b`, "g"), " ") : t.split(dw).join(" ");
  }
  t = t.replace(/\d{1,2}\s*(baje|बजे|ಗಂಟೆಗೆ|மணிக்கு|గంటలకు)/g, " ");
  t = t.replace(/\s+/g, " ").trim();
  // strip leading connectors
  t = t.replace(/^(to|को|ಕೆ|கு|కి)\s+/i, "");
  if (isLatin(t) && t.length > 0) t = t.charAt(0).toUpperCase() + t.slice(1);
  return t;
}

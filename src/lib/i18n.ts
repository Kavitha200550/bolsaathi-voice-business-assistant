// ─────────────────────────────────────────────────────────────
// BolSaathi i18n — English, Hindi, Kannada, Tamil, Telugu
// ─────────────────────────────────────────────────────────────

export type Lang = "en" | "hi" | "kn" | "ta" | "te";

export const LANGS: {
  code: Lang;
  name: string;
  native: string;
  speechLang: string;
  hint: string;
}[] = [
  { code: "en", name: "English", native: "English", speechLang: "en-IN", hint: "Speak in English" },
  { code: "hi", name: "Hindi", native: "हिन्दी", speechLang: "hi-IN", hint: "हिन्दी में बोलें" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", speechLang: "kn-IN", hint: "ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ" },
  { code: "ta", name: "Tamil", native: "தமிழ்", speechLang: "ta-IN", hint: "தமிழில் பேசுங்கள்" },
  { code: "te", name: "Telugu", native: "తెలుగు", speechLang: "te-IN", hint: "తెలుగులో మాట్లాడండి" },
];

export const UNIT_LABELS: Record<string, Record<Lang, string>> = {
  kg: { en: "kg", hi: "किलो", kn: "ಕಿಲೋ", ta: "கிலோ", te: "కిలో" },
  g: { en: "g", hi: "ग्राम", kn: "ಗ್ರಾಂ", ta: "கிராம்", te: "గ్రాములు" },
  L: { en: "L", hi: "लीटर", kn: "ಲೀಟರ್", ta: "லிட்டர்", te: "లీటర్" },
  ml: { en: "ml", hi: "मि.ली.", kn: "ಮಿ.ಲೀ.", ta: "மி.லீ.", te: "మి.లీ." },
  pkt: { en: "pkt", hi: "पैकेट", kn: "ಪ್ಯಾಕೆಟ್", ta: "பாக்கெட்", te: "ప్యాకెట్" },
  pc: { en: "pcs", hi: "पीस", kn: "ಪೀಸ್", ta: "பீஸ்", te: "పీసులు" },
  dozen: { en: "dozen", hi: "दर्जन", kn: "ಡಜನ್", ta: "டசன்", te: "డజను" },
};

export function unitLabel(unit: string | null | undefined, lang: Lang): string {
  if (!unit) return "";
  return UNIT_LABELS[unit]?.[lang] ?? unit;
}

export function fmtRs(n: number): string {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

// ── UI strings ───────────────────────────────────────────────
type UIKey =
  | "tagline" | "tabHome" | "tabHisaab" | "tabStock" | "tabReminders"
  | "tapToSpeak" | "listening" | "youSaid" | "typeHere" | "send"
  | "chooseLanguage" | "micNotSupported" | "micBlocked" | "noSpeech"
  | "confirm" | "cancel" | "todaySale" | "transactions" | "pendingUdhaar"
  | "stockItems" | "thisWeek" | "lowStock" | "upcomingReminders" | "topUdhaar"
  | "allGood" | "all" | "sales" | "udhaar" | "payments" | "addItem" | "addReminder"
  | "itemName" | "quantity" | "price" | "save" | "done" | "noTransactions"
  | "noReminders" | "noStock" | "today" | "yesterday" | "tomorrow" | "sale"
  | "credit" | "payment" | "viewAll" | "refresh" | "online" | "trySaying"
  | "speakNow" | "processing" | "low" | "inStock" | "dashboardTitle" | "historyTitle"
  | "stockTitle" | "remindersTitle" | "tapMicHint" | "quickActions" | "totalTx"
  | "weeklySale" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

const UI: Record<Lang, Record<UIKey, string>> = {
  en: {
    tagline: "Your voice shop assistant",
    tabHome: "Home", tabHisaab: "Hisaab", tabStock: "Stock", tabReminders: "Reminders",
    tapToSpeak: "Tap & Speak", listening: "Listening…", youSaid: "You said",
    typeHere: "Or type here…", send: "Send", chooseLanguage: "Choose your language",
    micNotSupported: "Voice not supported on this browser — please type instead.",
    micBlocked: "Microphone blocked. Please allow mic permission or type below.",
    noSpeech: "I couldn't hear you. Please try again or type below.",
    confirm: "Yes, save it", cancel: "No, cancel",
    todaySale: "Today's Sale", transactions: "Transactions", pendingUdhaar: "Pending Udhaar",
    stockItems: "Stock Items", thisWeek: "This Week", lowStock: "Low Stock",
    upcomingReminders: "Reminders", topUdhaar: "Udhaar to Collect", allGood: "All stock looks good!",
    all: "All", sales: "Sales", udhaar: "Udhaar", payments: "Payments",
    addItem: "Add item", addReminder: "Add reminder", itemName: "Item name",
    quantity: "Qty", price: "Price ₹", save: "Save", done: "Done",
    noTransactions: "No transactions yet. Say “sold rice for 100” to begin!",
    noReminders: "No reminders. Say “remind me to order milk tomorrow”.",
    noStock: "No stock items yet.", today: "Today", yesterday: "Yesterday", tomorrow: "Tomorrow",
    sale: "Sale", credit: "Udhaar", payment: "Payment", viewAll: "View all", refresh: "Refresh",
    online: "Online", trySaying: "Try saying", speakNow: "Speak now…", processing: "Thinking…",
    low: "LOW", inStock: "in stock", dashboardTitle: "Report", historyTitle: "Hisaab — Transactions",
    stockTitle: "Stock", remindersTitle: "Reminders", tapMicHint: "Tap the mic & speak in your language",
    quickActions: "Quick questions", totalTx: "Total", weeklySale: "Weekly sales",
    mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun",
  },
  hi: {
    tagline: "आपकी दुकान का बोलने वाला साथी",
    tabHome: "होम", tabHisaab: "हिसाब", tabStock: "स्टॉक", tabReminders: "यादें",
    tapToSpeak: "दबाएँ और बोलें", listening: "सुन रहा हूँ…", youSaid: "आपने कहा",
    typeHere: "या यहाँ लिखें…", send: "भेजें", chooseLanguage: "अपनी भाषा चुनें",
    micNotSupported: "इस ब्राउज़र में आवाज़ नहीं चलती — कृपया लिखकर भेजें।",
    micBlocked: "माइक बंद है। कृपया माइक की अनुमति दें या नीचे लिखें।",
    noSpeech: "आवाज़ सुनाई नहीं दी। फिर से बोलें या नीचे लिखें।",
    confirm: "हाँ, सेव करें", cancel: "नहीं, रद्द करें",
    todaySale: "आज की बिक्री", transactions: "लेन-देन", pendingUdhaar: "बाकी उधार",
    stockItems: "स्टॉक सामान", thisWeek: "इस हफ़्ते", lowStock: "कम स्टॉक",
    upcomingReminders: "यादें", topUdhaar: "वसूल करना है", allGood: "सभी स्टॉक ठीक है!",
    all: "सभी", sales: "बिक्री", udhaar: "उधार", payments: "जमा",
    addItem: "सामान जोड़ें", addReminder: "याद जोड़ें", itemName: "सामान का नाम",
    quantity: "मात्रा", price: "दाम ₹", save: "सेव करें", done: "हो गया",
    noTransactions: "अभी कोई लेन-देन नहीं। बोलिए “चावल 100 रुपये का बेचा”!",
    noReminders: "कोई याद नहीं। बोलिए “कल दूध मंगवाने की याद दिलाना”।",
    noStock: "स्टॉक में कुछ नहीं है।", today: "आज", yesterday: "कल", tomorrow: "कल",
    sale: "बिक्री", credit: "उधार", payment: "जमा", viewAll: "सब देखें", refresh: "रीफ्रेश",
    online: "ऑनलाइन", trySaying: "ऐसे बोलें", speakNow: "अब बोलिए…", processing: "सोच रहा हूँ…",
    low: "कम", inStock: "स्टॉक में", dashboardTitle: "रिपोर्ट", historyTitle: "हिसाब — लेन-देन",
    stockTitle: "स्टॉक", remindersTitle: "यादें", tapMicHint: "माइक दबाएँ और अपनी भाषा में बोलें",
    quickActions: "जल्दी सवाल", totalTx: "कुल", weeklySale: "हफ़्ते की बिक्री",
    mon: "सोम", tue: "मंगल", wed: "बुध", thu: "गुरु", fri: "शुक्र", sat: "शनि", sun: "रवि",
  },
  kn: {
    tagline: "ನಿಮ್ಮ ಅಂಗಡಿಯ ಧ್ವನಿ ಸಹಾಯಕಿ",
    tabHome: "ಮುಖಪುಟ", tabHisaab: "ಹಿಸಾಬ್", tabStock: "ಸ್ಟಾಕ್", tabReminders: "ಜ್ಞಾಪನೆಗಳು",
    tapToSpeak: "ಒತ್ತಿ ಮಾತನಾಡಿ", listening: "ಕೇಳುತ್ತಿದ್ದೇನೆ…", youSaid: "ನೀವು ಹೇಳಿದ್ದು",
    typeHere: "ಅಥವಾ ಇಲ್ಲಿ ಬರೆಯಿರಿ…", send: "ಕಳುಹಿಸಿ", chooseLanguage: "ನಿಮ್ಮ ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ",
    micNotSupported: "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಇಲ್ಲ — ದಯವಿಟ್ಟು ಬರೆದು ಕಳುಹಿಸಿ.",
    micBlocked: "ಮೈಕ್ ಬ್ಲಾಕ್ ಆಗಿದೆ. ಅನುಮತಿ ಕೊಡಿ ಅಥವಾ ಕೆಳಗೆ ಬರೆಯಿರಿ.",
    noSpeech: "ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೆ ಹೇಳಿ ಅಥವಾ ಬರೆಯಿರಿ.",
    confirm: "ಹೌದು, ಉಳಿಸಿ", cancel: "ಬೇಡ, ರದ್ದು",
    todaySale: "ಇಂದಿನ ಮಾರಾಟ", transactions: "ವಹಿವಾಟುಗಳು", pendingUdhaar: "ಬಾಕಿ ಸಾಲ",
    stockItems: "ಸ್ಟಾಕ್ ವಸ್ತುಗಳು", thisWeek: "ಈ ವಾರ", lowStock: "ಕಡಿಮೆ ಸ್ಟಾಕ್",
    upcomingReminders: "ಜ್ಞಾಪನೆಗಳು", topUdhaar: "ಸಂಗ್ರಹಿಸಬೇಕಾದ ಸಾಲ", allGood: "ಎಲ್ಲಾ ಸ್ಟಾಕ್ ಚೆನ್ನಾಗಿದೆ!",
    all: "ಎಲ್ಲಾ", sales: "ಮಾರಾಟ", udhaar: "ಸಾಲ", payments: "ಜಮಾ",
    addItem: "ವಸ್ತು ಸೇರಿಸಿ", addReminder: "ಜ್ಞಾಪನೆ ಸೇರಿಸಿ", itemName: "ವಸ್ತುವಿನ ಹೆಸರು",
    quantity: "ಪ್ರಮಾಣ", price: "ಬೆಲೆ ₹", save: "ಉಳಿಸಿ", done: "ಆಯಿತು",
    noTransactions: "ಇನ್ನೂ ವಹಿವಾಟು ಇಲ್ಲ. “ಅಕ್ಕಿ 100 ರೂಪಾಯಿಗೆ ಮಾರಿದ್ದೇನೆ” ಎಂದು ಹೇಳಿ!",
    noReminders: "ಜ್ಞಾಪನೆ ಇಲ್ಲ. “ನಾಳೆ ಹಾಲು ತರಲು ನೆನಪಿಸು” ಎಂದು ಹೇಳಿ.",
    noStock: "ಸ್ಟಾಕ್‌ನಲ್ಲಿ ಏನೂ ಇಲ್ಲ.", today: "ಇಂದು", yesterday: "ನಿನ್ನೆ", tomorrow: "ನಾಳೆ",
    sale: "ಮಾರಾಟ", credit: "ಸಾಲ", payment: "ಜಮಾ", viewAll: "ಎಲ್ಲಾ ನೋಡಿ", refresh: "ರಿಫ್ರೆಶ್",
    online: "ಆನ್‌ಲೈನ್", trySaying: "ಹೀಗೆ ಹೇಳಿ", speakNow: "ಈಗ ಹೇಳಿ…", processing: "ಯೋಚಿಸುತ್ತಿದ್ದೇನೆ…",
    low: "ಕಡಿಮೆ", inStock: "ಸ್ಟಾಕ್‌ನಲ್ಲಿ", dashboardTitle: "ವರದಿ", historyTitle: "ಹಿಸಾಬ್ — ವಹಿವಾಟು",
    stockTitle: "ಸ್ಟಾಕ್", remindersTitle: "ಜ್ಞಾಪನೆಗಳು", tapMicHint: "ಮೈಕ್ ಒತ್ತಿ ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಹೇಳಿ",
    quickActions: "ತ್ವರಿತ ಪ್ರಶ್ನೆಗಳು", totalTx: "ಒಟ್ಟು", weeklySale: "ವಾರದ ಮಾರಾಟ",
    mon: "ಸೋಮ", tue: "ಮಂಗಳ", wed: "ಬುಧ", thu: "ಗುರು", fri: "ಶುಕ್ರ", sat: "ಶನಿ", sun: "ಭಾನು",
  },
  ta: {
    tagline: "உங்கள் கடையின் குரல் உதவியாளர்",
    tabHome: "முகப்பு", tabHisaab: "கணக்கு", tabStock: "ஸ்டாக்", tabReminders: "நினைவூட்டல்",
    tapToSpeak: "தட்டி பேசுங்கள்", listening: "கேட்கிறேன்…", youSaid: "நீங்கள் சொன்னது",
    typeHere: "அல்லது இங்கே எழுதுங்கள்…", send: "அனுப்பு", chooseLanguage: "உங்கள் மொழியைத் தேர்வு செய்க",
    micNotSupported: "இந்த உலாவியில் குரல் இல்லை — தயவுசெய்து தட்டச்சு செய்க.",
    micBlocked: "மைக் தடுக்கப்பட்டது. அனுமதி கொடுங்கள் அல்லது எழுதுங்கள்.",
    noSpeech: "கேட்கவில்லை. மீண்டும் சொல்லுங்கள் அல்லது எழுதுங்கள்.",
    confirm: "ஆம், சேமி", cancel: "வேண்டாம்",
    todaySale: "இன்றைய விற்பனை", transactions: "பரிவர்த்தனைகள்", pendingUdhaar: "நிலுவை கடன்",
    stockItems: "ஸ்டாக் பொருட்கள்", thisWeek: "இந்த வாரம்", lowStock: "குறைந்த ஸ்டாக்",
    upcomingReminders: "நினைவூட்டல்கள்", topUdhaar: "வசூலிக்க வேண்டிய கடன்", allGood: "எல்லா ஸ்டாக்கும் நன்றாக உள்ளது!",
    all: "அனைத்தும்", sales: "விற்பனை", udhaar: "கடன்", payments: "வசூல்",
    addItem: "பொருள் சேர்", addReminder: "நினைவூட்டல் சேர்", itemName: "பொருள் பெயர்",
    quantity: "அளவு", price: "விலை ₹", save: "சேமி", done: "முடிந்தது",
    noTransactions: "இன்னும் பரிவர்த்தனை இல்லை. “அரிசி 100 ரூபாய்க்கு விற்றேன்” என்று சொல்லுங்கள்!",
    noReminders: "நினைவூட்டல் இல்லை. “நாளை பால் ஆர்டர் செய்ய நினைவூட்டு” என்று சொல்லுங்கள்.",
    noStock: "ஸ்டாக்கில் எதுவும் இல்லை.", today: "இன்று", yesterday: "நேற்று", tomorrow: "நாளை",
    sale: "விற்பனை", credit: "கடன்", payment: "வசூல்", viewAll: "அனைத்தும்", refresh: "புதுப்பி",
    online: "ஆன்லைன்", trySaying: "இப்படி சொல்லுங்கள்", speakNow: "இப்போது பேசுங்கள்…", processing: "யோசிக்கிறேன்…",
    low: "குறைவு", inStock: "ஸ்டாக்கில்", dashboardTitle: "அறிக்கை", historyTitle: "கணக்கு — பரிவர்த்தனை",
    stockTitle: "ஸ்டாக்", remindersTitle: "நினைவூட்டல்கள்", tapMicHint: "மைக்கைத் தட்டி உங்கள் மொழியில் பேசுங்கள்",
    quickActions: "விரைவு கேள்விகள்", totalTx: "மொத்தம்", weeklySale: "வார விற்பனை",
    mon: "திங்கள்", tue: "செவ்வாய்", wed: "புதன்", thu: "வியாழன்", fri: "வெள்ளி", sat: "சனி", sun: "ஞாயிறு",
  },
  te: {
    tagline: "మీ దుకాణం వాయిస్ సహాయకుడు",
    tabHome: "హోమ్", tabHisaab: "లెక్కలు", tabStock: "స్టాక్", tabReminders: "రిమైండర్లు",
    tapToSpeak: "నొక్కి మాట్లాడండి", listening: "వింటున్నాను…", youSaid: "మీరు చెప్పింది",
    typeHere: "లేదా ఇక్కడ రాయండి…", send: "పంపు", chooseLanguage: "మీ భాష ఎంచుకోండి",
    micNotSupported: "ఈ బ్రౌజర్‌లో వాయిస్ లేదు — దయచేసి టైప్ చేయండి.",
    micBlocked: "మైక్ బ్లాక్ అయింది. అనుమతి ఇవ్వండి లేదా క్రింద రాయండి.",
    noSpeech: "వినపడలేదు. మళ్ళీ చెప్పండి లేదా రాయండి.",
    confirm: "అవును, సేవ్ చేయి", cancel: "వద్దు, రద్దు",
    todaySale: "నేటి అమ్మకాలు", transactions: "లావాదేవీలు", pendingUdhaar: "బాకీలు",
    stockItems: "స్టాక్ వస్తువులు", thisWeek: "ఈ వారం", lowStock: "తక్కువ స్టాక్",
    upcomingReminders: "రిమైండర్లు", topUdhaar: "వసూలు చేయాల్సిన బాకీ", allGood: "స్టాక్ అంతా బాగుంది!",
    all: "అన్నీ", sales: "అమ్మకాలు", udhaar: "బాకీ", payments: "వసూలు",
    addItem: "వస్తువు జోడించు", addReminder: "రిమైండర్ జోడించు", itemName: "వస్తువు పేరు",
    quantity: "పరిమాణం", price: "ధర ₹", save: "సేవ్", done: "అయింది",
    noTransactions: "ఇంకా లావాదేవీలు లేవు. “బియ్యం 100 రూపాయలకు అమ్మాను” అని చెప్పండి!",
    noReminders: "రిమైండర్లు లేవు. “రేపు పాలు తెమ్మని గుర్తుచేయి” అని చెప్పండి.",
    noStock: "స్టాక్‌లో ఏమీ లేదు.", today: "ఈరోజు", yesterday: "నిన్న", tomorrow: "రేపు",
    sale: "అమ్మకం", credit: "బాకీ", payment: "వసూలు", viewAll: "అన్నీ చూడు", refresh: "రిఫ్రెష్",
    online: "ఆన్‌లైన్", trySaying: "ఇలా చెప్పండి", speakNow: "ఇప్పుడు చెప్పండి…", processing: "ఆలోచిస్తున్నాను…",
    low: "తక్కువ", inStock: "స్టాక్‌లో", dashboardTitle: "నివేదిక", historyTitle: "లెక్కలు — లావాదేవీలు",
    stockTitle: "స్టాక్", remindersTitle: "రిమైండర్లు", tapMicHint: "మైక్ నొక్కి మీ భాషలో మాట్లాడండి",
    quickActions: "త్వరిత ప్రశ్నలు", totalTx: "మొత్తం", weeklySale: "వారపు అమ్మకాలు",
    mon: "సోమ", tue: "మంగళ", wed: "బుధ", thu: "గురు", fri: "శుక్ర", sat: "శని", sun: "ఆది",
  },
};

export function ui(lang: Lang, key: UIKey): string {
  return UI[lang]?.[key] ?? UI.en[key];
}

// ── Spoken / chat replies ────────────────────────────────────
export const REPLIES = {
  welcome: {
    en: "Namaste! I am BolSaathi, your shop assistant. Tap the mic and speak — for example, “sold rice for 500 rupees” or “Ramesh owes me 200”. How can I help you?",
    hi: "नमस्ते! मैं बोलसाथी हूँ, आपकी दुकान की सहायक। माइक दबाकर बोलिए — जैसे “चावल 500 रुपये का बेचा” या “रमेश का 200 उधार”। बताइए, कैसे मदद करूँ?",
    kn: "ನಮಸ್ಕಾರ! ನಾನು ಬೋಲ್‌ಸಾಥಿ, ನಿಮ್ಮ ಅಂಗಡಿಯ ಸಹಾಯಕಿ. ಮೈಕ್ ಒತ್ತಿ ಹೇಳಿ — ಉದಾಹರಣೆಗೆ “ಅಕ್ಕಿ 500 ರೂಪಾಯಿಗೆ ಮಾರಿದ್ದೇನೆ”. ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?",
    ta: "வணக்கம்! நான் போல்சாத்தி, உங்கள் கடை உதவியாளர். மைக்கைத் தட்டிச் சொல்லுங்கள் — உதாரணம் “அரிசி 500 ரூபாய்க்கு விற்றேன்”. எப்படி உதவட்டும்?",
    te: "నమస్కారం! నేను బోల్‌సాథి, మీ దుకాణం సహాయకుడిని. మైక్ నొక్కి చెప్పండి — ఉదాహరణ “బియ్యం 500 రూపాయలకు అమ్మాను”. ఎలా సహాయం చేయాలి?",
  },
  greeting: {
    en: "Namaste! How can I help you? You can record a sale, give udhaar, check stock or set a reminder.",
    hi: "नमस्ते! बताइए कैसे मदद करूँ? बिक्री लिख सकती हूँ, उधार दर्ज कर सकती हूँ, स्टॉक देख सकती हूँ या याद दिला सकती हूँ।",
    kn: "ನಮಸ್ಕಾರ! ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ? ಮಾರಾಟ ಬರೆಯಬಹುದು, ಸಾಲ ದಾಖಲಿಸಬಹುದು, ಸ್ಟಾಕ್ ನೋಡಬಹುದು ಅಥವಾ ಜ್ಞಾಪನೆ ಹಾಕಬಹುದು.",
    ta: "வணக்கம்! எப்படி உதவட்டும்? விற்பனை எழுதலாம், கடன் பதிவு செய்யலாம், ஸ்டாக் பார்க்கலாம் அல்லது நினைவூட்டலாம்.",
    te: "నమస్కారం! ఎలా సహాయం చేయాలి? అమ్మకం నమోదు చేయవచ్చు, బాకీ నమోదు చేయవచ్చు, స్టాక్ చూడవచ్చు లేదా రిమైండర్ పెట్టవచ్చు.",
  },
  unclear: {
    en: "Sorry, I did not understand. Please say it again — like “sold rice for 500 rupees” or “how much did I earn today?”.",
    hi: "माफ़ कीजिए, समझ नहीं आया। फिर से बोलिए — जैसे “चावल 500 रुपये का बेचा” या “आज कितनी कमाई हुई?”",
    kn: "ಕ್ಷಮಿಸಿ, ಅರ್ಥವಾಗಲಿಲ್ಲ. ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ — ಉದಾಹರಣೆಗೆ “ಅಕ್ಕಿ 500 ರೂಪಾಯಿಗೆ ಮಾರಿದ್ದೇನೆ” ಅಥವಾ “ಇಂದು ಎಷ್ಟು ಮಾರಾಟ?”",
    ta: "மன்னிக்கவும், புரியவில்லை. மீண்டும் சொல்லுங்கள் — உதாரணம் “அரிசி 500 ரூபாய்க்கு விற்றேன்” அல்லது “இன்று எவ்வளவு விற்பனை?”",
    te: "క్షమించండి, అర్థం కాలేదు. మళ్ళీ చెప్పండి — ఉదాహరణ “బియ్యం 500 రూపాయలకు అమ్మాను” లేదా “ఈరోజు ఎంత అమ్మకం?”",
  },
  askAmount: {
    en: "For how many rupees?",
    hi: "कितने रुपये का?",
    kn: "ಎಷ್ಟು ರೂಪಾಯಿಗೆ?",
    ta: "எத்தனை ரூபாய்க்கு?",
    te: "ఎన్ని రూపాయలకు?",
  },
  askProduct: {
    en: "Which item?",
    hi: "कौन सी चीज़?",
    kn: "ಯಾವ ವಸ್ತು?",
    ta: "எந்த பொருள்?",
    te: "ఏ వస్తువు?",
  },
  askCustomer: {
    en: "Which customer? Please tell me the name.",
    hi: "किस ग्राहक का? कृपया नाम बताइए।",
    kn: "ಯಾವ ಗ್ರಾಹಕ? ದಯವಿಟ್ಟು ಹೆಸರು ಹೇಳಿ.",
    ta: "எந்த வாடிக்கையாளர்? பெயரைச் சொல்லுங்கள்.",
    te: "ఏ కస్టమర్? దయచేసి పేరు చెప్పండి.",
  },
  askReminderTask: {
    en: "What should I remind you about?",
    hi: "किस बात की याद दिलाऊँ?",
    kn: "ಯಾವ ವಿಷಯ ನೆನಪಿಸಬೇಕು?",
    ta: "எதை நினைவூட்ட வேண்டும்?",
    te: "ఏ విషయం గుర్తుచేయాలి?",
  },
  askYesNo: {
    en: "Please say “yes” to save, or “no” to cancel.",
    hi: "सेव करने के लिए “हाँ” बोलिए, रद्द करने के लिए “नहीं”।",
    kn: "ಉಳಿಸಲು “ಹೌದು”, ರದ್ದು ಮಾಡಲು “ಬೇಡ” ಎಂದು ಹೇಳಿ.",
    ta: "சேமிக்க “ஆம்”, ரத்து செய்ய “வேண்டாம்” என்று சொல்லுங்கள்.",
    te: "సేవ్ చేయడానికి “అవును”, రద్దు చేయడానికి “వద్దు” అని చెప్పండి.",
  },
  cancelled: {
    en: "Okay, cancelled. Nothing was saved.",
    hi: "ठीक है, रद्द कर दिया। कुछ भी सेव नहीं हुआ।",
    kn: "ಸರಿ, ರದ್ದು ಮಾಡಿದೆ. ಏನೂ ಉಳಿಸಲಾಗಿಲ್ಲ.",
    ta: "சரி, ரத்து செய்தேன். எதுவும் சேமிக்கப்படவில்லை.",
    te: "సరే, రద్దు చేశాను. ఏమీ సేవ్ కాలేదు.",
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
    en: (n: string, a: string) => `Done! ${a} received from ${n} saved.`,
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
    hi: (t: string, w: string) => `हो गया! ${w} आपको याद दिला दूँगी: “${t}”।`,
    kn: (t: string, w: string) => `ಆಯಿತು! ${w} ನೆನಪಿಸುತ್ತೇನೆ: “${t}”.`,
    ta: (t: string, w: string) => `முடிந்தது! ${w} நினைவூட்டுகிறேன்: “${t}”.`,
    te: (t: string, w: string) => `పూర్తయింది! ${w} గుర్తుచేస్తాను: “${t}”.`,
  },
  help: {
    en: "You can say things like: “sold rice for 500”, “Ramesh owes me 200”, “how much did I earn today?”, “sugar stock?” or “remind me to order milk tomorrow”.",
    hi: "आप ऐसे बोल सकते हैं: “चावल 500 का बेचा”, “रमेश का 200 उधार”, “आज कितनी कमाई?”, “चीनी का स्टॉक?” या “कल दूध मंगवाने की याद दिलाना”।",
    kn: "ನೀವು ಹೀಗೆ ಹೇಳಬಹುದು: “ಅಕ್ಕಿ 500 ಕ್ಕೆ ಮಾರಿದ್ದೇನೆ”, “ರಮೇಶ್ 200 ಬಾಕಿ”, “ಇಂದು ಎಷ್ಟು ಮಾರಾಟ?”, “ಸಕ್ಕರೆ ಸ್ಟಾಕ್?” ಅಥವಾ “ನಾಳೆ ಹಾಲು ತರಲು ನೆನಪಿಸು”.",
    ta: "நீங்கள் இப்படி சொல்லலாம்: “அரிசி 500 க்கு விற்றேன்”, “ரமேஷ் 200 கடன்”, “இன்று எவ்வளவு விற்பனை?”, “சர்க்கரை ஸ்டாக்?” அல்லது “நாளை பால் ஆர்டர் நினைவூட்டு”.",
    te: "మీరు ఇలా చెప్పవచ్చు: “బియ్యం 500 కి అమ్మాను”, “రమేష్ 200 బాకీ”, “ఈరోజు ఎంత అమ్మకం?”, “చక్కెర స్టాక్?” లేదా “రేపు పాలు తెమ్మని గుర్తుచేయి”.",
  },
};

// Big guided action tiles — tapping one speaks a starter phrase that the
// engine turns into a step-by-step guided flow (it asks what is missing).
export interface Tile {
  key: "sale" | "udhaar" | "report" | "reminder";
  label: string;
  say: string;
}
export const TILES: Record<Lang, Tile[]> = {
  en: [
    { key: "sale", label: "Add Sale", say: "I want to record a sale" },
    { key: "udhaar", label: "Add Udhaar", say: "I want to note an udhaar" },
    { key: "report", label: "Today's Report", say: "How much did I earn today?" },
    { key: "reminder", label: "Remind Me", say: "remind me" },
  ],
  hi: [
    { key: "sale", label: "बिक्री लिखें", say: "बिक्री लिखनी है" },
    { key: "udhaar", label: "उधार लिखें", say: "उधार लिखना है" },
    { key: "report", label: "आज की कमाई", say: "आज कितनी कमाई हुई?" },
    { key: "reminder", label: "याद दिलाएं", say: "याद दिलाना" },
  ],
  kn: [
    { key: "sale", label: "ಮಾರಾಟ ಬರೆಯಿರಿ", say: "ಮಾರಾಟ ಬರೆಯಬೇಕು" },
    { key: "udhaar", label: "ಸಾಲ ಬರೆಯಿರಿ", say: "ಸಾಲ ಬರೆಯಬೇಕು" },
    { key: "report", label: "ಇಂದಿನ ಗಳಿಕೆ", say: "ಇಂದು ಎಷ್ಟು ಮಾರಾಟ?" },
    { key: "reminder", label: "ನೆನಪಿಸಿ", say: "ನೆನಪಿಸು" },
  ],
  ta: [
    { key: "sale", label: "விற்பனை எழுது", say: "விற்பனை எழுதணும்" },
    { key: "udhaar", label: "கடன் எழுது", say: "கடன் எழுதணும்" },
    { key: "report", label: "இன்றைய வருவாய்", say: "இன்று எவ்வளவு விற்பனை?" },
    { key: "reminder", label: "நினைவூட்டு", say: "நினைவூட்டு" },
  ],
  te: [
    { key: "sale", label: "అమ్మకం నమోదు", say: "అమ్మకం నమోదు చేయాలి" },
    { key: "udhaar", label: "బాకీ నమోదు", say: "బాకీ నమోదు చేయాలి" },
    { key: "report", label: "నేటి సంపాదన", say: "ఈరోజు ఎంత అమ్మకం?" },
    { key: "reminder", label: "గుర్తుచేయి", say: "గుర్తుచేయి" },
  ],
};

// Quick suggestion chips per language
export const CHIPS: Record<Lang, string[]> = {
  en: ["How much did I earn today?", "Who owes me money?", "Ramesh owes me 200", "Remind me to order milk tomorrow"],
  hi: ["आज कितनी कमाई हुई?", "कितना उधार बाकी है?", "रमेश का 200 उधार", "कल दूध मंगवाने की याद दिलाना"],
  kn: ["ಇಂದು ಎಷ್ಟು ಮಾರಾಟ?", "ಎಷ್ಟು ಸಾಲ ಬಾಕಿ?", "ರಮೇಶ್ 200 ಬಾಕಿ", "ನಾಳೆ ಹಾಲು ತರಲು ನೆನಪಿಸು"],
  ta: ["இன்று எவ்வளவு விற்பனை?", "எவ்வளவு கடன் நிலுவை?", "ரமேஷ் 200 கடன்", "நாளை பால் ஆர்டர் நினைவூட்டு"],
  te: ["ఈరోజు ఎంత అమ్మకం?", "ఎంత బాకీ ఉంది?", "రమేష్ 200 బాకీ", "రేపు పాలు తెమ్మని గుర్తుచేయి"],
};

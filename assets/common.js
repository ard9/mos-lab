/* mos-lab: shared code (translations, study loading, storage backends, statistics). No build step. */
"use strict";

/* ---------- Translations ---------- */
/* Kurdish (ckb) strings are a DRAFT and must be checked by a native speaker. */
const I18N = {
  en: {
    dir: "ltr", name: "English",
    app_title: "Listening test", lang_label: "Language",
    feat_time: "About 20–30 minutes", feat_headphones: "Headphones and a quiet place", feat_save: "Progress is saved; take breaks any time",
    form_title: "Start the test",
    welcome: "Welcome! In this test you will listen to short speech recordings and rate them. It takes about 20–30 minutes. Your progress is saved after every answer, so you can take a break and come back later.",
    your_name: "Name or nickname", token: "Invitation code", start: "Start",
    name_required: "Please enter a name or nickname.", token_required: "Please enter your invitation code.",
    bad_token: "This invitation code is not valid.",
    consent_title: "Consent",
    consent_text: "Participation is voluntary. Your ratings are stored without your name in the results and are used only for research; summarized results may be published. You can stop at any time.",
    consent_check: "I have read this and agree to take part.", next: "Next", back: "Back",
    q_title: "A few questions",
    q_native: "Which of these are your native language(s)?", q_test_lang: "Which language(s) will you rate?",
    q_test_lang_hint: "Please rate only languages you speak natively.",
    q_headphones: "Are you using headphones?", q_hearing: "Do you have any known hearing problem?",
    yes: "Yes", no: "No", other: "Other",
    need_test_lang: "Please choose at least one language to rate.",
    headphones_note: "Please use headphones in a quiet place if you can.",
    train_title: "How to rate", train_examples: "Examples (not scored)",
    mos_instr: "Listen to each recording and rate how NATURAL it sounds, like a real person speaking. Do not judge the content of the sentence.",
    smos_instr: "Listen to the REFERENCE voice, then to the TEST recording. Rate how similar the two VOICES are (the speaker, not the words). Ignore audio quality and content.",
    mos_scale: { 5: "Excellent", 4: "Good", 3: "Fair", 2: "Poor", 1: "Bad" },
    smos_scale: { 5: "Same speaker", 4: "Very similar", 3: "Somewhat similar", 2: "Different", 1: "Completely different" },
    expected: "Typical rating", start_section: "Start",
    section_mos: "Naturalness", section_smos: "Voice similarity",
    play: "Play", replay: "Play again", reference: "Reference voice", test_rec: "Test recording",
    listen_first: "Listen to the whole recording before rating.",
    item_of: "Item {i} of {n}", submit: "Save and next", saving: "Saving…",
    save_error: "Could not save. Check your connection and try again.",
    break_title: "Section complete", break_text: "Thank you! You can take a short break. Your progress is saved; if you close this page, come back with the same link and code to continue.",
    continue: "Continue", done_title: "Thank you!", done_text: "You have finished the test. Thank you very much for your help.",
    resume_note: "Welcome back — continuing where you left off.",
    demo_banner: "DEMO MODE: answers are stored only in this browser.",
    draft_lang: "",
    lang_names: { fa: "Persian", ckb: "Central Kurdish (Sorani)", en: "English" },
  },
  fa: {
    dir: "rtl", name: "فارسی",
    app_title: "آزمون شنیداری", lang_label: "زبان",
    feat_time: "حدود ۲۰ تا ۳۰ دقیقه", feat_headphones: "با هدفون و در جای آرام", feat_save: "پیشرفت ذخیره می‌شود؛ هر وقت خواستید استراحت کنید",
    form_title: "شروع آزمون",
    welcome: "خوش آمدید! در این آزمون چند صدای کوتاه می‌شنوید و به آن‌ها نمره می‌دهید. حدود ۲۰ تا ۳۰ دقیقه طول می‌کشد. پیشرفت شما بعد از هر پاسخ ذخیره می‌شود؛ می‌توانید استراحت کنید و بعداً ادامه دهید.",
    your_name: "نام یا نام مستعار", token: "کد دعوت", start: "شروع",
    name_required: "لطفاً یک نام یا نام مستعار وارد کنید.", token_required: "لطفاً کد دعوت را وارد کنید.",
    bad_token: "این کد دعوت معتبر نیست.",
    consent_title: "رضایت‌نامه",
    consent_text: "شرکت در این آزمون داوطلبانه است. نمره‌های شما بدون نام در نتایج ذخیره می‌شوند و فقط برای پژوهش استفاده می‌شوند؛ نتایج خلاصه‌شده ممکن است منتشر شوند. هر وقت بخواهید می‌توانید آزمون را متوقف کنید.",
    consent_check: "این متن را خواندم و با شرکت در آزمون موافقم.", next: "بعدی", back: "قبلی",
    q_title: "چند سؤال کوتاه",
    q_native: "زبان مادری شما کدام است؟", q_test_lang: "به صداهای کدام زبان نمره می‌دهید؟",
    q_test_lang_hint: "لطفاً فقط زبانی را انتخاب کنید که زبان مادری شماست.",
    q_headphones: "از هدفون استفاده می‌کنید؟", q_hearing: "مشکل شنوایی شناخته‌شده‌ای دارید؟",
    yes: "بله", no: "خیر", other: "دیگر",
    need_test_lang: "لطفاً حداقل یک زبان را برای نمره دادن انتخاب کنید.",
    headphones_note: "اگر می‌توانید، در جای آرام و با هدفون گوش دهید.",
    train_title: "روش نمره دادن", train_examples: "چند نمونه (نمره ثبت نمی‌شود)",
    mos_instr: "به هر صدا گوش دهید و نمره دهید که چقدر «طبیعی» است، یعنی چقدر شبیه صحبت یک انسان واقعی است. محتوای جمله را قضاوت نکنید.",
    smos_instr: "اول به «صدای مرجع» و بعد به «صدای آزمون» گوش دهید. نمره دهید که «صدای گوینده‌ها» چقدر شبیه هم است (خود گوینده، نه کلمات). کیفیت ضبط و محتوا را در نظر نگیرید.",
    mos_scale: { 5: "عالی", 4: "خوب", 3: "متوسط", 2: "ضعیف", 1: "بد" },
    smos_scale: { 5: "همان گوینده", 4: "خیلی شبیه", 3: "تا حدی شبیه", 2: "متفاوت", 1: "کاملاً متفاوت" },
    expected: "نمره‌ی معمول", start_section: "شروع",
    section_mos: "طبیعی بودن", section_smos: "شباهت صدا",
    play: "پخش", replay: "پخش دوباره", reference: "صدای مرجع", test_rec: "صدای آزمون",
    listen_first: "قبل از نمره دادن، صدا را تا آخر گوش دهید.",
    item_of: "مورد {i} از {n}", submit: "ثبت و بعدی", saving: "در حال ذخیره…",
    save_error: "ذخیره نشد. اتصال اینترنت را بررسی کنید و دوباره امتحان کنید.",
    break_title: "این بخش تمام شد", break_text: "سپاس! می‌توانید کمی استراحت کنید. پیشرفت شما ذخیره شده است؛ اگر صفحه را ببندید، با همان لینک و کد برگردید تا ادامه دهید.",
    continue: "ادامه", done_title: "سپاسگزاریم!", done_text: "آزمون را به پایان رساندید. از کمک شما بسیار سپاسگزاریم.",
    resume_note: "خوش برگشتید؛ از جایی که مانده بودید ادامه می‌دهیم.",
    demo_banner: "حالت نمایشی: پاسخ‌ها فقط در همین مرورگر ذخیره می‌شوند.",
    draft_lang: "",
    lang_names: { fa: "فارسی", ckb: "کردی سورانی", en: "انگلیسی" },
  },
  ckb: {
    dir: "rtl", name: "کوردی",
    app_title: "تاقیکردنەوەی گوێگرتن", lang_label: "زمان",
    feat_time: "نزیکەی ٢٠ تا ٣٠ خولەک", feat_headphones: "بە گوێکێ و لە شوێنێکی بێدەنگ", feat_save: "پێشکەوتن پاشەکەوت دەکرێت؛ هەر کاتێک ویستت پشوو بدە",
    form_title: "دەستپێکردنی تاقیکردنەوە",
    welcome: "بەخێربێیت! لەم تاقیکردنەوەیەدا گوێ لە چەند دەنگێکی کورت دەگریت و نمرەیان پێ دەدەیت. نزیکەی ٢٠ تا ٣٠ خولەک دەخایەنێت. پێشکەوتنەکەت دوای هەر وەڵامێک پاشەکەوت دەکرێت؛ دەتوانیت پشوو بدەیت و دواتر بەردەوام بیت.",
    your_name: "ناو یان نازناو", token: "کۆدی بانگهێشت", start: "دەستپێکردن",
    name_required: "تکایە ناوێک یان نازناوێک بنووسە.", token_required: "تکایە کۆدی بانگهێشت بنووسە.",
    bad_token: "ئەم کۆدی بانگهێشتە دروست نییە.",
    consent_title: "ڕەزامەندی",
    consent_text: "بەشداریکردن خۆبەخشانەیە. نمرەکانت بەبێ ناو لە ئەنجامەکاندا پاشەکەوت دەکرێن و تەنها بۆ توێژینەوە بەکاردێن؛ ئەنجامە کورتکراوەکان لەوانەیە بڵاو بکرێنەوە. هەر کاتێک بتەوێت دەتوانیت ڕابوەستیت.",
    consent_check: "ئەمەم خوێندەوە و ڕازیم بە بەشداریکردن.", next: "دواتر", back: "پێشتر",
    q_title: "چەند پرسیارێکی کورت",
    q_native: "زمانی دایکت کامەیە؟", q_test_lang: "نمرە بە دەنگەکانی کام زمان دەدەیت؟",
    q_test_lang_hint: "تکایە تەنها ئەو زمانە هەڵبژێرە کە زمانی دایکتە.",
    q_headphones: "گوێکێ (هێدفۆن) بەکاردەهێنیت؟", q_hearing: "هیچ کێشەیەکی بیستنی ناسراوت هەیە؟",
    yes: "بەڵێ", no: "نەخێر", other: "تر",
    need_test_lang: "تکایە لانیکەم زمانێک هەڵبژێرە.",
    headphones_note: "ئەگەر دەتوانیت، لە شوێنێکی بێدەنگ و بە گوێکێ گوێ بگرە.",
    train_title: "چۆنیەتی نمرەدان", train_examples: "چەند نموونەیەک (نمرە تۆمار ناکرێت)",
    mos_instr: "گوێ لە هەر دەنگێک بگرە و نمرە بدە کە چەندە «سروشتی»یە، واتە چەندە لە قسەکردنی مرۆڤێکی ڕاستەقینە دەچێت. ناوەڕۆکی ڕستەکە هەڵمەسەنگێنە.",
    smos_instr: "سەرەتا گوێ لە «دەنگی سەرچاوە» و پاشان لە «دەنگی تاقیکردنەوە» بگرە. نمرە بدە کە دەنگی قسەکەرەکان چەندە لە یەک دەچن (قسەکەرەکە، نەک وشەکان). کوالیتی و ناوەڕۆک لەبەرچاو مەگرە.",
    mos_scale: { 5: "نایاب", 4: "باش", 3: "مامناوەند", 2: "لاواز", 1: "خراپ" },
    smos_scale: { 5: "هەمان قسەکەر", 4: "زۆر لەیەکچوو", 3: "تاڕادەیەک لەیەکچوو", 2: "جیاواز", 1: "تەواو جیاواز" },
    expected: "نمرەی ئاسایی", start_section: "دەستپێکردن",
    section_mos: "سروشتیبوون", section_smos: "لەیەکچوونی دەنگ",
    play: "لێدان", replay: "دووبارە لێدانەوە", reference: "دەنگی سەرچاوە", test_rec: "دەنگی تاقیکردنەوە",
    listen_first: "پێش نمرەدان، تا کۆتایی گوێ لە دەنگەکە بگرە.",
    item_of: "بڕگەی {i} لە {n}", submit: "پاشەکەوت و دواتر", saving: "پاشەکەوت دەکرێت…",
    save_error: "پاشەکەوت نەکرا. پەیوەندی ئینتەرنێت بپشکنە و دووبارە هەوڵ بدەوە.",
    break_title: "ئەم بەشە تەواو بوو", break_text: "سوپاس! دەتوانیت کەمێک پشوو بدەیت. پێشکەوتنەکەت پاشەکەوت کراوە؛ ئەگەر پەڕەکە دابخەیت، بە هەمان بەستەر و کۆد بگەڕێوە بۆ بەردەوامبوون.",
    continue: "بەردەوامبوون", done_title: "سوپاس!", done_text: "تاقیکردنەوەکەت تەواو کرد. زۆر سوپاس بۆ یارمەتییەکەت.",
    resume_note: "بەخێربێیتەوە؛ لەو شوێنەوە بەردەوام دەبین کە وەستابوویت.",
    demo_banner: "دۆخی نمایشی: وەڵامەکان تەنها لەم وێبگەڕەدا پاشەکەوت دەکرێن.",
    draft_lang: "وەرگێڕانی کوردی هێشتا پێداچوونەوەی بۆ نەکراوە.",
    lang_names: { fa: "فارسی", ckb: "کوردیی ناوەندی (سۆرانی)", en: "ئینگلیزی" },
  },
};

function t(lang, key, vars) {
  let s = (I18N[lang] && I18N[lang][key] !== undefined) ? I18N[lang][key] : I18N.en[key];
  if (typeof s === "string" && vars) for (const k in vars) s = s.replace("{" + k + "}", vars[k]);
  return s;
}
function loc(obj, lang) {            // a study text may be a string or {fa, en, ckb}
  if (obj == null) return "";
  if (typeof obj === "string") return obj;
  return obj[lang] || obj.en || Object.values(obj)[0] || "";
}

/* ---------- Study loading ---------- */
function studyIdFromUrl() {
  const id = new URLSearchParams(location.search).get("study") || "demo";
  if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new Error("bad study id");
  return id;
}
async function loadStudy(id) {
  const base = `studies/${id}/`;
  const r = await fetch(base + "study.json", { cache: "no-cache" });
  if (!r.ok) throw new Error(`study "${id}" not found`);
  const s = await r.json();
  s._base = base;
  s.sections = s.sections || ["mos", "smos"];
  s.items = s.items || [];
  s.training = s.training || {};
  return s;
}
function audioUrl(study, path) {     // relative paths are inside the study folder; full URLs are used as is
  return /^https?:\/\//.test(path) ? path : study._base + path;
}

/* ---------- Random order, reproducible per participant ---------- */
function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}
function rng(seed) {                 // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
function shuffled(arr, seedStr) {
  const a = arr.slice(), r = rng(hashString(seedStr));
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return "p-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

/* ---------- Storage backends ---------- */
/* Same interface for both: start(info) -> {participant_id, rated:[keys]}, rate(row), finish(pid), results(adminKey) -> {participants, ratings} */
function safeStorage() {
  try { const k = "__mos_lab_test"; localStorage.setItem(k, "1"); localStorage.removeItem(k); return localStorage; }
  catch (e) { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; }
}
const store = safeStorage();

class LocalBackend {                  // demo mode: everything in this browser
  constructor(studyId) { this.key = `mos-lab:${studyId}:data`; this.demo = true; }
  _load() { try { return JSON.parse(store.getItem(this.key)) || { participants: [], ratings: [] }; } catch (e) { return { participants: [], ratings: [] }; } }
  _save(d) { store.setItem(this.key, JSON.stringify(d)); }
  async start(info) {
    const d = this._load();
    let p = d.participants.find(x => x.participant_id === info.participant_id);
    if (!p) { p = Object.assign({}, info, { started: new Date().toISOString() }); d.participants.push(p); }
    else for (const k in info) if (info[k] !== "" && info[k] != null) p[k] = info[k];
    this._save(d);
    const rated = d.ratings.filter(r => r.participant_id === p.participant_id).map(r => r.key);
    return { participant_id: p.participant_id, rated };
  }
  async rate(row) { const d = this._load(); d.ratings.push(row); this._save(d); return { ok: true }; }
  async finish(pid) { const d = this._load(); const p = d.participants.find(x => x.participant_id === pid); if (p) p.finished = new Date().toISOString(); this._save(d); return { ok: true }; }
  async results() { return this._load(); }
  clear() { store.removeItem(this.key); }
}

class SheetBackend {                  // Google Apps Script web app (see backend/Code.gs)
  constructor(url, studyId) { this.url = url; this.studyId = studyId; this.demo = false; }
  async _post(payload, tries = 3) {
    let last;
    for (let i = 0; i < tries; i++) {
      try {
        const r = await fetch(this.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ study: this.studyId }, payload)) });
        const j = await r.json();
        if (j.error) { const e = new Error(j.error); e.server = true; throw e; }
        return j;
      } catch (e) { last = e; if (e.server) throw e; await new Promise(res => setTimeout(res, 800 * (i + 1))); }
    }
    throw last;
  }
  start(info) { return this._post({ action: "start", info }); }
  rate(row) { return this._post({ action: "rate", row }); }
  finish(pid) { return this._post({ action: "finish", participant_id: pid }); }
  results(adminKey) { return this._post({ action: "results", admin_key: adminKey }); }
}

function makeBackend(study) {
  return study.backend ? new SheetBackend(study.backend, study.id) : new LocalBackend(study.id);
}

/* ---------- Statistics ---------- */
function mean(a) { return a.reduce((s, x) => s + x, 0) / a.length; }
function sd(a) { if (a.length < 2) return NaN; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); }
function ci95(a) { return a.length > 1 ? 1.96 * sd(a) / Math.sqrt(a.length) : NaN; }
/* Student t two-sided p-value via the regularized incomplete beta function */
function betacf(a, b, x) {
  const MAXIT = 200, EPS = 3e-14, FPMIN = 1e-300;
  let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d;
    const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}
function gammaln(x) {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x, tmp = x + 5.5; tmp -= (x + 0.5) * Math.log(tmp); let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += c[j] / ++y;
  return -tmp + Math.log(2.5066282746310005 * ser / x);
}
function ibeta(a, b, x) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(gammaln(a + b) - gammaln(a) - gammaln(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
}
function tTestPaired(x, y) {          // returns {t, df, p}
  const d = x.map((v, i) => v - y[i]), n = d.length;
  if (n < 2) return { t: NaN, df: n - 1, p: NaN };
  const s = sd(d); if (s === 0) return { t: Infinity, df: n - 1, p: mean(d) === 0 ? 1 : 0 };
  const tv = mean(d) / (s / Math.sqrt(n)), df = n - 1;
  return { t: tv, df, p: ibeta(df / 2, 0.5, df / (df + tv * tv)) };
}

/* ---------- CSV ---------- */
function toCSV(rows, cols) {
  cols = cols || Array.from(rows.reduce((s, r) => { Object.keys(r).forEach(k => s.add(k)); return s; }, new Set()));
  const esc = v => { v = v == null ? "" : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  return [cols.join(",")].concat(rows.map(r => cols.map(c => esc(r[c])).join(","))).join("\n");
}
function parseCSV(text) {
  const rows = []; let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(field); rows.push(row); row = []; field = ""; }
    else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  const head = rows.shift() || [];
  return rows.filter(r => r.length > 1 || r[0] !== "").map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
function download(name, text, type) {
  const blob = new Blob(["﻿" + text], { type: type || "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

/* mos-lab: results page. Rankings, MOS / SMOS with 95% CIs, paired t-tests over listeners,
   rating distributions, best and worst clips, per-sentence wins, listener agreement. */
"use strict";
const A = { study: null, backend: null, data: null, itemMap: {}, lang: "fa" };
const V = () => document.getElementById("view");
const ANCHOR = s => /^anchor/.test(s);
const REF = s => s === "ground_truth";

function fmt(x, d = 2) { return Number.isFinite(x) ? x.toFixed(d) : "–"; }
function fmtP(p) { return !Number.isFinite(p) ? "–" : p < 0.001 ? "<0.001" : p.toFixed(3); }
function pearson(x, y) {
  if (x.length < 3) return NaN;
  const mx = mean(x), my = mean(y); let a = 0, b = 0, c = 0;
  for (let i = 0; i < x.length; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; }
  return b && c ? a / Math.sqrt(b * c) : NaN;
}
function groupBy(arr, f) { const o = {}; for (const x of arr) (o[f(x)] = o[f(x)] || []).push(x); return o; }

/* ---------- results page texts (en, fa) ---------- */
const AT = {
  en: {
    dir: "ltr", title: "Results", study: "Study", demo_mode: "demo mode: results stored in this browser only", sheet: "Google Sheet backend",
    admin_key: "Admin key", load: "Load results", load_csv: "Load a ratings CSV", clear: "Clear demo data",
    confirm_clear: "Delete all demo ratings stored in this browser?", cant_load: "Could not load: ",
    k_listeners: "listeners", k_ratings: "ratings", k_used: "listeners used", k_finished: "finished",
    ex_checks: n => `Exclude listeners who failed a quality check (${n})`, ex_hearing: n => `Exclude listeners who reported a hearing problem (${n})`,
    ex_corr: n => `Exclude listeners who disagree with the others (correlation < 0.3: ${n})`,
    csv_r: "Ratings CSV", csv_p: "Participants CSV", csv_s: "Summary CSV", back: "Back",
    sec_mos: "Naturalness (MOS)", sec_smos: "Speaker similarity (SMOS)", what_mos: "naturalness (MOS)", what_smos: "speaker similarity (SMOS)",
    ranking: "Ranking", th_sys: "System", th_mean: "Mean ± 95% CI", th_score: "Score", th_dist: "Ratings 1→5", th_n: "Ratings / listeners", th_vs: "vs. next",
    sig: "significant", tie: "≈ tie", gt: "ground truth (real recording)",
    rank_note: "Ground truth is shown for reference and is not ranked. “vs. next”: paired t-test over listener means against the next system. Colors in the distribution:",
    best_clips: "Highest-rated clips", worst_clips: "Lowest-rated clips", th_sent: "Sentence", th_avg: "Mean",
    pairs: "All pairwise comparisons", th_pair: "Pair", th_lis: "Listeners", th_diff: "Diff.", th_first: "First higher",
    f_first: (s, w, m, n, l) => `<b>${s}</b> ranks first for ${w} with <b>${m}</b> (${n} ratings, ${l} listeners).`,
    f_single: (s, w, m, n, l) => `<b>${s}</b>: ${w} <b>${m}</b> (${n} ratings, ${l} listeners).`,
    f_sig: (a, b, d, p, h, n) => `${a} vs. ${b}: +${d} — <b>significant</b> (p = ${p}; ${h} of ${n} listeners prefer ${a}).`,
    f_ns: (a, b, d, p) => `${a} vs. ${b}: +${d} — not significant (p = ${p}); the data cannot separate them.`,
    f_low: (s, m) => `Lowest: <b>${s}</b> with ${m}.`,
    f_gt: (g, d) => `Real recordings score ${g}; the best system is ${d} points below them.`,
    f_wins: (list, n) => `Best system per sentence: ${list} (out of ${n}).`,
    f_anchor: (s, m, ok) => `Check clips (${s}): mean ${m} — ${ok ? "listeners recognised the bad clip as bad, good." : "higher than expected; check listener attention."}`,
    f_small: "Fewer than 10 listeners: treat the ranking as preliminary.",
    listeners: "Listeners", agree_note: "Agreement = correlation of a listener’s ratings with the average of the other listeners on the same clips (1 = perfect, below 0.3 = suspicious).",
    th_id: "ID", th_name: "Name", th_native: "Native", th_rated: "Rated", th_hp: "Headphones", th_hear: "Hearing problem", th_ratings: "Ratings", th_agree: "Agreement", th_fails: "Failed checks", th_fin: "Finished",
    yes: "yes", no: "no",
  },
  fa: {
    dir: "rtl", title: "نتایج", study: "آزمون", demo_mode: "حالت نمایشی: نتایج فقط در همین مرورگر ذخیره شده‌اند", sheet: "ذخیره در Google Sheet",
    admin_key: "کلید مدیر", load: "نمایش نتایج", load_csv: "بارگذاری فایل CSV نمره‌ها", clear: "پاک کردن داده‌های نمایشی",
    confirm_clear: "همه‌ی نمره‌های نمایشی ذخیره‌شده در این مرورگر پاک شوند؟", cant_load: "بارگذاری نشد: ",
    k_listeners: "شنونده", k_ratings: "نمره", k_used: "شنونده‌ی محاسبه‌شده", k_finished: "تمام‌کرده",
    ex_checks: n => `کنار گذاشتن شنونده‌هایی که در کلیپ‌های کنترل کیفیت رد شدند (${n})`, ex_hearing: n => `کنار گذاشتن شنونده‌هایی که مشکل شنوایی گزارش کردند (${n})`,
    ex_corr: n => `کنار گذاشتن شنونده‌هایی که با بقیه هم‌نظر نیستند (همبستگی کمتر از ۰٫۳: ${n})`,
    csv_r: "CSV نمره‌ها", csv_p: "CSV شنونده‌ها", csv_s: "CSV خلاصه", back: "بازگشت",
    sec_mos: "طبیعی بودن (MOS)", sec_smos: "شباهت صدا (SMOS)", what_mos: "طبیعی بودن (MOS)", what_smos: "شباهت صدا (SMOS)",
    ranking: "رتبه‌بندی", th_sys: "سیستم", th_mean: "میانگین ± بازه‌ی ۹۵٪", th_score: "نمره", th_dist: "توزیع نمره‌ها ۱←۵", th_n: "نمره / شنونده", th_vs: "در برابر بعدی",
    sig: "معنادار", tie: "≈ مساوی", gt: "ضبط واقعی (مرجع)",
    rank_note: "ضبط واقعی فقط برای مقایسه نمایش داده می‌شود و رتبه ندارد. «در برابر بعدی»: آزمون t جفتی روی میانگین هر شنونده، در برابر سیستم رتبه‌ی بعد. رنگ‌های توزیع:",
    best_clips: "کلیپ‌های با بیشترین نمره", worst_clips: "کلیپ‌های با کمترین نمره", th_sent: "جمله", th_avg: "میانگین",
    pairs: "همه‌ی مقایسه‌های دوبه‌دو", th_pair: "مقایسه", th_lis: "شنونده", th_diff: "اختلاف", th_first: "اولی بالاتر",
    f_first: (s, w, m, n, l) => `<b>${s}</b> در ${w} اول شد، با نمره‌ی <b>${m}</b> (${n} نمره از ${l} شنونده).`,
    f_single: (s, w, m, n, l) => `<b>${s}</b>: ${w} <b>${m}</b> (${n} نمره از ${l} شنونده).`,
    f_sig: (a, b, d, p, h, n) => `${a} در برابر ${b}: <bdi dir="ltr">+${d}</bdi> — <b>معنادار</b> (p = ${p}؛ ${h} نفر از ${n} شنونده ${a} را بالاتر نمره دادند).`,
    f_ns: (a, b, d, p) => `${a} در برابر ${b}: <bdi dir="ltr">+${d}</bdi> — معنادار نیست (p = ${p})؛ با این داده نمی‌شود گفت کدام بهتر است.`,
    f_low: (s, m) => `کمترین نمره: <b>${s}</b> با ${m}.`,
    f_gt: (g, d) => `ضبط‌های واقعی ${g} گرفتند؛ بهترین سیستم ${d} نمره پایین‌تر از آن‌هاست.`,
    f_wins: (list, n) => `بهترین سیستم در هر جمله: ${list} (از ${n} جمله).`,
    f_anchor: (s, m, ok) => `کلیپ‌های کنترل (${s}): میانگین ${m} — ${ok ? "شنونده‌ها کلیپ خراب را درست تشخیص دادند." : "بیشتر از حد انتظار؛ دقت شنونده‌ها را بررسی کنید."}`,
    f_small: "کمتر از ۱۰ شنونده: این رتبه‌بندی را مقدماتی در نظر بگیرید.",
    listeners: "شنونده‌ها", agree_note: "هم‌نظری = همبستگی نمره‌های هر شنونده با میانگین بقیه‌ی شنونده‌ها روی همان کلیپ‌ها (۱ = کامل؛ کمتر از ۰٫۳ = مشکوک).",
    th_id: "شناسه", th_name: "نام", th_native: "زبان مادری", th_rated: "زبان آزمون", th_hp: "هدفون", th_hear: "مشکل شنوایی", th_ratings: "تعداد نمره", th_agree: "هم‌نظری", th_fails: "رد در کنترل", th_fin: "تمام کرد",
    yes: "بله", no: "خیر",
  },
};
const L = key => (AT[A.lang] && AT[A.lang][key] !== undefined) ? AT[A.lang][key] : AT.en[key];
function setAdminLang(lang) {
  A.lang = AT[lang] ? lang : "en";
  try { store.setItem("mos-lab:admin-lang", A.lang); } catch (e) {}
  document.documentElement.lang = A.lang; document.documentElement.dir = L("dir");
  document.getElementById("title").textContent = L("title");
  const bar = document.getElementById("langbar");
  bar.innerHTML = Object.keys(AT).map(l => `<button class="${l === A.lang ? "on" : ""}" data-l="${l}">${l === "fa" ? "فارسی" : "English"}</button>`).join("");
  bar.querySelectorAll("button").forEach(b => b.onclick = () => { setAdminLang(b.dataset.l); A.data ? render() : startScreen(); });
}
const yn = v => v === "yes" ? L("yes") : v === "no" ? L("no") : (v || "");
const langName = l => ((I18N[A.lang] || I18N.en).lang_names || {})[l] || l;
function sysLabel(s) { return REF(s) ? L("gt") : s; }

function startScreen(error) {
  const demo = A.backend.demo;
  V().innerHTML = `
    <section class="card">
      <h2>${esc(loc(A.study.title, A.lang))}</h2>
      <p class="muted">${L("study")} <b>${esc(A.study.id)}</b> · ${demo ? L("demo_mode") : L("sheet")}</p>
      ${demo ? "" : `<label class="field"><span>${L("admin_key")}</span><input id="key" type="password" autocomplete="off"></label>`}
      ${error ? `<p class="msg err">${esc(error)}</p>` : ""}
      <div class="row">
        <button class="btn primary" id="load">${L("load")}</button>
        <label class="btn" style="cursor:pointer">${L("load_csv")}<input type="file" id="csv" accept=".csv" hidden></label>
        ${demo ? `<button class="btn ghost" id="clear">${L("clear")}</button>` : ""}
      </div>
    </section>`;
  document.getElementById("load").onclick = async () => {
    try { A.data = await A.backend.results(demo ? "" : document.getElementById("key").value); render(); }
    catch (e) { startScreen(L("cant_load") + e.message); }
  };
  document.getElementById("csv").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    A.data = { ratings: parseCSV((await f.text()).replace(/^﻿/, "")), participants: [] }; render();
  };
  const c = document.getElementById("clear");
  if (c) c.onclick = () => { if (confirm(L("confirm_clear"))) { A.backend.clear(); startScreen(); } };
}

function checkFailures(ratings) {
  const rule = Object.assign({ high_fail_at_or_below: 2, low_fail_at_or_above: 4 }, A.study.check_rule || {});
  const fails = {};
  for (const r of ratings) {
    const v = +r.rating;
    if ((r.check === "high" && v <= rule.high_fail_at_or_below) || (r.check === "low" && v >= rule.low_fail_at_or_above))
      fails[r.participant_id] = (fails[r.participant_id] || 0) + 1;
  }
  return fails;
}
function dedupe(ratings) {
  const m = new Map();
  for (const r of ratings) m.set(r.participant_id + "|" + (r.key || r.section + "|" + r.item_id), r);
  return Array.from(m.values());
}

/* ---------- analysis of one language + section ---------- */
function analyse(rows) {
  const bySys = groupBy(rows, r => r.system);
  const listenerMeans = {};
  const stats = Object.keys(bySys).map(s => {
    const v = bySys[s].map(r => +r.rating);
    const byL = groupBy(bySys[s], r => r.participant_id);
    const lm = {}; for (const k in byL) lm[k] = mean(byL[k].map(r => +r.rating));
    listenerMeans[s] = lm;
    const lmv = Object.values(lm);
    const dist = [1, 2, 3, 4, 5].map(k => v.filter(x => x === k).length / v.length);
    return { system: s, n: v.length, listeners: lmv.length, mean: mean(v), sd: sd(v), ci: ci95(v),
             ciL: lmv.length > 1 ? 1.96 * sd(lmv) / Math.sqrt(lmv.length) : NaN, dist };
  });
  const paired = (a, b) => {
    const common = Object.keys(listenerMeans[a]).filter(k => k in listenerMeans[b]);
    const x = common.map(k => listenerMeans[a][k]), y = common.map(k => listenerMeans[b][k]);
    return Object.assign(tTestPaired(x, y), { n: common.length, diff: mean(x) - mean(y), higher: x.filter((v, i) => v > y[i]).length });
  };
  const ranked = stats.filter(s => !ANCHOR(s.system)).sort((a, b) => b.mean - a.mean);
  const tts = ranked.filter(s => !REF(s.system));
  tts.forEach((s, i) => { s.rank = i + 1; if (i < tts.length - 1) s.vsNext = paired(s.system, tts[i + 1].system); });
  // clips
  const byItem = groupBy(rows.filter(r => !ANCHOR(r.system)), r => r.item_id);
  const clips = Object.keys(byItem).map(id => {
    const v = byItem[id].map(r => +r.rating);
    return { id, system: byItem[id][0].system, sentence: byItem[id][0].sentence, n: v.length, mean: mean(v), sd: sd(v) };
  });
  // per-sentence winner among TTS systems
  const wins = {}; tts.forEach(s => wins[s.system] = 0);
  const bySent = groupBy(clips.filter(c => !REF(c.system) && c.sentence), c => c.sentence);
  let nSent = 0;
  for (const k in bySent) {
    const best = Math.max(...bySent[k].map(c => c.mean));
    const top = bySent[k].filter(c => c.mean === best);
    if (bySent[k].length > 1) { nSent++; top.forEach(c => wins[c.system] += 1 / top.length); }
  }
  return { stats, ranked, tts, paired, clips, wins, nSent, anchors: stats.filter(s => ANCHOR(s.system)) };
}

function summaryText(lang, sec, R) {
  const what = L("what_" + sec);
  const out = [];
  if (!R.tts.length) return out;
  const best = R.tts[0], worst = R.tts[R.tts.length - 1];
  out.push(L(R.tts.length > 1 ? "f_first" : "f_single")(esc(best.system), what, `${fmt(best.mean)} ± ${fmt(best.ci)}`, best.n, best.listeners));
  R.tts.forEach(s => {
    if (!s.vsNext) return;
    const nx = R.tts[s.rank];
    const sig = s.vsNext.p < 0.05;
    out.push(sig ? L("f_sig")(esc(s.system), esc(nx.system), fmt(s.vsNext.diff), fmtP(s.vsNext.p), s.vsNext.higher, s.vsNext.n)
                 : L("f_ns")(esc(s.system), esc(nx.system), fmt(s.vsNext.diff), fmtP(s.vsNext.p)));
  });
  if (R.tts.length > 1) out.push(L("f_low")(esc(worst.system), fmt(worst.mean)));
  const gt = R.ranked.find(s => REF(s.system));
  if (gt) out.push(L("f_gt")(fmt(gt.mean), fmt(gt.mean - best.mean)));
  if (R.nSent > 1) {
    const w = Object.entries(R.wins).sort((a, b) => b[1] - a[1]);
    out.push(L("f_wins")(w.map(([s, n]) => `${esc(s)} ${fmt(n, n % 1 ? 1 : 0)}`).join(A.lang === "fa" ? "، " : ", "), R.nSent));
  }
  R.anchors.forEach(a => out.push(L("f_anchor")(esc(a.system), fmt(a.mean), a.mean <= 2)));
  if (R.tts.some(s => s.listeners < 10)) out.push(`<span class="warn">${L("f_small")}</span>`);
  return out;
}

function distBar(d) {
  return `<div class="dist">${d.map((p, i) => p > 0 ? `<i style="width:${(100 * p).toFixed(1)}%;background:var(--s${i + 1})" title="${i + 1}: ${(100 * p).toFixed(0)}%"></i>` : "").join("")}</div>`;
}
function scoreBar(m) { return `<div class="sbar"><i style="width:${Math.max(0, (m - 1) / 4 * 100).toFixed(1)}%"></i></div>`; }
function playBtn(id) {
  const it = A.itemMap[id]; if (!it) return "";
  return `<button class="mini" data-src="${esc(audioUrl(A.study, it.audio))}" ${it.ref ? `data-ref="${esc(audioUrl(A.study, it.ref))}"` : ""} title="Play">▶</button>`;
}

function render() {
  const all = dedupe(A.data.ratings || []).filter(r => r.rating !== "" && r.rating != null);
  const fails = checkFailures(all);
  const ex1 = document.getElementById("excl"), ex2 = document.getElementById("exclh"), ex3 = document.getElementById("exclc");
  const exclude = ex1 ? ex1.checked : true, excludeHearing = ex2 ? ex2.checked : false, excludeLowCorr = ex3 ? ex3.checked : false;
  const parts = A.data.participants || [];
  const hearingYes = new Set(parts.filter(p => p.hearing === "yes").map(p => p.participant_id));

  // listener agreement: correlation of each listener with the mean of the others on the same items
  const byKey = groupBy(all.filter(r => !ANCHOR(r.system)), r => r.key || r.section + "|" + r.item_id);
  const corr = {};
  for (const pid of new Set(all.map(r => r.participant_id))) {
    const x = [], y = [];
    for (const k in byKey) {
      const mine = byKey[k].find(r => r.participant_id === pid), others = byKey[k].filter(r => r.participant_id !== pid);
      if (mine && others.length) { x.push(+mine.rating); y.push(mean(others.map(r => +r.rating))); }
    }
    corr[pid] = pearson(x, y);
  }
  const lowCorr = new Set(Object.keys(corr).filter(k => corr[k] < 0.3));
  const used = all.filter(r => !(exclude && fails[r.participant_id]) && !(excludeHearing && hearingYes.has(r.participant_id)) && !(excludeLowCorr && lowCorr.has(r.participant_id)));
  const listeners = new Set(all.map(r => r.participant_id)), usedL = new Set(used.map(r => r.participant_id));

  let html = `
    <section class="card">
      <div class="kpis">
        <div><b>${listeners.size}</b><span>${L("k_listeners")}</span></div>
        <div><b>${all.length}</b><span>${L("k_ratings")}</span></div>
        <div><b>${usedL.size}</b><span>${L("k_used")}</span></div>
        <div><b>${parts.filter(p => p.finished).length || "–"}</b><span>${L("k_finished")}</span></div>
      </div>
      <label class="check"><input type="checkbox" id="excl" ${exclude ? "checked" : ""}> ${esc(L("ex_checks")(Object.keys(fails).length))}</label>
      <label class="check"><input type="checkbox" id="exclh" ${excludeHearing ? "checked" : ""}> ${esc(L("ex_hearing")(hearingYes.size))}</label>
      <label class="check"><input type="checkbox" id="exclc" ${excludeLowCorr ? "checked" : ""}> ${esc(L("ex_corr")(lowCorr.size))}</label>
      <div class="row"><button class="btn" id="dl-r">${L("csv_r")}</button><button class="btn" id="dl-p">${L("csv_p")}</button><button class="btn" id="dl-s">${L("csv_s")}</button><button class="btn ghost" id="back">${L("back")}</button></div>
    </section>`;
  const summaryRows = [];
  const groups = groupBy(used, r => `${r.test_lang}|${r.section}`);
  for (const g of Object.keys(groups).sort()) {
    const [lang, sec] = g.split("|"), R = analyse(groups[g]);
    R.stats.forEach(s => summaryRows.push({ lang, section: sec, rank: s.rank || "", system: s.system, n_ratings: s.n, n_listeners: s.listeners,
      mean: s.mean, sd: s.sd, ci95_ratings: s.ci, ci95_listeners: s.ciL, p_vs_next: s.vsNext ? s.vsNext.p : "",
      pct_1: s.dist[0], pct_2: s.dist[1], pct_3: s.dist[2], pct_4: s.dist[3], pct_5: s.dist[4], sentence_wins: R.wins[s.system] ?? "" }));
    const rankRows = R.ranked.map(s => `
      <tr class="${REF(s.system) ? "ref" : ""}">
        <td class="num rk">${s.rank ? (s.rank === 1 ? "🥇" : s.rank === 2 ? "🥈" : s.rank === 3 ? "🥉" : s.rank) : "—"}</td>
        <td>${esc(sysLabel(s.system))}</td>
        <td class="num"><b>${fmt(s.mean)}</b> <span class="muted">± ${fmt(s.ci)}</span></td>
        <td class="barcell">${scoreBar(s.mean)}</td>
        <td class="barcell">${distBar(s.dist)}</td>
        <td class="num">${s.n} / ${s.listeners}</td>
        <td class="num">${s.vsNext ? `${s.vsNext.p < 0.05 ? `<b>${L("sig")}</b>` : L("tie")} <span class="muted">(p ${fmtP(s.vsNext.p)})</span>` : ""}</td>
      </tr>`).join("");
    const names = R.stats.map(s => s.system).filter(s => !ANCHOR(s)).sort();
    let pairs = "";
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
      const t = R.paired(names[i], names[j]);
      pairs += `<tr><td>${esc(names[i])} vs ${esc(names[j])}</td><td class="num">${t.n}</td><td class="num">${t.diff >= 0 ? "+" : ""}${fmt(t.diff)}</td><td class="num">${t.higher}/${t.n}</td><td class="num">${fmt(t.t)}</td><td class="num">${t.p < 0.05 ? "<b>" + fmtP(t.p) + "</b>" : fmtP(t.p)}</td></tr>`;
    }
    const tts = R.clips.filter(c => !REF(c.system)).sort((a, b) => b.mean - a.mean);
    const clipRow = c => `<tr><td>${playBtn(c.id)}</td><td>${esc(c.system)}</td><td class="muted">${esc(c.sentence || c.id)}</td><td class="num"><b>${fmt(c.mean)}</b></td><td class="num">${c.n}</td></tr>`;
    const k = Math.min(5, Math.ceil(tts.length / 2));
    html += `
      <section class="card">
        <p class="eyebrow">${esc(langName(lang))}</p>
        <h2>${L("sec_" + sec)}</h2>
        <ul class="findings">${summaryText(lang, sec, R).map(x => `<li>${x}</li>`).join("")}</ul>
        <h3>${L("ranking")}</h3>
        <div class="tablewrap"><table class="rank"><thead><tr><th>#</th><th>${L("th_sys")}</th><th>${L("th_mean")}</th><th>${L("th_score")}</th><th>${L("th_dist")}</th><th>${L("th_n")}</th><th>${L("th_vs")}</th></tr></thead><tbody>${rankRows}</tbody></table></div>
        <p class="muted">${L("rank_note")} <span class="lg" style="background:var(--s1)"></span>1 … <span class="lg" style="background:var(--s5)"></span>5.</p>
        ${tts.length ? `<div class="twocol">
          <div><h3>${L("best_clips")}</h3><div class="tablewrap"><table><thead><tr><th></th><th>${L("th_sys")}</th><th>${L("th_sent")}</th><th>${L("th_avg")}</th><th>n</th></tr></thead><tbody>${tts.slice(0, k).map(clipRow).join("")}</tbody></table></div></div>
          <div><h3>${L("worst_clips")}</h3><div class="tablewrap"><table><thead><tr><th></th><th>${L("th_sys")}</th><th>${L("th_sent")}</th><th>${L("th_avg")}</th><th>n</th></tr></thead><tbody>${tts.slice(-k).reverse().map(clipRow).join("")}</tbody></table></div></div>
        </div>` : ""}
        ${pairs ? `<details><summary>${L("pairs")}</summary><div class="tablewrap"><table><thead><tr><th>${L("th_pair")}</th><th>${L("th_lis")}</th><th>${L("th_diff")}</th><th>${L("th_first")}</th><th>t</th><th>p</th></tr></thead><tbody>${pairs}</tbody></table></div></details>` : ""}
      </section>`;
  }
  // listeners
  const cnt = groupBy(all, r => r.participant_id);
  const pList = parts.length ? parts : Array.from(listeners).map(id => ({ participant_id: id }));
  const pRows = pList.map(p => {
    const rs = (cnt[p.participant_id] || []).map(r => +r.rating), c = corr[p.participant_id];
    return `<tr><td>${esc(String(p.participant_id).slice(0, 8))}</td><td>${esc(p.name || "")}</td><td>${esc((p.native || "").split(" ").filter(Boolean).map(langName).join(A.lang === "fa" ? "، " : ", "))}</td><td>${esc((p.test_langs || "").split(" ").filter(Boolean).map(langName).join(A.lang === "fa" ? "، " : ", "))}</td><td>${esc(yn(p.headphones))}</td><td>${esc(yn(p.hearing))}</td>
      <td class="num">${rs.length}</td><td class="num">${fmt(mean(rs))}</td><td class="num ${c < 0.3 ? "bad" : ""}">${fmt(c)}</td><td class="num ${fails[p.participant_id] ? "bad" : ""}">${fails[p.participant_id] || 0}</td><td>${p.finished ? "✓" : ""}</td></tr>`;
  }).join("");
  html += `<section class="card"><h2>${L("listeners")}</h2><p class="muted">${L("agree_note")}</p>
    <div class="tablewrap"><table><thead><tr><th>${L("th_id")}</th><th>${L("th_name")}</th><th>${L("th_native")}</th><th>${L("th_rated")}</th><th>${L("th_hp")}</th><th>${L("th_hear")}</th><th>${L("th_ratings")}</th><th>${L("th_avg")}</th><th>${L("th_agree")}</th><th>${L("th_fails")}</th><th>${L("th_fin")}</th></tr></thead><tbody>${pRows}</tbody></table></div></section>`;
  V().innerHTML = html;
  ["excl", "exclh", "exclc"].forEach(id => document.getElementById(id).onchange = render);
  document.getElementById("back").onclick = () => startScreen();
  document.getElementById("dl-r").onclick = () => download(`${A.study.id}_ratings.csv`, toCSV(all));
  document.getElementById("dl-p").onclick = () => download(`${A.study.id}_participants.csv`, toCSV(parts));
  document.getElementById("dl-s").onclick = () => download(`${A.study.id}_summary.csv`, toCSV(summaryRows));
  const audio = new Audio();
  V().querySelectorAll(".mini").forEach(b => b.onclick = () => {
    if (b.dataset.ref && !b.dataset.playedRef) { audio.src = b.dataset.ref; b.dataset.playedRef = "1"; audio.onended = () => { audio.onended = null; audio.src = b.dataset.src; audio.play(); }; }
    else { audio.onended = null; audio.src = b.dataset.src; delete b.dataset.playedRef; }
    audio.play().catch(() => {});
  });
}

(async function boot() {
  try {
    A.study = await loadStudy(studyIdFromUrl());
    A.backend = makeBackend(A.study);
    A.study.items.forEach(it => A.itemMap[it.id] = it);
    let saved = null; try { saved = store.getItem("mos-lab:admin-lang") || store.getItem("mos-lab:ui"); } catch (e) {}
    setAdminLang(new URLSearchParams(location.search).get("lang") || saved || "fa");
    document.getElementById("sub").textContent = A.study.id;
    startScreen();
  } catch (e) { V().innerHTML = `<section class="card"><p class="msg err">${esc(e.message)}</p></section>`; }
})();

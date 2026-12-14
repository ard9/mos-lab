/* mos-lab: results page. Rankings, MOS / SMOS with 95% CIs, paired t-tests over listeners,
   rating distributions, best and worst clips, per-sentence wins, listener agreement. */
"use strict";
const A = { study: null, backend: null, data: null, itemMap: {} };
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
function sysLabel(s) { return REF(s) ? "ground truth (real recording)" : s; }

function startScreen(error) {
  const demo = A.backend.demo;
  V().innerHTML = `
    <section class="card">
      <h2>${esc(loc(A.study.title, "en"))}</h2>
      <p class="muted">Study <b>${esc(A.study.id)}</b> · ${demo ? "demo mode: results stored in this browser only" : "Google Sheet backend"}</p>
      ${demo ? "" : `<label class="field"><span>Admin key</span><input id="key" type="password" autocomplete="off"></label>`}
      ${error ? `<p class="msg err">${esc(error)}</p>` : ""}
      <div class="row">
        <button class="btn primary" id="load">Load results</button>
        <label class="btn" style="cursor:pointer">Load a ratings CSV<input type="file" id="csv" accept=".csv" hidden></label>
        ${demo ? `<button class="btn ghost" id="clear">Clear demo data</button>` : ""}
      </div>
    </section>`;
  document.getElementById("load").onclick = async () => {
    try { A.data = await A.backend.results(demo ? "" : document.getElementById("key").value); render(); }
    catch (e) { startScreen("Could not load: " + e.message); }
  };
  document.getElementById("csv").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    A.data = { ratings: parseCSV((await f.text()).replace(/^﻿/, "")), participants: [] }; render();
  };
  const c = document.getElementById("clear");
  if (c) c.onclick = () => { if (confirm("Delete all demo ratings stored in this browser?")) { A.backend.clear(); startScreen(); } };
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
  const what = sec === "mos" ? "naturalness (MOS)" : "speaker similarity (SMOS)";
  const out = [];
  if (!R.tts.length) return out;
  const best = R.tts[0], worst = R.tts[R.tts.length - 1];
  out.push(R.tts.length > 1
    ? `<b>${esc(best.system)}</b> ranks first for ${what} with <b>${fmt(best.mean)} ± ${fmt(best.ci)}</b> (${best.n} ratings, ${best.listeners} listeners).`
    : `<b>${esc(best.system)}</b>: ${what} <b>${fmt(best.mean)} ± ${fmt(best.ci)}</b> (${best.n} ratings, ${best.listeners} listeners).`);
  R.tts.forEach(s => {
    if (!s.vsNext) return;
    const nx = R.tts[s.rank];
    const sig = s.vsNext.p < 0.05;
    out.push(`${esc(s.system)} vs. ${esc(nx.system)}: +${fmt(s.vsNext.diff)} — ${sig ? `<b>significant</b> (p = ${fmtP(s.vsNext.p)}, ${s.vsNext.higher}/${s.vsNext.n} listeners prefer ${esc(s.system)})` : `not significant (p = ${fmtP(s.vsNext.p)}); the data cannot separate them`}.`);
  });
  if (R.tts.length > 1) out.push(`Lowest: <b>${esc(worst.system)}</b> with ${fmt(worst.mean)}.`);
  const gt = R.ranked.find(s => REF(s.system));
  if (gt) out.push(`Real recordings score ${fmt(gt.mean)}; the best system is ${fmt(gt.mean - best.mean)} points below them.`);
  if (R.nSent > 1) {
    const w = Object.entries(R.wins).sort((a, b) => b[1] - a[1]);
    out.push(`Best system per sentence: ${w.map(([s, n]) => `${esc(s)} ${fmt(n, n % 1 ? 1 : 0)}/${R.nSent}`).join(", ")}.`);
  }
  R.anchors.forEach(a => out.push(`Check clips (${esc(a.system)}): mean ${fmt(a.mean)} — ${a.mean <= 2 ? "listeners recognised the bad clip as bad, good." : "higher than expected; check listener attention."}`));
  if (R.tts.some(s => s.listeners < 10)) out.push(`<span class="warn">Fewer than 10 listeners: treat the ranking as preliminary.</span>`);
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
        <div><b>${listeners.size}</b><span>listeners</span></div>
        <div><b>${all.length}</b><span>ratings</span></div>
        <div><b>${usedL.size}</b><span>listeners used</span></div>
        <div><b>${parts.filter(p => p.finished).length || "–"}</b><span>finished</span></div>
      </div>
      <label class="check"><input type="checkbox" id="excl" ${exclude ? "checked" : ""}> Exclude listeners who failed a quality check (${Object.keys(fails).length})</label>
      <label class="check"><input type="checkbox" id="exclh" ${excludeHearing ? "checked" : ""}> Exclude listeners who reported a hearing problem (${hearingYes.size})</label>
      <label class="check"><input type="checkbox" id="exclc" ${excludeLowCorr ? "checked" : ""}> Exclude listeners who disagree with the others (correlation &lt; 0.3: ${lowCorr.size})</label>
      <div class="row"><button class="btn" id="dl-r">Ratings CSV</button><button class="btn" id="dl-p">Participants CSV</button><button class="btn" id="dl-s">Summary CSV</button><button class="btn ghost" id="back">Back</button></div>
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
        <td class="num">${s.vsNext ? `${s.vsNext.p < 0.05 ? "<b>significant</b>" : "≈ tie"} <span class="muted">(p ${fmtP(s.vsNext.p)})</span>` : ""}</td>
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
        <p class="eyebrow">${esc((I18N.en.lang_names || {})[lang] || lang)}</p>
        <h2>${sec === "mos" ? "Naturalness (MOS)" : "Speaker similarity (SMOS)"}</h2>
        <ul class="findings">${summaryText(lang, sec, R).map(x => `<li>${x}</li>`).join("")}</ul>
        <h3>Ranking</h3>
        <div class="tablewrap"><table class="rank"><thead><tr><th>#</th><th>System</th><th>Mean ± 95% CI</th><th>Score</th><th>Ratings 1→5</th><th>Ratings / listeners</th><th>vs. next</th></tr></thead><tbody>${rankRows}</tbody></table></div>
        <p class="muted">Ground truth is shown for reference and is not ranked. “vs. next”: paired t-test over listener means against the next system. Colors in the distribution: <span class="lg" style="background:var(--s1)"></span>1 … <span class="lg" style="background:var(--s5)"></span>5.</p>
        ${tts.length ? `<div class="twocol">
          <div><h3>Highest-rated clips</h3><div class="tablewrap"><table><thead><tr><th></th><th>System</th><th>Sentence</th><th>Mean</th><th>n</th></tr></thead><tbody>${tts.slice(0, k).map(clipRow).join("")}</tbody></table></div></div>
          <div><h3>Lowest-rated clips</h3><div class="tablewrap"><table><thead><tr><th></th><th>System</th><th>Sentence</th><th>Mean</th><th>n</th></tr></thead><tbody>${tts.slice(-k).reverse().map(clipRow).join("")}</tbody></table></div></div>
        </div>` : ""}
        ${pairs ? `<details><summary>All pairwise comparisons</summary><div class="tablewrap"><table><thead><tr><th>Pair</th><th>Listeners</th><th>Diff.</th><th>First higher</th><th>t</th><th>p</th></tr></thead><tbody>${pairs}</tbody></table></div></details>` : ""}
      </section>`;
  }
  // listeners
  const cnt = groupBy(all, r => r.participant_id);
  const pList = parts.length ? parts : Array.from(listeners).map(id => ({ participant_id: id }));
  const pRows = pList.map(p => {
    const rs = (cnt[p.participant_id] || []).map(r => +r.rating), c = corr[p.participant_id];
    return `<tr><td>${esc(String(p.participant_id).slice(0, 8))}</td><td>${esc(p.name || "")}</td><td>${esc(p.native || "")}</td><td>${esc(p.test_langs || "")}</td><td>${esc(p.headphones || "")}</td><td>${esc(p.hearing || "")}</td>
      <td class="num">${rs.length}</td><td class="num">${fmt(mean(rs))}</td><td class="num ${c < 0.3 ? "bad" : ""}">${fmt(c)}</td><td class="num ${fails[p.participant_id] ? "bad" : ""}">${fails[p.participant_id] || 0}</td><td>${p.finished ? "✓" : ""}</td></tr>`;
  }).join("");
  html += `<section class="card"><h2>Listeners</h2><p class="muted">Agreement = correlation of a listener’s ratings with the average of the other listeners on the same clips (1 = perfect, below 0.3 = suspicious).</p>
    <div class="tablewrap"><table><thead><tr><th>ID</th><th>Name</th><th>Native</th><th>Rated</th><th>Headphones</th><th>Hearing problem</th><th>Ratings</th><th>Mean</th><th>Agreement</th><th>Failed checks</th><th>Finished</th></tr></thead><tbody>${pRows}</tbody></table></div></section>`;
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
    document.getElementById("title").textContent = "Results";
    document.getElementById("sub").textContent = A.study.id;
    startScreen();
  } catch (e) { V().innerHTML = `<section class="card"><p class="msg err">${esc(e.message)}</p></section>`; }
})();

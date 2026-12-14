/* mos-lab: results page. Computes MOS / SMOS per system with 95% CIs and paired t-tests over listeners. */
"use strict";
const A = { study: null, backend: null, data: null };
const V = () => document.getElementById("view");

function fmt(x, d = 2) { return Number.isFinite(x) ? x.toFixed(d) : "–"; }
function fmtP(p) { return !Number.isFinite(p) ? "–" : p < 0.001 ? "<0.001" : p.toFixed(3); }

function startScreen(error) {
  const demo = A.backend.demo;
  V().innerHTML = `
    <section class="card">
      <p>Study: <b>${esc(A.study.id)}</b> — ${demo ? "demo mode (results stored in this browser only)" : "Google Sheet backend"}</p>
      ${demo ? "" : `<label class="field"><span>Admin key</span><input id="key" type="password" autocomplete="off"></label>`}
      ${error ? `<p class="msg err">${esc(error)}</p>` : ""}
      <div class="row">
        <button class="btn primary" id="load">Load results</button>
        <label class="check" style="margin:16px 0 0">or load a ratings CSV: <input type="file" id="csv" accept=".csv"></label>
      </div>
      ${demo ? `<p class="muted">Demo data lives only in this browser. <button class="btn" id="clear">Clear demo data</button></p>` : ""}
    </section>`;
  document.getElementById("load").onclick = async () => {
    try {
      const key = demo ? "" : document.getElementById("key").value;
      A.data = await A.backend.results(key);
      render();
    } catch (e) { startScreen("Could not load: " + e.message); }
  };
  document.getElementById("csv").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const rows = parseCSV((await f.text()).replace(/^﻿/, ""));
    A.data = { ratings: rows, participants: [] }; render();
  };
  const c = document.getElementById("clear");
  if (c) c.onclick = () => { if (confirm("Delete all demo ratings stored in this browser?")) { A.backend.clear(); startScreen(); } };
}

function checkFailures(ratings) {
  const rule = Object.assign({ high_fail_at_or_below: 2, low_fail_at_or_above: 4 }, A.study.check_rule || {});
  const fails = {};
  for (const r of ratings) {
    const v = +r.rating;
    if (r.check === "high" && v <= rule.high_fail_at_or_below) fails[r.participant_id] = (fails[r.participant_id] || 0) + 1;
    if (r.check === "low" && v >= rule.low_fail_at_or_above) fails[r.participant_id] = (fails[r.participant_id] || 0) + 1;
  }
  return fails;
}

function dedupe(ratings) {            // keep the last rating per participant + key
  const m = new Map();
  for (const r of ratings) m.set(r.participant_id + "|" + (r.key || r.section + "|" + r.item_id), r);
  return Array.from(m.values());
}

function render() {
  const all = dedupe(A.data.ratings || []).filter(r => r.rating !== "" && r.rating != null);
  const fails = checkFailures(all);
  const exclude = document.getElementById("excl") ? document.getElementById("excl").checked : true;
  const excludeHearing = document.getElementById("exclh") ? document.getElementById("exclh").checked : false;
  const parts = A.data.participants || [];
  const hearingYes = new Set(parts.filter(p => p.hearing === "yes").map(p => p.participant_id));
  const used = all.filter(r => !(exclude && fails[r.participant_id]) && !(excludeHearing && hearingYes.has(r.participant_id)));
  const listeners = new Set(all.map(r => r.participant_id));
  const usedListeners = new Set(used.map(r => r.participant_id));

  // per lang/section/system
  const groups = {};
  for (const r of used) {
    const g = `${r.test_lang}|${r.section}`;
    (groups[g] = groups[g] || {});
    (groups[g][r.system] = groups[g][r.system] || []).push(r);
  }
  let html = `
    <section class="card">
      <p><b>${listeners.size}</b> listeners, <b>${all.length}</b> ratings. Used: <b>${usedListeners.size}</b> listeners, <b>${used.length}</b> ratings.</p>
      <label class="check"><input type="checkbox" id="excl" ${exclude ? "checked" : ""}> Exclude listeners who failed a quality check (${Object.keys(fails).length})</label>
      <label class="check"><input type="checkbox" id="exclh" ${excludeHearing ? "checked" : ""}> Exclude listeners who reported a hearing problem (${hearingYes.size})</label>
      <div class="row"><button class="btn" id="dl-r">Download ratings CSV</button><button class="btn" id="dl-p">Download participants CSV</button><button class="btn" id="dl-s">Download summary CSV</button><button class="btn ghost" id="back">Back</button></div>
    </section>`;
  const summary = [];
  for (const g of Object.keys(groups).sort()) {
    const [lang, sec] = g.split("|");
    const sys = groups[g];
    const rowsHtml = Object.keys(sys).sort().map(s => {
      const v = sys[s].map(r => +r.rating);
      const byL = {}; sys[s].forEach(r => (byL[r.participant_id] = byL[r.participant_id] || []).push(+r.rating));
      const lm = Object.values(byL).map(mean);
      const tcrit = lm.length > 1 ? 1.96 : NaN;
      const row = { lang, section: sec, system: s, n_ratings: v.length, n_listeners: lm.length,
        mean: mean(v), ci95_ratings: ci95(v), ci95_listeners: lm.length > 1 ? tcrit * sd(lm) / Math.sqrt(lm.length) : NaN };
      summary.push(row);
      return `<tr><td>${esc(s)}</td><td class="num">${v.length}</td><td class="num">${lm.length}</td><td class="num"><b>${fmt(row.mean)}</b></td><td class="num">± ${fmt(row.ci95_ratings)}</td><td class="num">± ${fmt(row.ci95_listeners)}</td></tr>`;
    }).join("");
    // paired tests over listener means
    const names = Object.keys(sys).sort();
    const lmean = s => { const o = {}; sys[s].forEach(r => (o[r.participant_id] = o[r.participant_id] || []).push(+r.rating)); for (const k in o) o[k] = mean(o[k]); return o; };
    const LM = Object.fromEntries(names.map(s => [s, lmean(s)]));
    let pairs = "";
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
      const a = names[i], b = names[j];
      const common = Object.keys(LM[a]).filter(k => k in LM[b]);
      const x = common.map(k => LM[a][k]), y = common.map(k => LM[b][k]);
      const tt = tTestPaired(x, y), better = x.filter((v, k) => v > y[k]).length;
      pairs += `<tr><td>${esc(a)} vs ${esc(b)}</td><td class="num">${common.length}</td><td class="num">${fmt(mean(x) - mean(y))}</td><td class="num">${better} / ${common.length}</td><td class="num">${fmt(tt.t)}</td><td class="num">${fmtP(tt.p)}</td></tr>`;
    }
    html += `
      <section class="card">
        <h2>${esc(lang)} · ${esc(sec.toUpperCase())}</h2>
        <div class="tablewrap"><table><thead><tr><th>System</th><th>Ratings</th><th>Listeners</th><th>Mean</th><th>95% CI (ratings)</th><th>95% CI (listeners)</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>
        ${pairs ? `<h3>Paired comparisons (per-listener means, two-sided paired t-test)</h3>
        <div class="tablewrap"><table><thead><tr><th>Pair</th><th>Listeners</th><th>Diff.</th><th>First higher</th><th>t</th><th>p</th></tr></thead><tbody>${pairs}</tbody></table></div>` : ""}
      </section>`;
  }
  // participants
  const cnt = {}; all.forEach(r => cnt[r.participant_id] = (cnt[r.participant_id] || 0) + 1);
  const pRows = (parts.length ? parts : Array.from(listeners).map(id => ({ participant_id: id }))).map(p =>
    `<tr><td>${esc(String(p.participant_id).slice(0, 8))}</td><td>${esc(p.name || "")}</td><td>${esc(p.native || "")}</td><td>${esc(p.test_langs || "")}</td><td>${esc(p.headphones || "")}</td><td>${esc(p.hearing || "")}</td><td class="num">${cnt[p.participant_id] || 0}</td><td class="num">${fails[p.participant_id] || 0}</td><td>${p.finished ? "✓" : ""}</td></tr>`).join("");
  html += `<section class="card"><h2>Listeners</h2><div class="tablewrap"><table><thead><tr><th>ID</th><th>Name</th><th>Native</th><th>Rated</th><th>Headphones</th><th>Hearing problem</th><th>Ratings</th><th>Failed checks</th><th>Finished</th></tr></thead><tbody>${pRows}</tbody></table></div></section>`;
  V().innerHTML = html;
  document.getElementById("excl").onchange = render;
  document.getElementById("exclh").onchange = render;
  document.getElementById("back").onclick = () => startScreen();
  document.getElementById("dl-r").onclick = () => download(`${A.study.id}_ratings.csv`, toCSV(all));
  document.getElementById("dl-p").onclick = () => download(`${A.study.id}_participants.csv`, toCSV(parts));
  document.getElementById("dl-s").onclick = () => download(`${A.study.id}_summary.csv`, toCSV(summary));
}

(async function boot() {
  try {
    A.study = await loadStudy(studyIdFromUrl());
    A.backend = makeBackend(A.study);
    document.getElementById("title").textContent = "Results: " + loc(A.study.title, "en");
    startScreen();
  } catch (e) { V().innerHTML = `<section class="card"><p class="msg err">${esc(e.message)}</p></section>`; }
})();

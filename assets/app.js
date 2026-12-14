/* mos-lab: participant app */
"use strict";

const S = {               // app state
  study: null, backend: null, ui: "fa", pid: null, name: "", token: "",
  info: {}, rated: new Set(), queue: [], pos: 0, sections: [], secIdx: 0,
};
const $ = sel => document.querySelector(sel);
const view = () => $("#view");

const ICON = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>',
  replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  ear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8.5a6 6 0 1 1 12 0c0 3-2 4-3 5.5S14 17 13 19a3 3 0 0 1-5-1"/><path d="M10 8.5a2 2 0 1 1 4 0c0 1.2-1 1.6-1.5 2.4"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
};
const SCALE_COLOR = v => `var(--s${v})`;
const arrow = () => `<span style="display:inline-flex;${t(S.ui, "dir") === "rtl" ? "transform:scaleX(-1)" : ""}">${ICON.arrow}</span>`;

function setUi(lang) {
  S.ui = lang;
  try { store.setItem("mos-lab:ui", lang); } catch (e) {}
  document.documentElement.lang = lang;
  document.documentElement.dir = t(lang, "dir");
  $("#app-title").textContent = loc(S.study && S.study.title, lang) || t(lang, "app_title");
  document.title = $("#app-title").textContent;
  renderLangBar();
}
function renderLangBar() {
  const langs = (S.study && S.study.ui_languages) || ["fa", "en", "ckb"];
  $("#langbar").innerHTML = langs.map(l => `<button class="${l === S.ui ? "on" : ""}" data-l="${l}">${esc(I18N[l] ? I18N[l].name : l)}</button>`).join("");
  $("#langbar").querySelectorAll("button").forEach(b => b.onclick = () => { setUi(b.dataset.l); if (S.redraw) S.redraw(); });
  const note = t(S.ui, "draft_lang");
  $("#draftnote").innerHTML = note ? ICON.info.replace("<svg", '<svg width="16" height="16"') + esc(note) : "";
  $("#draftnote").hidden = !note;
  const demo = $("#demo");
  if (demo && S.backend) { demo.innerHTML = ICON.info.replace("<svg", '<svg width="16" height="16"') + esc(t(S.ui, "demo_banner")); demo.hidden = !S.backend.demo; }
}
function screen(fn) { S.redraw = fn; document.onkeydown = null; $("#dock").innerHTML = ""; fn(); window.scrollTo(0, 0); }
function msg(text, kind) { return `<p class="msg ${kind || ""}">${esc(text)}</p>`; }
function steps(n) { return `<div class="steps">${[1, 2, 3].map(i => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</div>`; }

/* ---------- 1. Welcome ---------- */
function welcome(error) {
  const st = S.study, u = S.ui, desc = loc(st.description, u);
  const ICO = {
    time: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    hp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/></svg>',
    save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/></svg>',
  };
  view().innerHTML = `
    <div class="welcome">
      <section class="hero">
        <div class="wave" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--h:${20 + Math.round(70 * Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)))}%;--d:${(i % 7) * 0.12}s"></i>`).join("")}</div>
        <h2>${esc(loc(st.title, u) || t(u, "app_title"))}</h2>
        <p>${esc(t(u, "welcome"))}</p>
        <ul class="feats">
          <li>${ICO.time}<span>${esc(t(u, "feat_time"))}</span></li>
          <li>${ICO.hp}<span>${esc(t(u, "feat_headphones"))}</span></li>
          <li>${ICO.save}<span>${esc(t(u, "feat_save"))}</span></li>
        </ul>
        ${desc ? `<p class="small">${esc(desc)}</p>` : ""}
      </section>
      <section class="card formcard">
        ${steps(1)}
        <h2>${esc(t(u, "form_title"))}</h2>
        <label class="field"><span>${esc(t(u, "your_name"))}</span><input id="f-name" autocomplete="nickname" value="${esc(S.name)}"></label>
        ${st.access === "token" ? `<label class="field"><span>${esc(t(u, "token"))}</span><input id="f-token" autocomplete="off" spellcheck="false" dir="ltr" value="${esc(S.token)}"></label>` : ""}
        ${error ? msg(error, "err") : ""}
        <div class="actions"><button class="btn primary" id="go">${esc(t(u, "start"))} ${arrow()}</button></div>
      </section>
    </div>`;
  const go = () => {
    S.name = $("#f-name").value.trim();
    if (st.access === "token") S.token = ($("#f-token").value || "").trim();
    if (st.ask_name !== false && !S.name) return screen(() => welcome(t(S.ui, "name_required")));
    if (st.access === "token" && !S.token) return screen(() => welcome(t(S.ui, "token_required")));
    screen(consent);
  };
  $("#go").onclick = go;
  view().querySelectorAll("input").forEach(i => i.onkeydown = e => { if (e.key === "Enter") go(); });
}

/* ---------- 2. Consent ---------- */
function consent() {
  const u = S.ui, text = loc(S.study.consent, u) || t(u, "consent_text");
  view().innerHTML = `
    <section class="card">
      ${steps(2)}
      <h2>${esc(t(u, "consent_title"))}</h2>
      <div class="consent-box">${esc(text)}</div>
      <label class="agree"><input type="checkbox" id="agree"> <span>${esc(t(u, "consent_check"))}</span></label>
      <div class="actions"><button class="btn ghost" id="back">${esc(t(u, "back"))}</button><button class="btn primary" id="go" disabled>${esc(t(u, "next"))} ${arrow()}</button></div>
    </section>`;
  $("#agree").onchange = e => { $("#go").disabled = !e.target.checked; };
  $("#back").onclick = () => screen(() => welcome());
  $("#go").onclick = () => { S.info.consent = new Date().toISOString(); screen(() => questions()); };
}

/* ---------- 3. Questions ---------- */
function chip(type, name, value, label, on) {
  return `<label class="chip"><input type="${type}" name="${name}" value="${value}" ${on ? "checked" : ""}><span>${esc(label)}</span></label>`;
}
function questions(error) {
  const u = S.ui, langs = S.study.test_languages, ln = l => t(u, "lang_names")[l] || l;
  const nat = S.info.native || [], tl = S.info.test_langs || [];
  view().innerHTML = `
    <section class="card">
      ${steps(3)}
      <h2>${esc(t(u, "q_title"))}</h2>
      <div class="q"><p>${esc(t(u, "q_native"))}</p><div class="chips">
        ${langs.map(l => chip("checkbox", "native", l, ln(l), nat.includes(l))).join("")}${chip("checkbox", "native", "other", t(u, "other"), nat.includes("other"))}</div></div>
      <div class="q"><p>${esc(t(u, "q_test_lang"))}</p><div class="chips">
        ${langs.map(l => chip("checkbox", "tl", l, ln(l), tl.includes(l))).join("")}</div>
        <p class="muted">${esc(t(u, "q_test_lang_hint"))}</p></div>
      <div class="q"><p>${esc(t(u, "q_headphones"))}</p><div class="chips">
        ${chip("radio", "hp", "yes", t(u, "yes"), S.info.headphones === "yes")}${chip("radio", "hp", "no", t(u, "no"), S.info.headphones === "no")}</div>
        <p class="muted">${esc(t(u, "headphones_note"))}</p></div>
      <div class="q"><p>${esc(t(u, "q_hearing"))}</p><div class="chips">
        ${chip("radio", "hear", "no", t(u, "no"), S.info.hearing === "no")}${chip("radio", "hear", "yes", t(u, "yes"), S.info.hearing === "yes")}</div></div>
      ${error ? msg(error, "err") : ""}
      <div class="actions"><button class="btn ghost" id="back">${esc(t(u, "back"))}</button><button class="btn primary" id="go">${esc(t(u, "next"))} ${arrow()}</button></div>
    </section>`;
  const vals = n => Array.from(document.querySelectorAll(`input[name=${n}]:checked`)).map(x => x.value);
  const keep = () => { S.info.native = vals("native"); S.info.test_langs = vals("tl"); S.info.headphones = vals("hp")[0] || ""; S.info.hearing = vals("hear")[0] || ""; };
  $("#back").onclick = () => { keep(); screen(consent); };
  $("#go").onclick = async () => {
    keep();
    if (!S.info.test_langs.length) return screen(() => questions(t(S.ui, "need_test_lang")));
    $("#go").disabled = true; $("#go").textContent = t(S.ui, "saving");
    try { await begin(); }
    catch (e) {
      if (/token/i.test(e.message)) screen(() => welcome(t(S.ui, "bad_token")));
      else screen(() => questions(t(S.ui, "save_error") + " (" + e.message + ")"));
    }
  };
}

/* ---------- Start or resume the session ---------- */
async function begin() {
  const st = S.study;
  const pidKey = `mos-lab:${st.id}:pid${S.token ? ":" + S.token : ""}`;
  S.pid = store.getItem(pidKey) || uuid();
  const info = {
    participant_id: S.pid, name: S.name, token: S.token, ui_lang: S.ui,
    native: S.info.native.join(" "), test_langs: S.info.test_langs.join(" "),
    headphones: S.info.headphones, hearing: S.info.hearing, consent: S.info.consent,
    user_agent: navigator.userAgent.slice(0, 200),
  };
  const res = await S.backend.start(info);
  S.pid = res.participant_id || S.pid;
  store.setItem(pidKey, S.pid);
  S.rated = new Set(res.rated || []);
  S.sections = [];
  for (const lang of S.info.test_langs)
    for (const sec of st.sections)
      if (st.items.some(it => it.lang === lang && it.section === sec)) S.sections.push({ lang, sec });
  S.secIdx = 0;
  S.resumed = S.rated.size > 0;
  nextSection();
}
const itemKey = it => `${it.section}|${it.id}`;

function nextSection() {
  while (S.secIdx < S.sections.length) {
    const { lang, sec } = S.sections[S.secIdx];
    const items = S.study.items.filter(it => it.lang === lang && it.section === sec);
    S.queue = shuffled(items, `${S.pid}|${lang}|${sec}`); S.total = S.queue.length;
    S.pos = S.queue.findIndex(it => !S.rated.has(itemKey(it)));
    if (S.pos === -1) { S.secIdx++; continue; }
    const started = S.pos > 0;
    return screen(() => started ? rateItem() : training());
  }
  S.backend.finish(S.pid).catch(() => {});
  screen(done);
}

/* ---------- audio player ---------- */
function fmtTime(s) { if (!Number.isFinite(s)) return "0:00"; s = Math.round(s); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
function player(id, label, src, small) {
  return `<div class="player ${small ? "small" : ""}" id="${id}">
      <button class="play" type="button" aria-label="${esc(t(S.ui, "play"))}">${ICON.play}</button>
      <div class="pmeta"><div class="lbl"><span>${esc(label)} <span class="heardmark">${ICON.check}</span></span><em class="tm">0:00</em></div><div class="bar"><i></i></div></div>
      <audio preload="${small ? "none" : "auto"}" src="${esc(src)}"></audio>
    </div>`;
}
function wirePlayer(id, onEnded) {
  const box = document.getElementById(id), a = box.querySelector("audio"), b = box.querySelector(".play"),
    bar = box.querySelector(".bar i"), tm = box.querySelector(".tm");
  let plays = 0;
  const toggle = () => {
    document.querySelectorAll("audio").forEach(x => { if (x !== a) x.pause(); });
    if (a.paused) { if (a.ended) a.currentTime = 0; a.play().catch(() => {}); } else a.pause();
  };
  b.onclick = toggle;
  a.onloadedmetadata = () => { if (Number.isFinite(a.duration)) tm.textContent = fmtTime(a.duration); };
  a.onplay = () => { b.innerHTML = ICON.pause; plays++; };
  a.onpause = () => { if (!a.ended) b.innerHTML = ICON.play; };
  a.ontimeupdate = () => { bar.style.width = (a.duration ? 100 * a.currentTime / a.duration : 0) + "%"; tm.textContent = fmtTime(a.currentTime); };
  a.onended = () => { tm.textContent = fmtTime(a.currentTime || a.duration); b.innerHTML = ICON.replay; bar.style.width = "100%"; box.classList.add("heard"); onEnded && onEnded(); };
  return { plays: () => plays, toggle };
}

/* ---------- 4. Training ---------- */
function training() {
  const u = S.ui, { lang, sec } = S.sections[S.secIdx], scale = t(u, sec + "_scale");
  const tr = (S.study.training[lang] && S.study.training[lang][sec]) || (S.study.training.any && S.study.training.any[sec]) || [];
  view().innerHTML = `
    <section class="card">
      <p class="eyebrow">${esc(t(u, "lang_names")[lang] || lang)} · ${esc(t(u, "section_" + sec))}</p>
      <h2>${esc(t(u, "train_title"))}</h2>
      ${S.resumed ? msg(t(u, "resume_note"), "ok") : ""}
      <p class="lead">${esc(t(u, sec + "_instr"))}</p>
      <div class="scalebox">${[5, 4, 3, 2, 1].map(v => `<div><b style="background:${SCALE_COLOR(v)}">${v}</b>${esc(scale[v])}</div>`).join("")}</div>
      ${tr.length ? `<h3>${esc(t(u, "train_examples"))}</h3>` + tr.map((ex, i) => {
        const v = Math.round(ex.expected);
        return `<div class="example">
          ${sec === "smos" ? player(`tr${i}r`, t(u, "reference"), audioUrl(S.study, ex.ref), true) : ""}
          ${player(`tr${i}`, sec === "smos" ? t(u, "test_rec") : (loc(ex.note, u) || "#" + (i + 1)), audioUrl(S.study, ex.audio), true)}
          <div class="exp"><b style="background:${SCALE_COLOR(v)}">${esc(ex.expected)}</b>${esc(t(u, "expected"))}: ${esc(scale[v] || "")}${sec === "smos" && ex.note ? " · " + esc(loc(ex.note, u)) : ""}</div>
        </div>`;
      }).join("") : ""}
    </section>`;
  tr.forEach((ex, i) => { wirePlayer(`tr${i}`); if (sec === "smos") wirePlayer(`tr${i}r`); });
  $("#dock").innerHTML = `<button class="btn primary" id="go">${esc(t(u, "start_section"))} ${arrow()}</button>`;
  $("#go").onclick = () => screen(rateItem);
}

/* ---------- 5. Rating ---------- */
function rateItem(error) {
  const u = S.ui, { lang, sec } = S.sections[S.secIdx], it = S.queue[S.pos], scale = t(u, sec + "_scale");
  const done = S.queue.filter(x => S.rated.has(itemKey(x))).length;
  view().innerHTML = `
    <section class="card">
      <div class="ratehead"><span class="pill">${esc(t(u, "lang_names")[lang] || lang)} · ${esc(t(u, "section_" + sec))}</span>
        <span class="count">${esc(t(u, "item_of", { i: done + 1, n: S.total }))}</span></div>
      <div class="progress"><div style="width:${(100 * done / S.total).toFixed(1)}%"></div></div>
      <p class="instr">${esc(t(u, sec + "_instr"))}</p>
      ${sec === "smos" ? player("p-ref", t(u, "reference"), audioUrl(S.study, it.ref)) : ""}
      ${player("p-main", sec === "smos" ? t(u, "test_rec") : t(u, "play"), audioUrl(S.study, it.audio))}
      <p class="hint" id="hint">${ICON.ear}<span>${esc(t(u, "listen_first"))}</span></p>
      <div class="scale" role="radiogroup">
        ${[5, 4, 3, 2, 1].map(v => `<button class="sv" data-v="${v}" disabled role="radio" aria-checked="false"><b>${v}</b><span>${esc(scale[v])}</span></button>`).join("")}
      </div>
      <p class="keys">Space ▸ ${esc(t(u, "play"))} · 1–5 · Enter</p>
      ${error ? msg(error, "err") : ""}
    </section>`;
  $("#dock").innerHTML = `<button class="btn primary" id="go" disabled>${esc(t(u, "submit"))} ${arrow()}</button>`;
  let heardMain = false, heardRef = sec !== "smos", choice = null, firstEnd = null, busy = false;
  const t0 = Date.now();
  const ready = () => heardMain && heardRef;
  const check = () => {
    document.querySelectorAll(".sv").forEach(b => b.disabled = !ready());
    $("#hint").hidden = ready();
    $("#go").disabled = !(ready() && choice);
  };
  const pm = wirePlayer("p-main", () => { heardMain = true; firstEnd = firstEnd || Date.now(); check(); });
  const pr = sec === "smos" ? wirePlayer("p-ref", () => { heardRef = true; check(); }) : { plays: () => 0, toggle() {} };
  const pick = v => {
    if (!ready()) return;
    choice = v;
    document.querySelectorAll(".sv").forEach(x => { const on = +x.dataset.v === v; x.classList.toggle("on", on); x.setAttribute("aria-checked", on); });
    check();
  };
  document.querySelectorAll(".sv").forEach(b => b.onclick = () => pick(+b.dataset.v));
  const submit = async () => {
    if (busy || !(ready() && choice)) return;
    busy = true; $("#go").disabled = true; $("#go").textContent = t(u, "saving");
    const row = {
      participant_id: S.pid, name: S.name, token: S.token, test_lang: lang, section: sec,
      item_id: it.id, system: it.system || "", sentence: it.sentence || "", check: it.check || "",
      rating: choice, plays: pm.plays(), ref_plays: pr.plays(), order: S.pos + 1,
      ms_total: Date.now() - t0, ms_after_listen: firstEnd ? Date.now() - firstEnd : "",
      key: itemKey(it), ui_lang: u, time: new Date().toISOString(),
    };
    try { await S.backend.rate(row); }
    catch (e) { return screen(() => rateItem(t(u, "save_error"))); }
    S.rated.add(itemKey(it));
    const nextPos = S.queue.findIndex(x => !S.rated.has(itemKey(x)));
    if (nextPos === -1) { S.secIdx++; S.resumed = false; return screen(S.secIdx < S.sections.length ? pause : nextSection); }
    S.pos = nextPos; screen(rateItem);
  };
  $("#go").onclick = submit;
  document.onkeydown = e => {
    if (e.target.tagName === "INPUT") return;
    if (e.key === " ") { e.preventDefault(); (sec === "smos" && !heardRef ? pr : pm).toggle(); }
    else if (/^[1-5]$/.test(e.key)) pick(+e.key);
    else if (/^[۱-۵]$/.test(e.key)) pick("۱۲۳۴۵".indexOf(e.key) + 1);
    else if (e.key === "Enter") submit();
  };
}

function pause() {
  const u = S.ui;
  view().innerHTML = `<section class="card center"><div class="bigicon">${ICON.check}</div><h2>${esc(t(u, "break_title"))}</h2><p class="lead">${esc(t(u, "break_text"))}</p></section>`;
  $("#dock").innerHTML = `<button class="btn primary" id="go">${esc(t(u, "continue"))} ${arrow()}</button>`;
  $("#go").onclick = () => nextSection();
}
function done() {
  const u = S.ui;
  view().innerHTML = `<section class="card center"><div class="bigicon">${ICON.check}</div><h2>${esc(t(u, "done_title"))}</h2><p class="lead">${esc(t(u, "done_text"))}</p></section>`;
}

/* ---------- Boot ---------- */
(async function boot() {
  try {
    S.study = await loadStudy(studyIdFromUrl());
    S.backend = makeBackend(S.study);
    const q = new URLSearchParams(location.search), want = q.get("lang");
    let saved = null; try { saved = store.getItem("mos-lab:ui"); } catch (e) {}
    const langs = S.study.ui_languages || ["fa", "en", "ckb"];
    setUi([want, saved, S.study.default_ui, langs[0]].find(l => l && langs.includes(l)));
    if (q.get("token")) S.token = q.get("token");
    screen(() => welcome());
  } catch (e) {
    view().innerHTML = `<section class="card">${msg("Could not load the study: " + e.message, "err")}</section>`;
  }
})();

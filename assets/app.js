/* mos-lab: participant app */
"use strict";

const S = {               // app state
  study: null, backend: null, ui: "fa", pid: null, name: "", token: "",
  info: {}, rated: new Set(), queue: [], pos: 0, sections: [], secIdx: 0,
};
const $ = sel => document.querySelector(sel);
const view = () => $("#view");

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
  $("#langbar").innerHTML = langs.map(l => `<button class="lang ${l === S.ui ? "on" : ""}" data-l="${l}">${esc(I18N[l] ? I18N[l].name : l)}</button>`).join("");
  $("#langbar").querySelectorAll("button").forEach(b => b.onclick = () => { setUi(b.dataset.l); if (S.redraw) S.redraw(); });
  const note = t(S.ui, "draft_lang");
  $("#draftnote").textContent = note || "";
  $("#draftnote").hidden = !note;
  const demo = $("#demo"); if (demo) demo.textContent = t(S.ui, "demo_banner");
}
function screen(fn) { S.redraw = fn; fn(); window.scrollTo(0, 0); }
function msg(text, kind) { return `<p class="msg ${kind || ""}">${esc(text)}</p>`; }

/* ---------- 1. Welcome ---------- */
function welcome(error) {
  const st = S.study, u = S.ui;
  const desc = loc(st.description, u);
  view().innerHTML = `
    <section class="card">
      <p>${esc(t(u, "welcome"))}</p>
      ${desc ? `<p class="muted">${esc(desc)}</p>` : ""}
      <label>${esc(t(u, "your_name"))}<input id="f-name" autocomplete="nickname" value="${esc(S.name)}"></label>
      ${st.access === "token" ? `<label>${esc(t(u, "token"))}<input id="f-token" autocomplete="off" spellcheck="false" value="${esc(S.token)}"></label>` : ""}
      ${error ? msg(error, "err") : ""}
      <button class="primary" id="go">${esc(t(u, "start"))}</button>
    </section>`;
  $("#go").onclick = () => {
    S.name = $("#f-name").value.trim();
    if (st.access === "token") S.token = ($("#f-token").value || "").trim();
    if (st.ask_name !== false && !S.name) return screen(() => welcome(t(S.ui, "name_required")));
    if (st.access === "token" && !S.token) return screen(() => welcome(t(S.ui, "token_required")));
    screen(consent);
  };
}

/* ---------- 2. Consent ---------- */
function consent() {
  const u = S.ui, text = loc(S.study.consent, u) || t(u, "consent_text");
  view().innerHTML = `
    <section class="card">
      <h2>${esc(t(u, "consent_title"))}</h2>
      <p>${esc(text)}</p>
      <label class="check"><input type="checkbox" id="agree"> ${esc(t(u, "consent_check"))}</label>
      <div class="row"><button id="back">${esc(t(u, "back"))}</button><button class="primary" id="go" disabled>${esc(t(u, "next"))}</button></div>
    </section>`;
  $("#agree").onchange = e => { $("#go").disabled = !e.target.checked; };
  $("#back").onclick = () => screen(() => welcome());
  $("#go").onclick = () => { S.info.consent = new Date().toISOString(); screen(() => questions()); };
}

/* ---------- 3. Questions ---------- */
function questions(error) {
  const u = S.ui, langs = S.study.test_languages;
  const ln = l => t(u, "lang_names")[l] || l;
  const nat = S.info.native || [], tl = S.info.test_langs || [];
  view().innerHTML = `
    <section class="card">
      <h2>${esc(t(u, "q_title"))}</h2>
      <fieldset><legend>${esc(t(u, "q_native"))}</legend>
        ${langs.concat(["other"]).map(l => `<label class="check"><input type="checkbox" name="native" value="${l}" ${nat.includes(l) ? "checked" : ""}> ${esc(l === "other" ? t(u, "other") : ln(l))}</label>`).join("")}
      </fieldset>
      <fieldset><legend>${esc(t(u, "q_test_lang"))}</legend>
        <p class="muted">${esc(t(u, "q_test_lang_hint"))}</p>
        ${langs.map(l => `<label class="check"><input type="checkbox" name="tl" value="${l}" ${tl.includes(l) ? "checked" : ""}> ${esc(ln(l))}</label>`).join("")}
      </fieldset>
      <fieldset><legend>${esc(t(u, "q_headphones"))}</legend>
        <label class="check"><input type="radio" name="hp" value="yes" ${S.info.headphones === "yes" ? "checked" : ""}> ${esc(t(u, "yes"))}</label>
        <label class="check"><input type="radio" name="hp" value="no" ${S.info.headphones === "no" ? "checked" : ""}> ${esc(t(u, "no"))}</label>
        <p class="muted">${esc(t(u, "headphones_note"))}</p>
      </fieldset>
      <fieldset><legend>${esc(t(u, "q_hearing"))}</legend>
        <label class="check"><input type="radio" name="hear" value="no" ${S.info.hearing === "no" ? "checked" : ""}> ${esc(t(u, "no"))}</label>
        <label class="check"><input type="radio" name="hear" value="yes" ${S.info.hearing === "yes" ? "checked" : ""}> ${esc(t(u, "yes"))}</label>
      </fieldset>
      ${error ? msg(error, "err") : ""}
      <div class="row"><button id="back">${esc(t(u, "back"))}</button><button class="primary" id="go">${esc(t(u, "next"))}</button></div>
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
      const m = /token/i.test(e.message) ? t(S.ui, "bad_token") : (t(S.ui, "save_error") + " (" + e.message + ")");
      if (/token/i.test(e.message)) screen(() => welcome(m)); else screen(() => questions(m));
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
    const order = shuffled(items, `${S.pid}|${lang}|${sec}`);
    S.queue = order; S.total = order.length;
    S.pos = order.findIndex(it => !S.rated.has(itemKey(it)));
    if (S.pos === -1) { S.secIdx++; continue; }
    const started = S.pos > 0;
    return screen(() => started ? rateItem() : training());
  }
  S.backend.finish(S.pid).catch(() => {});
  screen(done);
}

/* ---------- 4. Training ---------- */
function training() {
  const u = S.ui, { lang, sec } = S.sections[S.secIdx];
  const scale = t(u, sec + "_scale");
  const tr = (S.study.training[lang] && S.study.training[lang][sec]) || (S.study.training.any && S.study.training.any[sec]) || [];
  view().innerHTML = `
    <section class="card">
      <p class="tag">${esc(t(u, "lang_names")[lang] || lang)} · ${esc(t(u, "section_" + sec))}</p>
      <h2>${esc(t(u, "train_title"))}</h2>
      ${S.resumed ? msg(t(u, "resume_note"), "ok") : ""}
      <p>${esc(t(u, sec + "_instr"))}</p>
      <ol class="scale-list" reversed>${[5, 4, 3, 2, 1].map(v => `<li><b>${v}</b> — ${esc(scale[v])}</li>`).join("")}</ol>
      ${tr.length ? `<h3>${esc(t(u, "train_examples"))}</h3>` + tr.map((ex, i) => `
        <div class="example">
          ${sec === "smos" ? `<div class="pl"><span>${esc(t(u, "reference"))}</span><audio controls preload="none" src="${esc(audioUrl(S.study, ex.ref))}"></audio></div>` : ""}
          <div class="pl"><span>${sec === "smos" ? esc(t(u, "test_rec")) : "#" + (i + 1)}</span><audio controls preload="none" src="${esc(audioUrl(S.study, ex.audio))}"></audio></div>
          <p class="muted">${esc(t(u, "expected"))}: <b>${esc(ex.expected)}</b> — ${esc(scale[Math.round(ex.expected)] || "")}${ex.note ? " · " + esc(loc(ex.note, u)) : ""}</p>
        </div>`).join("") : ""}
      <button class="primary" id="go">${esc(t(u, "start_section"))}</button>
    </section>`;
  $("#go").onclick = () => screen(rateItem);
}

/* ---------- 5. Rating ---------- */
function player(label, src, id) {
  return `<div class="player" id="${id}">
      <button class="play" type="button" aria-label="${esc(label)}">▶</button>
      <div class="pmeta"><span>${esc(label)}</span><div class="bar"><i></i></div></div>
      <audio preload="auto" src="${esc(src)}"></audio>
    </div>`;
}
function wirePlayer(id, onEnded) {
  const box = document.getElementById(id), a = box.querySelector("audio"), b = box.querySelector(".play"), bar = box.querySelector(".bar i");
  let plays = 0;
  b.onclick = () => {
    document.querySelectorAll("audio").forEach(x => { if (x !== a) x.pause(); });
    if (a.paused) { if (a.ended) a.currentTime = 0; a.play(); } else a.pause();
  };
  a.onplay = () => { b.textContent = "❚❚"; plays++; };
  a.onpause = () => { b.textContent = "▶"; };
  a.ontimeupdate = () => { bar.style.width = (a.duration ? 100 * a.currentTime / a.duration : 0) + "%"; };
  a.onended = () => { b.textContent = "↻"; bar.style.width = "100%"; onEnded(); };
  return () => plays;
}

function rateItem(error) {
  const u = S.ui, { lang, sec } = S.sections[S.secIdx], it = S.queue[S.pos];
  const scale = t(u, sec + "_scale");
  const done = S.queue.filter(x => S.rated.has(itemKey(x))).length;
  view().innerHTML = `
    <section class="card">
      <div class="progress"><div style="width:${(100 * done / S.total).toFixed(1)}%"></div></div>
      <p class="tag">${esc(t(u, "lang_names")[lang] || lang)} · ${esc(t(u, "section_" + sec))} · ${esc(t(u, "item_of", { i: done + 1, n: S.total }))}</p>
      <p class="instr">${esc(t(u, sec + "_instr"))}</p>
      ${sec === "smos" ? player(t(u, "reference"), audioUrl(S.study, it.ref), "p-ref") : ""}
      ${player(sec === "smos" ? t(u, "test_rec") : t(u, "play"), audioUrl(S.study, it.audio), "p-main")}
      <p class="muted" id="hint">${esc(t(u, "listen_first"))}</p>
      <div class="scale" role="radiogroup">
        ${[5, 4, 3, 2, 1].map(v => `<button class="sv" data-v="${v}" disabled role="radio" aria-checked="false"><b>${v}</b><span>${esc(scale[v])}</span></button>`).join("")}
      </div>
      ${error ? msg(error, "err") : ""}
      <button class="primary" id="go" disabled>${esc(t(u, "submit"))}</button>
    </section>`;
  let heardMain = false, heardRef = sec !== "smos", choice = null, firstEnd = null;
  const t0 = Date.now();
  const check = () => {
    const ok = heardMain && heardRef;
    document.querySelectorAll(".sv").forEach(b => b.disabled = !ok);
    $("#hint").hidden = ok;
    $("#go").disabled = !(ok && choice);
  };
  const playsMain = wirePlayer("p-main", () => { heardMain = true; firstEnd = firstEnd || Date.now(); check(); });
  const playsRef = sec === "smos" ? wirePlayer("p-ref", () => { heardRef = true; check(); }) : () => 0;
  document.querySelectorAll(".sv").forEach(b => b.onclick = () => {
    choice = +b.dataset.v;
    document.querySelectorAll(".sv").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); });
    check();
  });
  $("#go").onclick = async () => {
    $("#go").disabled = true; $("#go").textContent = t(u, "saving");
    const row = {
      participant_id: S.pid, name: S.name, token: S.token, test_lang: lang, section: sec,
      item_id: it.id, system: it.system || "", sentence: it.sentence || "", check: it.check || "",
      rating: choice, plays: playsMain(), ref_plays: playsRef(), order: S.pos + 1,
      ms_total: Date.now() - t0, ms_after_listen: firstEnd ? Date.now() - firstEnd : "",
      key: itemKey(it), ui_lang: u, time: new Date().toISOString(),
    };
    try { await S.backend.rate(row); }
    catch (e) { return rateItem(t(u, "save_error")); }
    S.rated.add(itemKey(it));
    const nextPos = S.queue.findIndex(x => !S.rated.has(itemKey(x)));
    if (nextPos === -1) { S.secIdx++; S.resumed = false; return screen(S.secIdx < S.sections.length ? pause : nextSection); }
    S.pos = nextPos; screen(rateItem);
  };
}

function pause() {
  const u = S.ui;
  view().innerHTML = `<section class="card"><h2>${esc(t(u, "break_title"))}</h2><p>${esc(t(u, "break_text"))}</p>
    <button class="primary" id="go">${esc(t(u, "continue"))}</button></section>`;
  $("#go").onclick = () => nextSection();
}
function done() {
  const u = S.ui;
  view().innerHTML = `<section class="card center"><h2>${esc(t(u, "done_title"))}</h2><p>${esc(t(u, "done_text"))}</p></section>`;
}

/* ---------- Boot ---------- */
(async function boot() {
  try {
    S.study = await loadStudy(studyIdFromUrl());
    S.backend = makeBackend(S.study);
    const want = new URLSearchParams(location.search).get("lang");
    let saved = null; try { saved = store.getItem("mos-lab:ui"); } catch (e) {}
    const langs = S.study.ui_languages || ["fa", "en", "ckb"];
    setUi([want, saved, S.study.default_ui, langs[0]].find(l => l && langs.includes(l)));
    const tok = new URLSearchParams(location.search).get("token");
    if (tok) S.token = tok;
    $("#demo").hidden = !S.backend.demo;
    $("#demo").textContent = t(S.ui, "demo_banner");
    screen(() => welcome());
  } catch (e) {
    view().innerHTML = `<section class="card">${msg("Could not load the study: " + e.message, "err")}</section>`;
  }
})();

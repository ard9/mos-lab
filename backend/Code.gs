/**
 * mos-lab backend: Google Apps Script web app that stores listening-test answers in this Google Sheet.
 *
 * Setup (once): see docs/SETUP.md.
 *   1. Extensions > Apps Script, paste this file, save.
 *   2. Run `setup` once (creates the sheets and an admin key; the key is shown in the log).
 *   3. Deploy > New deployment > Web app; Execute as: Me; Who has access: Anyone. Copy the /exec URL
 *      into "backend" in studies/<id>/study.json.
 * Invitation codes (optional): set TOKEN_STUDY and TOKEN_COUNT below and run `makeTokens`.
 * If the Tokens sheet has any codes for a study, that study accepts only those codes.
 */

const TOKEN_STUDY = "audio8-2027";   // study id for makeTokens
const TOKEN_COUNT = 30;              // how many codes makeTokens creates

const P_COLS = ["study", "participant_id", "name", "token", "ui_lang", "native", "test_langs", "headphones", "hearing",
                "consent", "user_agent", "started", "updated", "finished"];
const R_COLS = ["study", "participant_id", "name", "token", "test_lang", "section", "item_id", "system", "sentence", "check",
                "rating", "plays", "ref_plays", "order", "ms_total", "ms_after_listen", "key", "ui_lang", "time", "received"];
const T_COLS = ["study", "token", "note", "created"];

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  [["Participants", P_COLS], ["Ratings", R_COLS], ["Tokens", T_COLS]].forEach(([name, cols]) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) { sh.appendRow(cols); sh.setFrozenRows(1); }
  });
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("ADMIN_KEY")) props.setProperty("ADMIN_KEY", Utilities.getUuid().replace(/-/g, "").slice(0, 16));
  Logger.log("Admin key (needed on admin.html): " + props.getProperty("ADMIN_KEY"));
}

function makeTokens() {
  const sh = sheet_("Tokens"), now = new Date().toISOString(), rows = [];
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let i = 0; i < TOKEN_COUNT; i++) {
    let tok = "";
    for (let j = 0; j < 8; j++) tok += alphabet[Math.floor(Math.random() * alphabet.length)];
    rows.push([TOKEN_STUDY, tok, "", now]);
  }
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, T_COLS.length).setValues(rows);
  Logger.log(rows.map(r => r[1]).join("\n"));
}

function doGet() { return json_({ ok: true, service: "mos-lab" }); }

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json_({ error: "bad request" }); }
  const study = String(req.study || "").slice(0, 80);
  if (!/^[A-Za-z0-9_-]+$/.test(study)) return json_({ error: "bad study id" });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (req.action === "start") return json_(start_(study, req.info || {}));
    if (req.action === "rate") return json_(rate_(study, req.row || {}));
    if (req.action === "finish") return json_(finish_(study, String(req.participant_id || "")));
    if (req.action === "results") return json_(results_(study, String(req.admin_key || "")));
    return json_({ error: "unknown action" });
  } catch (err) {
    return json_({ error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function start_(study, info) {
  const token = clean_(info.token, 40);
  const tokens = rows_("Tokens").filter(r => r.study === study);
  if (tokens.length && !tokens.some(r => String(r.token).trim() === token)) return { error: "invalid token" };

  const sh = sheet_("Participants"), data = rows_("Participants");
  let idx = -1;
  if (token) idx = data.findIndex(r => r.study === study && r.token === token);
  if (idx < 0) idx = data.findIndex(r => r.study === study && r.participant_id === clean_(info.participant_id, 64));
  const now = new Date().toISOString();
  let pid;
  if (idx >= 0) {
    pid = data[idx].participant_id;
    const fresh = pick_(info), keep = Object.assign({}, data[idx], { study, participant_id: pid, updated: now });
    Object.keys(fresh).forEach(k => { if (fresh[k] !== "") keep[k] = fresh[k]; });
    sh.getRange(idx + 2, 1, 1, P_COLS.length).setValues([P_COLS.map(c => keep[c] == null ? "" : keep[c])]);
  } else {
    pid = clean_(info.participant_id, 64) || Utilities.getUuid();
    const row = Object.assign(pick_(info), { study, participant_id: pid, started: now, updated: now });
    sh.appendRow(P_COLS.map(c => row[c] == null ? "" : row[c]));
  }
  const rated = rows_("Ratings").filter(r => r.study === study && r.participant_id === pid).map(r => r.key);
  return { participant_id: pid, rated };
}

function rate_(study, row) {
  const pid = clean_(row.participant_id, 64);
  if (!rows_("Participants").some(r => r.study === study && r.participant_id === pid)) return { error: "unknown participant" };
  const v = Number(row.rating);
  if (!(v >= 1 && v <= 5)) return { error: "rating must be 1-5" };
  const out = {};
  R_COLS.forEach(c => out[c] = clean_(row[c], 300));
  Object.assign(out, { study, participant_id: pid, rating: v, received: new Date().toISOString() });
  sheet_("Ratings").appendRow(R_COLS.map(c => out[c]));
  return { ok: true };
}

function finish_(study, pid) {
  const sh = sheet_("Participants"), data = rows_("Participants");
  const idx = data.findIndex(r => r.study === study && r.participant_id === pid);
  if (idx >= 0) sh.getRange(idx + 2, P_COLS.indexOf("finished") + 1).setValue(new Date().toISOString());
  return { ok: true };
}

function results_(study, key) {
  const admin = PropertiesService.getScriptProperties().getProperty("ADMIN_KEY");
  if (!admin || key !== admin) return { error: "wrong admin key" };
  return {
    participants: rows_("Participants").filter(r => r.study === study),
    ratings: rows_("Ratings").filter(r => r.study === study),
  };
}

/* helpers */
function sheet_(name) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error("sheet " + name + " missing: run setup()");
  return sh;
}
function rows_(name) {
  const v = sheet_(name).getDataRange().getValues();
  const head = v.shift() || [];
  return v.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] instanceof Date ? r[i].toISOString() : String(r[i])])));
}
function pick_(info) {
  const o = {};
  ["name", "token", "ui_lang", "native", "test_langs", "headphones", "hearing", "consent", "user_agent"].forEach(k => o[k] = clean_(info[k], 200));
  return o;
}
function clean_(v, max) {
  let s = v == null ? "" : String(v).slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;        // keep formulas out of the sheet
  return s;
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

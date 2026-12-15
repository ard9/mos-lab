# mos-lab

A small, free web app for **listening tests** of speech synthesis (TTS) and voice cloning:
**MOS** (naturalness, 1–5) and **SMOS** (speaker similarity, 1–5). It runs on **GitHub Pages**, stores answers in **your own Google Sheet**, and needs no server.

**Try the demo:** `https://ard9.github.io/mos-lab/?study=demo` (synthetic tones, answers stay in your browser) · results: `admin.html?study=demo`

**Pilot with real speech:** `https://ard9.github.io/mos-lab/?study=audio8-pilot` (Persian and Central Kurdish; Mozilla Common Voice recordings, CC0, and Audio8 TTS outputs)

## What a listener sees
1. Name or nickname (and an invitation code, if the study uses codes)
2. Consent
3. Questions: native language, which language they will rate, headphones, hearing problems
4. Training: the 1–5 scale with example recordings (not scored)
5. MOS, then SMOS: one recording at a time, in a random order that is fixed per listener; the rating buttons unlock only after the whole recording was heard
6. Breaks between sections; progress is saved after every answer, so a listener can close the page and continue later

Interface languages: Persian, English, Central Kurdish (Kurdish texts are a draft; please help review them).

## Results
`admin.html?study=<id>` shows, per language and section: a **ranking** of the systems with an automatic written summary (which system is best, whether the gap to the next one is significant, how far the best system is from real recordings, how often each system wins per sentence), the **highest- and lowest-rated clips** with playback, the **distribution of ratings** (1–5) per system, and **listener agreement** (correlation with the other listeners). It also lists, per system: number of ratings and listeners, mean score, 95% confidence intervals (over ratings and over listener means), and paired t-tests between systems over listener means. Listeners who fail hidden quality checks (a real recording rated ≤ 2, or a degraded anchor rated ≥ 4) can be excluded. Everything can be downloaded as CSV.

## Make your own study
1. Use this repository as a template (or fork it) and enable GitHub Pages.
2. Put your audio somewhere public (in `studies/<id>/audio/` or any URL).
3. Write `studies/<id>/study.json` (format below).
4. Set up the Google Sheet backend: [docs/SETUP.md](docs/SETUP.md). Without a backend, the study runs in demo mode.
5. Share `https://<you>.github.io/mos-lab/?study=<id>` (add `&lang=en` to choose the interface language).

### study.json
```json
{
  "id": "my-study",
  "title": {"en": "My listening test", "fa": "..."},
  "description": {"en": "..."},
  "backend": "https://script.google.com/macros/s/XXXX/exec",
  "access": "open",
  "ask_name": true,
  "ui_languages": ["fa", "en", "ckb"],
  "test_languages": ["fa"],
  "sections": ["mos", "smos"],
  "check_rule": {"high_fail_at_or_below": 2, "low_fail_at_or_above": 4},
  "training": {
    "fa": {
      "mos":  [{"audio": "audio/train_good.mp3", "expected": 5}, {"audio": "audio/train_bad.mp3", "expected": 1}],
      "smos": [{"ref": "audio/ref.mp3", "audio": "audio/same.mp3", "expected": 5}]
    }
  },
  "items": [
    {"id": "s01_sysA", "lang": "fa", "section": "mos",  "system": "sysA", "sentence": "s01", "audio": "audio/s01_sysA.mp3"},
    {"id": "s01_gt",   "lang": "fa", "section": "mos",  "system": "ground_truth", "audio": "audio/s01_gt.mp3", "check": "high"},
    {"id": "anchor1",  "lang": "fa", "section": "mos",  "system": "anchor_low", "audio": "audio/anchor1.mp3", "check": "low"},
    {"id": "v01_sysA", "lang": "fa", "section": "smos", "system": "sysA", "ref": "audio/v01_ref.mp3", "audio": "audio/v01_sysA.mp3"}
  ]
}
```
- `access`: `"open"` (anyone with the link) or `"token"` (invitation codes, created in the Sheet; see SETUP).
- `id` of each item must be unique; every listener rates every item of the languages they choose.
- `check`: optional, `"high"` (should be rated high) or `"low"` (should be rated low), used to screen inattentive listeners.

`tools/make_demo_study.py` builds the demo study and is a working example. `tools/make_pilot_study.py` built the `audio8-pilot` study from the private unseen-speaker test set (run it in Colab; it reads the evaluation outputs and writes `audio8-pilot.zip`). For the final study, change `SYSTEMS` to the models being compared.

## License
MIT. Audio in `studies/` keeps the license of its source. The Vazirmatn font in `assets/fonts/` is under the SIL Open Font License 1.1 (`assets/fonts/OFL.txt`).

---

### فارسی
mos-lab یک سامانه‌ی رایگان برای آزمون شنیداری گفتار ساختگی است (MOS برای طبیعی بودن و SMOS برای شباهت صدا). روی GitHub Pages اجرا می‌شود و پاسخ‌ها را در Google Sheet خود شما ذخیره می‌کند. راهنمای راه‌اندازی: [docs/SETUP.md](docs/SETUP.md).

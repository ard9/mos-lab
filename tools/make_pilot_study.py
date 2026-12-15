# ===== Build the mos-lab pilot study "audio8-pilot" from the unseen-speaker test set =====
# Colab: run as one cell (CPU is fine). Output: /content/audio8-pilot.zip -> send it in the chat.
import os, json, random, shutil, subprocess, zipfile
from pathlib import Path

TESTSET_REPO = "ArminRahimi/audio8-unseen-speaker-testset"
STUDY_ID = "audio8-pilot"
SYSTEMS = {"fa": ["ground_truth", "audio8_fa"],
           "ckb": ["ground_truth", "audio8_ckb_base", "audio8_ckb_from_fa"]}
N_SMOS_SPEAKERS = 6          # per language
SEED = 1234
OUT = Path(f"/content/{STUDY_ID}")
TS = os.environ.get("TS_DIR", "/content/testset")

if not os.environ.get("TS_DIR"):
    from huggingface_hub import login, snapshot_download
    login()
    TS = snapshot_download(TESTSET_REPO, repo_type="dataset", local_dir=TS)

shutil.rmtree(OUT, ignore_errors=True); (OUT / "audio").mkdir(parents=True)
rnd = random.Random(SEED)

def mp3(src, name, degrade=False):
    """Loudness-normalized mono 24 kHz MP3. degrade=True makes a clearly bad low anchor."""
    af = "loudnorm=I=-23:TP=-2:LRA=11"
    if degrade:
        af = "lowpass=f=700,aresample=8000,aresample=24000,acrusher=bits=6:mode=lin:mix=0.6," + af
    dst = OUT / "audio" / f"{name}.mp3"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-af", af, "-ac", "1", "-ar", "24000",
                    "-codec:a", "libmp3lame", "-q:a", "4", str(dst)], check=True)
    return f"audio/{name}.mp3"

def path(it, system):
    return f"{TS}/{it['target_audio']}" if system == "ground_truth" else f"{TS}/outputs/{system}/{it['id']}.wav"

items, training = [], {}
for lang, systems in SYSTEMS.items():
    data = [json.loads(l) for l in open(f"{TS}/{lang}.jsonl", encoding="utf-8")]
    data = [it for it in data if all(os.path.isfile(path(it, s)) for s in systems)]
    by_spk = {}
    for it in data: by_spk.setdefault(it["speaker"], []).append(it)
    spks = sorted(by_spk)
    if not spks: raise SystemExit(f"{lang}: no items with all outputs; run the evaluation notebook first")
    # one sentence per speaker for MOS (10 speakers -> 10 sentences), a spare one for training/anchors
    test_it = {s: rnd.choice(by_spk[s]) for s in spks}
    spare = [it for s in spks for it in by_spk[s] if it is not test_it[s]]
    rnd.shuffle(spare)
    # --- MOS
    for k, s in enumerate(spks):
        it = test_it[s]
        for system in systems:
            items.append(dict(id=f"{it['id']}__{system}", lang=lang, section="mos", system=system, sentence=it["id"],
                              audio=mp3(path(it, system), f"{it['id']}__{system}"),
                              **({"check": "high"} if system == "ground_truth" and k == 0 else {})))
    a = spare.pop()
    items.append(dict(id=f"{lang}_anchor_low", lang=lang, section="mos", system="anchor_low", check="low",
                      audio=mp3(path(a, "ground_truth"), f"{lang}_anchor_low", degrade=True)))
    # --- SMOS: reference voice of the speaker vs. each system
    smos_spk = rnd.sample(spks, min(N_SMOS_SPEAKERS, len(spks)))
    for s in smos_spk:
        it = test_it[s]
        ref = mp3(f"{TS}/{it['ref_audio']}", f"{it['speaker']}__ref")
        for system in systems:
            items.append(dict(id=f"{it['id']}__{system}__smos", lang=lang, section="smos", system=system, sentence=it["id"],
                              ref=ref, audio=f"audio/{it['id']}__{system}.mp3"))
    s1, s2 = smos_spk[0], smos_spk[1]                    # different-speaker pair = low check
    items.append(dict(id=f"{lang}_smos_anchor_low", lang=lang, section="smos", system="anchor_diff_speaker", check="low",
                      ref=f"audio/{test_it[s1]['speaker']}__ref.mp3", audio=f"audio/{test_it[s2]['id']}__ground_truth.mp3"))
    # --- training examples (clips not used in the test)
    t1, t2 = spare.pop(), spare.pop()
    training[lang] = {
        "mos": [dict(audio=mp3(path(t1, "ground_truth"), f"{lang}_train_real"), expected=5,
                     note={"en": "real recording", "fa": "ضبط واقعی", "ckb": "تۆماری ڕاستەقینە"}),
                dict(audio=mp3(path(t1, systems[1]), f"{lang}_train_tts"), expected=3,
                     note={"en": "synthetic speech, depends on quality", "fa": "گفتار ساختگی؛ بسته به کیفیت", "ckb": "قسەی دەستکرد"}),
                dict(audio=mp3(path(t2, "ground_truth"), f"{lang}_train_bad", degrade=True), expected=1,
                     note={"en": "heavily distorted", "fa": "به‌شدت خراب‌شده", "ckb": "زۆر تێکچوو"})],
        "smos": [dict(ref=mp3(f"{TS}/{t1['ref_audio']}", f"{lang}_train_ref"), audio=f"audio/{lang}_train_real.mp3", expected=5,
                      note={"en": "same speaker", "fa": "همان گوینده", "ckb": "هەمان قسەکەر"}),
                 dict(ref=f"audio/{lang}_train_ref.mp3", audio=mp3(path(t2, "ground_truth"), f"{lang}_train_other"), expected=1,
                      note={"en": "a different speaker", "fa": "گوینده‌ی دیگر", "ckb": "قسەکەرێکی تر"})],
    }
    n_mos = sum(1 for x in items if x["lang"] == lang and x["section"] == "mos")
    n_smos = sum(1 for x in items if x["lang"] == lang and x["section"] == "smos")
    print(f"{lang}: {len(spks)} speakers, MOS {n_mos} clips, SMOS {n_smos} pairs")

study = {
    "id": STUDY_ID,
    "title": {"en": "Persian and Kurdish TTS listening test (pilot)", "fa": "آزمون شنیداری گفتار ساختگی فارسی و کردی (آزمایشی)",
              "ckb": "تاقیکردنەوەی گوێگرتنی قسەی دەستکردی فارسی و کوردی (تاقیکاری)"},
    "description": {"en": "Pilot run: recordings from Mozilla Common Voice (CC0) and speech generated by Audio8 TTS models.",
                    "fa": "اجرای آزمایشی: صداها از Mozilla Common Voice و گفتار ساخته‌شده با مدل‌های Audio8 هستند.",
                    "ckb": "تاقیکاری: دەنگەکان لە Mozilla Common Voice و قسەی دروستکراو بە مۆدێلەکانی Audio8 ن."},
    "backend": "", "access": "open", "ask_name": True,
    "ui_languages": ["fa", "en", "ckb"], "test_languages": ["fa", "ckb"], "sections": ["mos", "smos"],
    "check_rule": {"high_fail_at_or_below": 2, "low_fail_at_or_above": 4},
    "training": training, "items": items,
}
(OUT / "study.json").write_text(json.dumps(study, ensure_ascii=False, indent=1), encoding="utf-8")
zp = Path(f"/content/{STUDY_ID}.zip")
with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as z:
    for f in sorted(OUT.rglob("*")):
        if f.is_file(): z.write(f, f.relative_to(OUT.parent))
print(f"\n{zp}: {zp.stat().st_size/1e6:.1f} MB, {len(items)} items")
if not os.environ.get("TS_DIR"):
    from google.colab import files; files.download(str(zp))

"""Create studies/demo: synthetic 'voice-like' tones so the whole test flow can be tried without real data.

Usage: python tools/make_demo_study.py   (needs numpy and ffmpeg)
"""
import json, subprocess, tempfile, wave
from pathlib import Path
import numpy as np

SR = 22050
OUT = Path(__file__).resolve().parents[1] / "studies" / "demo"
rng = np.random.default_rng(1234)


def voice(f0, dur=3.0, harmonics=12, noise=0.0, buzz=1.0, lowpass=None, clip=None, seed=0):
    r = np.random.default_rng(seed)
    t = np.arange(int(SR * dur)) / SR
    f = f0 * (1 + 0.04 * np.sin(2 * np.pi * 0.7 * t) + 0.01 * np.sin(2 * np.pi * 5.5 * t))   # intonation + vibrato
    phase = 2 * np.pi * np.cumsum(f) / SR
    x = sum((1.0 / k ** (1.6 / buzz)) * np.sin(k * phase) for k in range(1, harmonics + 1))
    syll = 0.5 * (1 - np.cos(2 * np.pi * 4.0 * t))                                             # ~4 syllables per second
    env = np.clip(syll ** 0.6, 0, 1) * np.minimum(1, np.minimum(t, dur - t) / 0.05)
    x = x * env + noise * r.standard_normal(len(t))
    if lowpass:
        k = int(SR / lowpass); x = np.convolve(x, np.ones(k) / k, mode="same")
    x = x / (np.abs(x).max() + 1e-9) * 0.8
    if clip:
        x = np.clip(x * 3, -clip, clip) / clip * 0.8
    return x.astype(np.float32)


def save_mp3(x, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        with wave.open(tmp.name, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((x * 32767).astype("<i2").tobytes())
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp.name, "-codec:a", "libmp3lame", "-q:a", "6", str(path)], check=True)


SYSTEMS = {   # name -> generator settings (stand-ins for real TTS systems)
    "ground_truth": dict(noise=0.01),
    "system_a": dict(noise=0.03, buzz=1.4),
    "system_b": dict(noise=0.12, buzz=2.2, lowpass=3000),
}
items, training = [], {}
speakers = {"fa": [(210, "f"), (115, "m")], "ckb": [(225, "f"), (105, "m")]}
for lang, spk in speakers.items():
    for s in range(1, 4):                                   # 3 "sentences" per language
        f0 = spk[s % 2][0] * (1 + 0.03 * s)
        for sysname, kw in SYSTEMS.items():
            rel = f"audio/{lang}_s{s}_{sysname}.mp3"
            save_mp3(voice(f0, dur=2.5 + 0.4 * s, seed=s, **kw), OUT / rel)
            items.append(dict(id=f"{lang}_s{s}_{sysname}", lang=lang, section="mos", system=sysname, sentence=f"{lang}_s{s}", audio=rel))
    # hidden quality checks
    rel = f"audio/{lang}_check_low.mp3"
    save_mp3(voice(spk[0][0], dur=3, noise=0.5, lowpass=900, clip=0.2, seed=99), OUT / rel)
    items.append(dict(id=f"{lang}_check_low", lang=lang, section="mos", system="anchor_low", check="low", audio=rel))
    items[-4]["check"] = "high"                              # one ground-truth item doubles as a high check
    # SMOS: reference voice vs. system output
    for s, (f0, g) in enumerate(spk, 1):
        ref = f"audio/{lang}_ref{s}.mp3"
        save_mp3(voice(f0, dur=3, noise=0.01, seed=50 + s), OUT / ref)
        for sysname, df0 in [("ground_truth", 1.0), ("system_a", 1.04), ("system_b", 1.6)]:
            rel = f"audio/{lang}_smos{s}_{sysname}.mp3"
            save_mp3(voice(f0 * df0, dur=2.6, seed=60 + s, **SYSTEMS[sysname]), OUT / rel)
            items.append(dict(id=f"{lang}_smos{s}_{sysname}", lang=lang, section="smos", system=sysname, ref=ref, audio=rel))
    # training examples
    tr_good = f"audio/{lang}_train_good.mp3"; save_mp3(voice(spk[1][0], dur=2.5, noise=0.01, seed=7), OUT / tr_good)
    tr_mid = f"audio/{lang}_train_mid.mp3"; save_mp3(voice(spk[1][0], dur=2.5, noise=0.12, buzz=2.2, lowpass=3000, seed=7), OUT / tr_mid)
    tr_bad = f"audio/{lang}_train_bad.mp3"; save_mp3(voice(spk[1][0], dur=2.5, noise=0.5, lowpass=900, clip=0.2, seed=7), OUT / tr_bad)
    training[lang] = {
        "mos": [dict(audio=tr_good, expected=5), dict(audio=tr_mid, expected=3), dict(audio=tr_bad, expected=1)],
        "smos": [dict(ref=f"audio/{lang}_ref1.mp3", audio=f"audio/{lang}_smos1_ground_truth.mp3", expected=5),
                 dict(ref=f"audio/{lang}_ref1.mp3", audio=f"audio/{lang}_smos1_system_b.mp3", expected=1)],
    }

study = {
    "id": "demo",
    "title": {"en": "mos-lab demo", "fa": "نمونه‌ی آزمایشی mos-lab", "ckb": "نموونەی تاقیکاری mos-lab"},
    "description": {"en": "Demo study with synthetic tones instead of speech, to try the test flow.",
                    "fa": "این یک آزمون نمایشی است و به‌جای گفتار، صداهای ساختگی دارد تا روند آزمون را امتحان کنید.",
                    "ckb": "ئەمە تاقیکردنەوەیەکی نمایشییە و لەجیاتی قسە، دەنگی دەستکرد تێدایە."},
    "backend": "",
    "access": "open",
    "ask_name": True,
    "ui_languages": ["fa", "en", "ckb"],
    "test_languages": ["fa", "ckb"],
    "sections": ["mos", "smos"],
    "check_rule": {"high_fail_at_or_below": 2, "low_fail_at_or_above": 4},
    "training": training,
    "items": items,
}
(OUT / "study.json").write_text(json.dumps(study, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"wrote {OUT / 'study.json'} with {len(items)} items")

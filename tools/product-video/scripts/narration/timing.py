"""Write tmp/<lang>-timing.json: real speech end of every line, found in tmp/<lang>.wav. Run after voice.py."""
import json
import wave
from pathlib import Path

import numpy as np

lines = json.loads(Path("scripts/narration/script.json").read_text(encoding="utf-8"))
for lang in ("ru", "de"):
    with wave.open(f"tmp/{lang}.wav") as wav:
        rate = wav.getframerate()
        track = np.abs(np.frombuffer(wav.readframes(wav.getnframes()), dtype="<i2"))
    out = []
    for start, end, *_ in lines:
        part = track[round(start * rate):round(end * rate)]
        active = np.flatnonzero(part > 400)
        out.append([start, round(start + (active[-1] / rate if len(active) else end - start), 2)])
    Path(f"tmp/{lang}-timing.json").write_text(json.dumps(out), encoding="utf-8")
    print(lang, out)


# Feature list line: place each pill on its word. Onsets are proportional to syllables inside the measured speech.
import re
FEATURES = 19
for lang in ("ru", "de"):
    with wave.open(f"tmp/{lang}.wav") as wav:
        rate = wav.getframerate()
        track = np.abs(np.frombuffer(wav.readframes(wav.getnframes()), dtype="<i2"))
    start, end, ru, de, *_ = lines[FEATURES]
    part = track[round(start * rate):round(end * rate)]
    active = np.flatnonzero(part > 400)
    a, b = start + active[0] / rate, start + active[-1] / rate
    words = [w.strip(" .,") for w in (ru if lang == "ru" else de).split(",")]
    count = (lambda w: len(re.findall(r"[аеёиоуыэюя]", w.lower()))) if lang == "ru" else (lambda w: len(re.findall(r"[aeiouyäöü]+", w.lower())))
    weights = [max(1, count(w)) for w in words]
    onsets, acc = [], 0
    for w in weights:
        onsets.append(round(a + (b - a) * acc / sum(weights) - .05, 2))
        acc += w
    Path(f"public/{lang}-pills.json").write_text(json.dumps(onsets), encoding="utf-8")
    print(lang, "pills", onsets)

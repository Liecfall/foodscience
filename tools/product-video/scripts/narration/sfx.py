"""Interface sound effects at the cue times in timeline.json: soft marimba pops on the C-major pentatonic,
paper-light ticks, key clicks, whooshes on scene changes and a bell for reveals. Run from tools/product-video."""
import json
from pathlib import Path
import wave
import numpy as np

sr = 48000
timeline = json.loads(Path("scripts/narration/timeline.json").read_text(encoding="utf-8"))
rng = np.random.default_rng(11)
mid = lambda m: 440 * 2 ** ((m - 69) / 12)
PENTA = [72, 74, 76, 79, 81, 79, 76, 74]  # C5 D5 E5 G5 A5 ...


def tone(freq, dur, decay, partials=((1, 1.0),)):
    t = np.arange(round(dur * sr)) / sr
    env = np.minimum(1, t / .003) * np.exp(-t / decay)
    return sum(a * np.sin(2 * np.pi * freq * k * t) for k, a in partials) * env


def lowpass(x, a):
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc)
        y[i] = acc
    return y


def pop(n):
    m = PENTA[n % len(PENTA)]
    t = np.arange(round(.35 * sr)) / sr
    glide = 1 + .06 * np.exp(-t * 60)
    phase = 2 * np.pi * np.cumsum(mid(m) * glide) / sr
    return (np.sin(phase) + .25 * np.sin(2 * phase)) * np.exp(-t / .07) * .22, .5 + .25 * np.sin(n * 1.9)


def tick(n):
    return tone(2100, .04, .008) * .07, .5


def key(n):
    c = lowpass(rng.standard_normal(round(.03 * sr)), .35) * np.exp(-np.arange(round(.03 * sr)) / sr / .006)
    return (c * .28 + tone(260, .03, .012) * .09), .5


def whoosh(n):
    dur = .75
    t = np.arange(round(dur * sr)) / sr
    noise = rng.standard_normal(len(t))
    out = lowpass(noise, .11) - lowpass(noise, .015)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return out * env * .55, .5


def chime(n):
    t = np.arange(round(1.6 * sr)) / sr
    out = np.zeros_like(t)
    for delay, m, gain in [(0, 84, 1.0), (.09, 88, .8), (.18, 91, .6)]:
        s = np.where(t >= delay, np.exp(-(t - delay) / .45), 0)
        tt = np.maximum(0, t - delay)
        out += gain * s * (np.sin(2 * np.pi * mid(m) * tt) + .3 * np.sin(2 * np.pi * mid(m) * 2.76 * tt) * np.exp(-tt * 6))
    return out * .05, .5


KINDS = {"pop": pop, "tick": tick, "key": key, "whoosh": whoosh, "chime": chime}
for lang in ("ru", "de"):
    track = np.zeros((75 * sr, 2))
    # The pills of the finale follow the spoken list (timing.py), so their pops differ per language.
    cues = timeline["sfx"] + [[t, "pop", .8] for t in json.loads(Path(f"public/{lang}-pills.json").read_text())]
    counts = {k: 0 for k in KINDS}
    for start, kind, gain in sorted(cues):
        sound, pan = KINDS[kind](counts[kind])
        counts[kind] += 1
        i = round(max(0, start) * sr)
        n = min(len(sound), len(track) - i)
        track[i:i + n] += sound[:n, None] * np.array([1 - pan * .6, .4 + pan * .6]) * gain
    track /= max(1.0, np.abs(track).max() / .9)
    with wave.open(f"tmp/sfx-{lang}.wav", "wb") as out:
        out.setparams((2, 2, sr, 0, "NONE", "NONE"))
        out.writeframes((track * 32767).astype("<i2").tobytes())
    print("sfx", lang, counts)

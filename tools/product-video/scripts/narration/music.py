"""Original 100 bpm score for the MELORA film: warm pad, round bass, kalimba-like plucks, a soft kick and shaker.
Pure numpy, no samples. The arrangement follows the scene starts in timeline.json. Run from tools/product-video."""
import json
from pathlib import Path
import wave
import numpy as np

sr = 48000
BPM = 100
beat = 60 / BPM
total = 75
timeline = json.loads(Path("scripts/narration/timeline.json").read_text(encoding="utf-8"))
scenes = timeline["scenes"]
song = np.zeros((total * sr, 2))
rng = np.random.default_rng(7)
mid = lambda m: 440 * 2 ** ((m - 69) / 12)

# I - V - vi - IV with colour tones: Cmaj7, G6, Am7, Fmaj7
CHORDS = [
    dict(bass=36, pad=[52, 59, 64, 67], arp=[60, 64, 67, 71]),
    dict(bass=43, pad=[50, 59, 62, 64], arp=[59, 62, 64, 67]),
    dict(bass=45, pad=[52, 60, 64, 67], arp=[60, 64, 67, 72]),
    dict(bass=41, pad=[48, 57, 64, 65], arp=[57, 60, 64, 69]),
]
# Intensity by time: pad and plucks are always there, groove comes in with the first question.
def level(t):
    if t < scenes[1]: return 0  # the question: sparse
    if t < scenes[2]: return 1  # MELORA: bass and plucks
    if t < scenes[7]: return 2  # questions: full groove
    return 3                    # finale


def put(start, sound, pan=.5, gain=1.0):
    i = round(start * sr)
    if i >= len(song): return
    n = min(len(sound), len(song) - i)
    song[i:i + n] += sound[:n, None] * np.array([1 - pan, pan]) * gain


def tone(freq, dur, attack, decay, partials=((1, 1.0),), fall=None):
    t = np.arange(round(dur * sr)) / sr
    env = np.minimum(1, t / attack) * np.exp(-t / decay)
    out = sum(a * np.sin(2 * np.pi * freq * k * t) for k, a in partials)
    return out * env


def pluck(m):
    s = tone(mid(m), 1.4, .004, .28, ((1, 1.0), (2, .22), (3.99, .12)))
    return s * .13


def pad(chord, dur):
    t = np.arange(round(dur * sr)) / sr
    env = np.minimum(1, t / .9) * np.minimum(1, (dur - t) / .9)
    out = np.zeros_like(t)
    for k, m in enumerate(chord["pad"]):
        for d in (-.07, .07):
            out += np.sin(2 * np.pi * mid(m + d / 12 * 12 * .01) * t + k) * .35
    return out * env * .05


def bass(m, dur):
    s = tone(mid(m), dur, .01, dur * .55, ((1, 1.0), (2, .18)))
    return s * .26


def kick():
    t = np.arange(round(.32 * sr)) / sr
    f = 48 + 90 * np.exp(-t * 28)
    phase = 2 * np.pi * np.cumsum(f) / sr
    return np.sin(phase) * np.exp(-t * 11) * .38


def shaker():
    n = rng.standard_normal(round(.09 * sr))
    n = np.diff(n, prepend=0)  # crude high-pass
    t = np.arange(len(n)) / sr
    return n * np.exp(-t * 55) * .035


bars = int(np.ceil(total / (beat * 4)))
pattern = [0, 2, 1, 3, 2, 1, 3, 2]
for bar in range(bars):
    t0 = bar * beat * 4
    chord = CHORDS[bar % 4]
    lv = level(t0)
    put(t0, pad(chord, beat * 4 + .4), .5)
    if lv >= 1:
        put(t0, bass(chord["bass"], beat * 1.9), .5)
        if lv >= 2: put(t0 + beat * 2.5, bass(chord["bass"], beat * 1.2), .5, .8)
    for k in range(8):
        step = pattern[k]
        pan = .3 + .4 * ((k * 3) % 5) / 4
        if lv == 0 and k % 4: continue
        put(t0 + k * beat / 2, pluck(chord["arp"][step] + (12 if k % 4 == 3 else 0)), pan, 1.0 if lv else .7)
    if lv >= 2:
        for b in (0, 2): put(t0 + b * beat, kick(), .5)
        for k in range(8): put(t0 + k * beat / 2 + beat / 4, shaker(), .35 + .3 * (k % 2), 1.0)

# Finale: sustained tonic chord that rings out under the lockup
put(scenes[7] + 6.2, pad(dict(pad=[48, 55, 64, 71]), 3.6), .5, 1.6)
fade = round(2.2 * sr)
song[-fade:] *= np.linspace(1, 0, fade)[:, None]
for delay, gain in [(.375, .16), (.75, .09)]:
    shift = int(sr * delay)
    song[shift:] += gain * song[:-shift, ::-1]
song /= max(1e-9, np.abs(song).max()) / .8
Path("tmp").mkdir(exist_ok=True)
with wave.open("tmp/score.wav", "wb") as out:
    out.setparams((2, 2, sr, 0, "NONE", "NONE"))
    out.writeframes((song * 32767).astype("<i2").tobytes())
print("score", song.shape)

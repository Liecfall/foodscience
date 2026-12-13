"""Original 80 bpm score. Soft electric keys with a stereo delay, no samples."""
from pathlib import Path
import wave
import numpy as np

sr = 48000
song = np.zeros((75 * sr, 2))
chords = [
    (38, 57, 61, 64, 66), (35, 54, 57, 62, 64),
    (31, 55, 59, 62, 66), (33, 52, 59, 61, 64),
]
melody = (4, 3, 2, 1, 3, 4, 2, 3)


def note(start, pitch, strength, decay, pan):
    i = round(start * sr)
    t = np.arange(min(round(sr * 4.8), len(song) - i)) / sr
    phase = 2 * np.pi * 440 * 2 ** ((pitch - 69) / 12) * t
    env = (1 - np.exp(-t * 65)) * np.exp(-t / decay)
    sound = np.sin(phase + .36 * np.sin(phase * 2.003) * np.exp(-t * 6))
    sound += .27 * np.sin(phase * 1.002) + .11 * np.sin(phase * 3.005) * np.exp(-t * 3)
    song[i:i+len(t)] += (strength * env * sound)[:, None] * np.array([1-pan, pan])


for bar in range(25):
    c = chords[bar % 4]
    beat = bar * 3
    note(beat, c[0], .046, 1.09, .5)
    for k in range(1, 5):
        note(beat + .042 * k, c[k], .021, 1.33, .24 + k * .11)
    if bar % 4 != 3 and bar < 24:
        note(beat + 1.125, c[melody[bar % 8]] + 12, .016, .53, .61)
        note(beat + 2.25, c[melody[(bar+1) % 8]] + 12, .011, .44, .36)
    if 3 < bar < 21:
        note(beat + 1.875, c[0] + 12, .022, .43, .48)

for delay, gain in [(.375, .18), (.75, .11), (1.125, .07)]:
    shift = int(sr * delay)
    song[shift:] += gain * song[:-shift, ::-1]
song[-sr*2:] *= np.linspace(1, 0, sr*2)[:, None]
Path("tmp").mkdir(exist_ok=True)
with wave.open("tmp/score.wav", "wb") as out:
    out.setparams((2, 2, sr, 0, "NONE", "NONE"))
    out.writeframes((song * 32767).astype("<i2").tobytes())

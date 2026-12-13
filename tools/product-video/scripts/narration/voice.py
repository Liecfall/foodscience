"""Synthesize short, independently timed lines. Run from tools/product-video."""
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import urllib.request
import wave

import numpy as np
from piper_tts import PiperVoice
from piper_tts.config import SynthesisConfig

CACHE = Path(os.environ.get("MELORA_VOICES", Path(os.environ.get("LOCALAPPDATA", Path.home())) / "melora-video"))
MODELS = {
    "ru": ("ru/ru_RU/denis/medium/ru_RU-denis-medium",
           "879bc365cb14d1380e3f5ed6044162ccf54c99f6161871569b7f830aec3ce841",
           "5891b94580ae739a8cdc5d17591db6800333f85164d13599aca893883d99b9eb"),
    "de": ("de/de_DE/thorsten/high/de_DE-thorsten-high",
           "9df1c43c61149ef9b39e618e2b861fbe41e1fcea9390b2dac62e8761573ea4f1",
           "6de734444e4c3f9e33b7ebe2746dbc19b71e85f613e79c65acf623200b99a76a"),
}
RATE = 48000


def load_voice(lang):
    model, *checks = MODELS[lang]
    CACHE.mkdir(parents=True, exist_ok=True)
    for ext, digest in zip((".onnx", ".onnx.json"), checks):
        dest = CACHE / (Path(model).name + ext)
        if not dest.exists():
            urllib.request.urlretrieve("https://huggingface.co/rhasspy/piper-voices/resolve/main/" + model + ext, dest)
        if hashlib.sha256(dest.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Unexpected model checksum: {dest}")
    return PiperVoice.load(str(CACHE / (Path(model).name + ".onnx")))


def narrate(lang):
    voice = load_voice(lang)
    lines = json.loads(Path("scripts/narration/script.json").read_text(encoding="utf-8"))
    track = np.zeros(RATE * 75, dtype=np.float32)
    phonemes = []
    for index, (start, end, ru, de) in enumerate(lines):
        text = ru.replace("MELORA", "Мелора") if lang == "ru" else de.replace("MELORA", "[[meːlˈoːrɑː]]")
        if lang == "de" and de.startswith("MELORA."):
            text = de.replace("MELORA.", "Melora.", 1)
        phonemes.append([text, ["".join(sentence) for sentence in voice.phonemize(text)]])
        buf = io.BytesIO()
        with wave.open(buf, "wb") as wav:
            voice.synthesize_wav(text, wav, SynthesisConfig(length_scale=1.06 if lang == "ru" else 1.16, noise_scale=0.42, noise_w_scale=0.28))
        with wave.open(io.BytesIO(buf.getvalue()), "rb") as wav:
            raw = np.frombuffer(wav.readframes(wav.getnframes()), dtype="<i2")
            sr = wav.getframerate()
        active = np.flatnonzero(np.abs(raw) > 160)
        raw = raw[max(0, active[0] - int(sr * .055)):active[-1] + int(sr * .12)]
        speed = max(1, len(raw) / sr / (end - start - .04))
        if speed > 1.18:
            raise ValueError(f"{lang} line {index}: shorten text ({speed:.2f}x)")
        processed = subprocess.check_output(["ffmpeg", "-v", "error", "-f", "s16le", "-ar", str(sr),
            "-i", "pipe:0", "-af", f"highpass=f=70,atempo={speed},loudnorm=I=-17:TP=-2:LRA=7",
            "-ar", str(RATE), "-f", "f32le", "pipe:1"], input=raw.tobytes())
        line = np.frombuffer(processed, dtype="<f4")
        a = round(start * RATE)
        if a + len(line) > round(end * RATE):
            raise ValueError(f"Line {index} overruns its slot")
        track[a:a + len(line)] = line
        print(lang, index, round(len(line) / RATE, 2), round(speed, 2), flush=True)
    Path(f"tmp/{lang}-phonemes.json").write_text(json.dumps(phonemes, ensure_ascii=False), encoding="utf-8")
    with wave.open(f"tmp/{lang}.wav", "wb") as wav:
        wav.setparams((1, 2, RATE, 0, "NONE", "NONE"))
        wav.writeframes((track.clip(-1, 1) * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    Path("tmp").mkdir(exist_ok=True)
    for language in sys.argv[1:] or MODELS:
        narrate(language)

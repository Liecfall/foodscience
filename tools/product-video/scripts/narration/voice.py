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
# Voice catalogue. Every entry: language, model path in rhasspy/piper-voices, SHA-256 of .onnx and .onnx.json,
# optional speaker, and a length_scale (speech tempo; larger is slower).
VOICES = {
    "ru-denis": ("ru", "ru/ru_RU/denis/medium/ru_RU-denis-medium",
                 "879bc365cb14d1380e3f5ed6044162ccf54c99f6161871569b7f830aec3ce841",
                 "5891b94580ae739a8cdc5d17591db6800333f85164d13599aca893883d99b9eb", None, 1.06),
    "ru-irina": ("ru", "ru/ru_RU/irina/medium/ru_RU-irina-medium",
                 "4b728cb782e535c3042df35a7f29c08a720e72ceb3ad681d5bc786db4011fadd",
                 "f525573fbc96f2f8c07cb4a1299496bd1aee3b807c81a27f408a6a282310491f", None, 1.06),
    "ru-ruslan": ("ru", "ru/ru_RU/ruslan/medium/ru_RU-ruslan-medium",
                  "0e1ca670683224328d07a6b28d45295dd00de18f50d4b94b62882b8e39681ffa",
                  "430d08ebafe33b6d187a7d7918517b9ab410534230d426db94452b32ebb13de1", None, 1.06),
    "ru-dmitri": ("ru", "ru/ru_RU/dmitri/medium/ru_RU-dmitri-medium",
                  "9ed9941bac7373f2ec1be36627e0e71a349a59ca5522d4363fd50701db05193a",
                  "c3741c9c1558fc38e902fd80d39155c32a7d019d7d17e3a43eac66b7bd3fbe09", None, 1.06),
    "de-thorsten": ("de", "de/de_DE/thorsten/high/de_DE-thorsten-high",
                    "9df1c43c61149ef9b39e618e2b861fbe41e1fcea9390b2dac62e8761573ea4f1",
                    "6de734444e4c3f9e33b7ebe2746dbc19b71e85f613e79c65acf623200b99a76a", None, 1.16),
    "de-thorsten-neutral": ("de", "de/de_DE/thorsten_emotional/medium/de_DE-thorsten_emotional-medium",
                            "ac8452dff937ed5f796618f1752f808c725af386962248ad1f15413a4ffb09fc",
                            "2f5517a5f92c5b6493851a75179cab8ecd3dd8b20e691a4f7fddfe7299fff9ac", 4, 1.1),
    "de-thorsten-amused": ("de", "de/de_DE/thorsten_emotional/medium/de_DE-thorsten_emotional-medium",
                           "ac8452dff937ed5f796618f1752f808c725af386962248ad1f15413a4ffb09fc",
                           "2f5517a5f92c5b6493851a75179cab8ecd3dd8b20e691a4f7fddfe7299fff9ac", 0, 1.1),
}
DEFAULT = {"ru": os.environ.get("MELORA_VOICE_RU", "ru-ruslan"), "de": os.environ.get("MELORA_VOICE_DE", "de-thorsten")}
RATE = 48000


def load_voice(key):
    _, model, *checks, _speaker, _scale = VOICES[key]
    CACHE.mkdir(parents=True, exist_ok=True)
    for ext, digest in zip((".onnx", ".onnx.json"), checks):
        dest = CACHE / (Path(model).name + ext)
        if not dest.exists():
            urllib.request.urlretrieve("https://huggingface.co/rhasspy/piper-voices/resolve/main/" + model + ext, dest)
        if hashlib.sha256(dest.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Unexpected model checksum: {dest}")
    return PiperVoice.load(str(CACHE / (Path(model).name + ".onnx")))


def narrate(lang, key=None):
    key = key or DEFAULT[lang]
    _, _, _, _, speaker, scale = VOICES[key]
    voice = load_voice(key)
    lines = json.loads(Path("scripts/narration/script.json").read_text(encoding="utf-8"))
    track = np.zeros(RATE * 75, dtype=np.float32)
    phonemes = []
    for index, (start, end, ru, de, *extra) in enumerate(lines):
        stretch = extra[0].get(lang, 1) if extra else 1
        text = ru.replace("MELORA Lab", "Мелора Лэб").replace("MELORA", "Мелора").replace("E330", "Э триста тридцать") if lang == "ru" else de.replace("MELORA", "[[meːlˈoːrɑː]]").replace("E330", "E dreihundertdreißig")
        if lang == "de" and de.startswith("MELORA."):
            text = de.replace("MELORA.", "Melora.", 1)
        phonemes.append([text, ["".join(sentence) for sentence in voice.phonemize(text)]])
        buf = io.BytesIO()
        with wave.open(buf, "wb") as wav:
            voice.synthesize_wav(text, wav, SynthesisConfig(length_scale=scale * stretch, noise_scale=0.42, noise_w_scale=0.28, speaker_id=speaker))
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
    for arg in sys.argv[1:] or ["ru", "de"]:
        # "ru", "de" use the default voice; "ru-irina" etc. pick one from VOICES.
        narrate(VOICES[arg][0] if arg in VOICES else arg, arg if arg in VOICES else None)

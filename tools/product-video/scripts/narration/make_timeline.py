"""Write timeline.json: scene starts, named beats (read by src/Overview.jsx) and the effect cues (read by sfx.py).
Beats are tuned against the spoken lines in script.json. Run from tools/product-video after editing."""
import json
from pathlib import Path

scenes = [0, 7.0, 15.0, 25.9, 35.0, 45.2, 55.6, 65.0, 75.0]
beats = {
    "plate": 0.1, "item1": 0.55, "item2": 0.85, "item3": 1.15, "item4": 1.45, "item5": 1.75, "qmarks": 2.3,
    "label": 3.8, "chip1": 4.7, "chip2": 5.9,
    "logo": 7.35, "word": 7.85, "tagline": 8.9, "ring": 9.2, "search": 11.0, "typing": 11.6, "result": 13.2,
    "apple": 15.4, "donut": 18.4, "kcal": 18.5, "macro1": 22.4, "macro2": 23.0, "macro3": 23.5,
    "stage": 26.4, "slide0": 29.4, "slide1": 32.3, "final": 32.4,
    "cards": 35.5, "row1": 39.1, "row2": 39.9, "row3": 40.5, "row4": 41.0, "diff": 43.2,
    "bowl": 45.7, "ing1": 49.3, "ing2": 50.3, "ing3": 51.1, "total": 52.5,
    "label2": 56.3, "mark": 58.0, "zoom": 59.5, "badge": 60.5, "plain": 62.7,
    "pill1": 66.0, "lockup": 71.6,  # pill beats per language come from timing.py (public/<lang>-pills.json)
}
sfx = []


def add(name, kind, gain=1.0, dt=0.0):
    sfx.append([round(beats[name] + dt, 3), kind, gain])


add("plate", "whoosh", .6)
for n in ("item1", "item2", "item3", "item4", "item5"): add(n, "pop")
add("qmarks", "chime", .7); add("label", "whoosh", .7); add("chip1", "pop"); add("chip2", "pop")
for s in scenes[1:-1]: sfx.append([s - 0.45, "whoosh", .9])
add("logo", "chime"); add("word", "pop", .8)
for k in range(10): add("ring", "pop", .45, k * .12)
add("search", "pop", .9)
for k in range(6): add("typing", "key", .6, k * .19)
add("result", "chime", .9)
add("apple", "pop")
for k in range(10): add("kcal", "tick", .5, k * .2)
for n in ("macro1", "macro2", "macro3"): add(n, "pop", .7)
add("stage", "pop", .9)
for k in range(12): add("slide0", "tick", .45, k * .24)
add("final", "chime", .9)
add("cards", "pop", .9); add("cards", "pop", .9, .3)
for n in ("row1", "row2", "row3", "row4"): add(n, "pop", .6)
add("diff", "chime", .9)
add("bowl", "pop", .9)
for n in ("ing1", "ing2", "ing3"): add(n, "pop", .9)
for k in range(9): add("total", "tick", .45, k * .2)
add("total", "chime", 1.0, 1.9)
add("label2", "pop", .8); add("mark", "whoosh", .5); add("zoom", "pop", .9); add("badge", "chime", .8); add("plain", "pop", .7)
add("lockup", "chime")
sfx.sort()
Path("scripts/narration/timeline.json").write_text(json.dumps({"scenes": scenes, "beats": beats, "sfx": sfx}, indent=1), encoding="utf-8")
print(len(sfx), "cues")

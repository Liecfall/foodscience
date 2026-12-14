"""Build the MELORA icon subset from the vendored Bootstrap Icons (MIT).

Optional asset generation only. Run with Python + fonttools[woff] after
introducing new bi-* classes. The application needs no build step.
"""
import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
folder = root / "assets/vendor/bootstrap-icons/font"
css = (folder / "bootstrap-icons.min.css").read_text(encoding="utf-8")
sources = [root / "index.html", *root.glob("*.js"), *(root / "science").rglob("*.js")]
classes = {name for path in sources for name in re.findall(r"\bbi-[a-z0-9-]+", path.read_text("utf-8"))}
rules = re.findall(r'\.(bi-[a-z0-9-]+)::before\{content:"\\([0-9a-f]+)"\}', css)
icons = {name: code for name, code in rules if name in classes}
if classes - icons.keys():
    raise ValueError(f"Unknown Bootstrap icons: {classes - icons.keys()}")

font = TTFont(folder / "fonts/bootstrap-icons.woff2", recalcTimestamp=False)
builder = subset.Subsetter()
# style.css also uses the right arrow directly on .open-label.
builder.populate(unicodes={int(code, 16) for code in icons.values()} | {0xF138})
builder.subset(font)
font.save(folder / "fonts/melora-icons.woff2")

header = css[:css.index(".bi-123::before")]
header = re.sub(r"src:url\(.*?}", 'src:url("fonts/melora-icons.woff2") format("woff2")}', header)
lines = [header.replace("font-display:block", "font-display:swap")]
lines.extend(f'.{name}::before{{content:"\\{code}"}}' for name, code in icons.items())
(folder / "melora-icons.css").write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")

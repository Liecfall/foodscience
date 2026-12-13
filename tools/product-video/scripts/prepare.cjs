const fs = require("node:fs");
const lines = require("./narration/script.json");
const assets = "../../assets";
const output = assets + "/video";
for (const dir of ["public", "tmp", output])
  fs.mkdirSync(dir, { recursive: true });
for (const file of [
  "meloralab-logo.png",
  "meloralab-watercolor/hero-produce.png",
  "melora-soft-vector/products/apple.svg",
]) {
  fs.copyFileSync(assets + "/" + file, "public/" + file.split("/").pop());
}
const time = (s) => new Date(Math.round(s * 1000)).toISOString().slice(11, 23);
function wrap(line) {
  if (line.length <= 40) return line;
  const breaks = Array.from(line.matchAll(/ /g), (m) => m.index);
  const mid = breaks.sort(
    (a, b) => Math.abs(a - line.length / 2) - Math.abs(b - line.length / 2),
  )[0];
  return line.slice(0, mid) + "\n" + line.slice(mid + 1);
}
for (const lang of ["ru", "de"]) {
  const cues = lines.map(
    ([start, end, ru, de]) =>
      time(start) + " --> " + time(end) + "\n" + wrap(lang === "ru" ? ru : de),
  );
  fs.writeFileSync(
    output + "/subtitles-" + lang + ".vtt",
    "WEBVTT\n\n" + cues.join("\n\n") + "\n",
  );
}

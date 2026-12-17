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
  "meloralab-favicon.svg",
]) {
  fs.copyFileSync(assets + "/" + file, "public/" + file.split("/").pop());
}
// Brand illustrations used by the film (assets/melora-soft-vector/products).
fs.mkdirSync("public/food", { recursive: true });
for (const name of [
  "apple", "banana", "egg", "bread", "tomato", "olive_oil", "lemon", "oats", "milk", "honey",
  "avocado", "broccoli", "carrot", "cheese_gouda", "salmon", "strawberry", "orange", "butter",
  "mushrooms", "pizza", "potato", "yogurt", "almonds", "cucumber", "spinach", "chicken",
])
  fs.copyFileSync(
    assets + "/melora-soft-vector/products/" + name + ".svg",
    "public/food/" + name + ".svg",
  );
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
  // Cues end shortly after the voice stops (tmp/<lang>-timing.json from narration/timing.py).
  const spoken = fs.existsSync("tmp/" + lang + "-timing.json")
    ? JSON.parse(fs.readFileSync("tmp/" + lang + "-timing.json", "utf8"))
    : [];
  const cues = lines.map(
    ([start, end, ru, de], i) =>
      time(start) +
      " --> " +
      time(spoken[i] ? Math.min(end, spoken[i][1] + 0.4) : end) +
      "\n" +
      wrap(lang === "ru" ? ru : de),
  );
  fs.writeFileSync(
    output + "/subtitles-" + lang + ".vtt",
    "WEBVTT\n\n" + cues.join("\n\n") + "\n",
  );
}

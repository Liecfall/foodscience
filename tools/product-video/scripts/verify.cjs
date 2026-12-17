const assert = require("node:assert/strict");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const crypto = require("node:crypto");
const lines = require("./narration/script.json");
const base = "../../assets/video/";
function probe(path) {
  return JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_streams",
      "-show_format",
      "-of",
      "json",
      path,
    ]),
  );
}
const poster = probe(base + "melora-poster.webp").streams[0];
assert.deepEqual(
  [poster.codec_name, poster.width, poster.height],
  ["webp", 1920, 1080],
);
const stamp = (value) =>
  new Date(Math.round(value * 1000)).toISOString().slice(11, 23);
const reports = [];
for (const lang of ["ru", "de"]) {
  const name = "melora-intro-" + lang + ".mp4",
    file = base + name;
  const { streams, format } = probe(file);
  assert.equal(streams.length, 2);
  const [v, a] = streams;
  assert.deepEqual(
    [
      v.codec_name,
      v.width,
      v.height,
      v.pix_fmt,
      v.avg_frame_rate,
      Number(v.nb_frames),
    ],
    ["h264", 1920, 1080, "yuv420p", "30/1", 2250],
  );
  assert.deepEqual(
    [a.codec_name, a.channels, a.sample_rate],
    ["aac", 2, "48000"],
  );
  for (const stream of [format, v, a])
    assert.ok(Math.abs(Number(stream.duration) - 75) < 0.05);
  const data = fs.readFileSync(file);
  assert.ok(data.length <= 15000000);
  assert.ok(
    data.indexOf("moov") > 0 && data.indexOf("moov") < data.indexOf("mdat"),
  );
  const cues = fs
    .readFileSync(base + "subtitles-" + lang + ".vtt", "utf8")
    .replaceAll("\r", "")
    .trim()
    .split("\n\n");
  assert.equal(cues.shift(), "WEBVTT");
  assert.equal(cues.length, lines.length);
  let previous = 0;
  for (const [i, [start, end, ru, de]] of lines.entries()) {
    assert.ok(start >= previous && end > start && end <= 75);
    const [timing, ...text] = cues[i].split("\n");
    // prepare.cjs ends a cue shortly after the voice stops, never later than the script slot.
    const [cueStart, cueEnd] = timing.split(" --> ");
    assert.equal(cueStart, stamp(start));
    assert.ok(cueEnd > cueStart && cueEnd <= stamp(end));
    assert.equal(text.join(" "), lang === "ru" ? ru : de);
    assert.ok(text.length <= 2 && text.every((line) => line.length <= 46));
    previous = end;
  }
  // Decode every frame and every audio sample. Reject blackouts or prolonged audio dropouts.
  const log = require("node:child_process").spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-nostats",
      "-xerror",
      "-i",
      file,
      "-vf",
      "blackdetect=d=0.25",
      "-af",
      "silencedetect=n=-55dB:d=2,ebur128=peak=true:framelog=verbose",
      "-f",
      "null",
      "-",
    ],
    { encoding: "utf8" },
  );
  assert.equal(log.status, 0, log.stderr);
  assert.doesNotMatch(log.stderr, /black_start:|silence_start:/);
  const loudness = Number(log.stderr.match(/I:\s+(-?[.\d]+) LUFS/)[1]);
  const peak = Number(log.stderr.match(/Peak:\s+(-?[.\d]+) dBFS/)[1]);
  assert.ok(loudness >= -18 && loudness <= -14 && peak < 0);
  reports.push({
    name,
    bytes: data.length,
    sha256: crypto.createHash("sha256").update(data).digest("hex"),
    duration: Number(format.duration),
    video: v.codec_name,
    width: v.width,
    height: v.height,
    pixelFormat: v.pix_fmt,
    fps: v.avg_frame_rate,
    frames: Number(v.nb_frames),
    audio: a.codec_name,
    loudness,
    peak,
    cues: cues.length,
    fastStart: true,
    fullDecode: true,
  });
}
process.stdout.write(JSON.stringify(reports, null, 2) + "\n");
fs.mkdirSync("../../docs/product-video", { recursive: true });
fs.writeFileSync(
  "../../docs/product-video/media.json",
  JSON.stringify(reports, null, 2) + "\n",
);

const { execFileSync } = require("node:child_process");
const lang = process.argv[2];
if (!["ru", "de"].includes(lang)) throw new Error("Specify ru or de");
const args = [
  "-v",
  "error",
  "-y",
  "-i",
  "tmp/" + lang + ".mp4",
  "-i",
  "public/" + lang + ".wav",
  "-map",
  "0:v:0",
  "-map",
  "1:a:0",
  "-c:v",
  "libx264",
  "-preset",
  "medium",
  "-vf",
  "scale=out_range=tv:out_color_matrix=bt709,format=yuv420p",
  "-color_range",
  "tv",
  "-colorspace",
  "bt709",
  "-pix_fmt",
  "yuv420p",
  "-threads",
  "8",
  "-c:a",
  "aac",
  "-b:a",
  "128k",
  "-movflags",
  "+faststart",
  "-map_metadata",
  "-1",
];
const output = "../../assets/video/melora-intro-" + lang + ".mp4";
function encode(settings) {
  execFileSync("ffmpeg", [...args, ...settings, output], { stdio: "inherit" });
}
encode(["-crf", "20"]);
if (require("node:fs").statSync(output).size > 15000000) {
  encode(["-b:v", "1330k", "-maxrate", "1800k", "-bufsize", "2200k"]);
}

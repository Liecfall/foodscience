// Voice + score + effects. The score ducks under the voice (sidechain), effects sit above the score.
const { execFileSync } = require("node:child_process");
for (const lang of ["ru", "de"]) {
  execFileSync(
    "ffmpeg",
    [
      "-v", "error", "-y",
      "-i", "tmp/" + lang + ".wav",
      "-i", "tmp/score.wav",
      "-i", "tmp/sfx-" + lang + ".wav",
      "-filter_complex",
      [
        "[0:a]pan=stereo|c0=c0|c1=c0,asplit=2[voice][key]",
        "[1:a]volume=0.34[music]",
        "[music][key]sidechaincompress=threshold=0.015:ratio=7:attack=15:release=450:makeup=1[ducked]",
        "[2:a]volume=0.8[fx]",
        "[voice][ducked][fx]amix=inputs=3:normalize=0,loudnorm=I=-16:LRA=8:TP=-1.5",
      ].join(";"),
      "-ar", "48000",
      "public/" + lang + ".wav",
    ],
    { stdio: "inherit" },
  );
}

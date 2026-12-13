const { execFileSync } = require("node:child_process");
for (const lang of ["ru", "de"]) {
  execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-y",
      "-i",
      "tmp/" + lang + ".wav",
      "-i",
      "tmp/score.wav",
      "-filter_complex",
      "[0:a]pan=stereo|c0=c0|c1=c0[voice];[voice][1:a]amix=inputs=2:normalize=0,loudnorm=I=-16:LRA=8:TP=-1.5",
      "-ar",
      "48000",
      "public/" + lang + ".wav",
    ],
    { stdio: "inherit" },
  );
}

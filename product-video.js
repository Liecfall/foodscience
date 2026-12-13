(function () {
  "use strict";

  const trigger = document.querySelector("#productVideoOpen");
  const dialog = document.querySelector("#productVideoDialog");
  const video = document.querySelector("#productVideo");
  const error = document.querySelector("#productVideoError");
  if (typeof dialog.showModal !== "function" || typeof video.canPlayType !== "function") return;

  trigger.addEventListener("click", () => {
    if (dialog.open) return;
    const language = document.documentElement.lang === "de" ? "de" : "ru";
    const captions = document.createElement("track");
    captions.kind = "captions";
    captions.srclang = language;
    captions.label = language === "de" ? "Deutsch" : "Русский";
    captions.src = `assets/video/subtitles-${language}.vtt`;

    error.hidden = true;
    dialog.showModal();
    video.poster = "assets/video/melora-poster.webp";
    video.append(captions);
    video.preload = "metadata";
    video.src = `assets/video/melora-intro-${language}.mp4`;
  });

  video.addEventListener("error", () => {
    if (dialog.open) error.hidden = false;
  });

  dialog.addEventListener("keydown", event => {
    // Let the browser close this dialog without reaching the workspace's Escape shortcuts.
    if (event.key === "Escape") event.stopPropagation();
  });

  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    video.pause();
    video.removeAttribute("src");
    video.removeAttribute("poster");
    video.replaceChildren();
    video.preload = "none";
    video.load();
    if (trigger.getClientRects().length) trigger.focus({ preventScroll: true });
  });

  window.addEventListener("hashchange", () => {
    if (dialog.open) dialog.close();
  });

  trigger.hidden = false;
})();

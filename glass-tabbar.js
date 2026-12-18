"use strict";

// Glue for the optional Liquid Glass tab bar (vendor/liquid-glass, loaded after this file). It changes no navigation:
// it only keeps the glass "drop" on the page the site marks as current.
(() => {
  const nav = document.querySelector(".mobile-journal-nav");
  if (!nav) return;
  // liquid-glass 1.4.1 throws in forced-colors mode; the plain bar is the right look there anyway.
  if (matchMedia("(forced-colors: active)").matches) { nav.removeAttribute("data-glass"); return; }

  // These tabs open a panel instead of showing a page. The library would mark a tapped tab as selected, so the drop
  // would stay on КБЖУ or Ещё after the panel closes while the page is still the diary.
  const actions = "[data-open-nutrition], #mobileMoreBtn";
  let before = null;
  nav.addEventListener("click", event => {
    const tab = event.target.closest(actions);
    const current = nav.querySelector(":scope > [aria-current]");
    before = tab && current && current !== tab ? { el: current, value: current.getAttribute("aria-current") } : null;
  }, true);
  nav.addEventListener("glass:change", event => {
    const tab = event.detail.item;
    if (!tab.matches(actions) || !before) return;
    const kept = before;
    // The library sets the mark in the next frame; undo it in the frame after that.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (tab.getAttribute("aria-current") === "true") tab.removeAttribute("aria-current");
      if (!kept.el.hasAttribute("aria-current")) kept.el.setAttribute("aria-current", kept.value);
    }));
  });
})();

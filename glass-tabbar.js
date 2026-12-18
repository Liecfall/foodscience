"use strict";

// Keep Liquid Glass refraction while letting the current page control the drop.
(() => {
  const nav = document.querySelector(".mobile-journal-nav");
  if (!nav) return;
  if (matchMedia("(forced-colors: active)").matches) { nav.removeAttribute("data-glass"); return; }

  const actions = "[data-open-nutrition], #mobileMoreBtn";
  let before = null, pointer = null, timer = 0, frame = 0;
  const current = () => nav.querySelector(":scope > [aria-current]");
  const selected = () => nav.querySelector(":scope > [data-lg-on]");
  const disagree = () => current() && selected() && current() !== selected();

  const sync = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (pointer === null && disagree()) nav.dispatchEvent(new Event("change"));
    });
  };
  const recover = () => {
    clearTimeout(timer);
    if (!disagree()) return;
    if (pointer === null) { sync(); return; }
    // iOS can lose pointerup while a route changes. Release the vendor's drag.
    timer = setTimeout(() => {
      if (pointer === null || !disagree()) return;
      const id = pointer;
      pointer = null;
      dispatchEvent(new PointerEvent("pointercancel", { pointerId: id }));
      nav.dispatchEvent(new Event("change"));
    }, 500);
  };

  nav.addEventListener("pointerdown", event => {
    if (event.isPrimary) pointer = event.pointerId;
  }, { passive: true });
  for (const type of ["pointerup", "pointercancel"]) addEventListener(type, event => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    clearTimeout(timer);
    queueMicrotask(sync);
  }, { passive: true });

  nav.addEventListener("click", event => {
    const tab = event.target.closest(actions), marked = current();
    before = tab && marked && marked !== tab ? { el: marked, value: marked.getAttribute("aria-current") } : null;
  }, true);
  nav.addEventListener("glass:change", event => {
    const tab = event.detail.item;
    if (!tab.matches(actions) || !before) return;
    const kept = before;
    before = null;
    // The vendor sets aria-current in its next frame; restore the page mark.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (tab.getAttribute("aria-current") === "true") tab.removeAttribute("aria-current");
      if (!kept.el.hasAttribute("aria-current")) kept.el.setAttribute("aria-current", kept.value);
      sync();
    }));
  });

  // No global pointermove listeners or periodic polling. The vendor already
  // prewarms its normal lenses; extra radii create expensive mobile work.
  new MutationObserver(recover).observe(nav, {
    subtree: true, attributes: true,
    attributeFilter: ["aria-current", "data-lg-on"]
  });
  addEventListener("hashchange", recover);
  addEventListener("blur", () => {
    if (pointer !== null) {
      dispatchEvent(new PointerEvent("pointercancel", { pointerId: pointer }));
      pointer = null;
    }
    sync();
  });
})();

"use strict";

// Glue for the optional Liquid Glass tab bar (vendor/liquid-glass, loaded after this file). It changes no navigation:
// it keeps the glass "drop" on the page the site marks as current and softens the drop's corners while it is held.
(() => {
  const nav = document.querySelector(".mobile-journal-nav");
  if (!nav) return;
  // liquid-glass 1.4.1 throws in forced-colors mode; the plain bar is the right look there anyway.
  if (matchMedia("(forced-colors: active)").matches) { nav.removeAttribute("data-glass"); return; }

  // The library's controller for the bar, or null while it is not ready or not there.
  const glass = () => { try { return window.LiquidGlass?.glass.get(nav) || null; } catch { return null; } };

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

  // While a finger holds the drop, its corners are rounder than at rest. The library gives the held drop the rest
  // radius plus a fixed gain, so we add a little more; go() puts the rest radius back when the finger lets go.
  // shortcut: reads the controller's drop.radius (not public API), a library update may need this re-checked.
  const HELD_EXTRA = 6;
  nav.addEventListener("pointerdown", event => {
    lastId = event.pointerId;
    const drop = glass()?.drop;
    if (drop && typeof drop.radius === "number") drop.radius += HELD_EXTRA;
  });
  // Build the lenses for that radius while idle, so the first swipe does not stall.
  let tries = 0;
  const warm = () => {
    const g = glass();
    if (!g) { if (++tries < 20) setTimeout(warm, 250); return; }
    try { g.drop.warm(g.items.map(item => ({ w: item.w, h: item.h, r: g.roundness(item) + HELD_EXTRA }))); } catch { /* the library changed; skip */ }
  };
  setTimeout(warm, 400);

  // Safety net: the library ignores page changes while it believes a finger is down. If the end of a gesture is lost
  // (iOS can drop pointerup and pointercancel), the drop would stay on the old tab. When the drop and the current page
  // disagree and nothing has touched the screen for a moment, end the gesture ourselves and let the library re-read.
  let lastId = 0, lastAt = 0, timer = 0, rounds = 0;
  const stamp = () => { lastAt = performance.now(); };
  for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) addEventListener(type, stamp, { capture: true, passive: true });
  const disagree = () => {
    const current = nav.querySelector(":scope > [aria-current]");
    const drop = nav.querySelector(":scope > [data-lg-on]");
    return !!current && !!drop && current !== drop;
  };
  const check = () => {
    clearTimeout(timer);
    if (!disagree()) { rounds = 0; return; }
    if (performance.now() - lastAt < 1000) { timer = setTimeout(check, 300); return; }
    if (++rounds > 3) { rounds = 0; return; }
    dispatchEvent(new PointerEvent("pointercancel", { pointerId: lastId }));
    nav.dispatchEvent(new Event("change"));
    timer = setTimeout(check, 500);
  };
  new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(check, 450); })
    .observe(nav, { subtree: true, attributes: true, attributeFilter: ["aria-current", "data-lg-on"] });
  for (const type of ["pointerup", "pointercancel", "click"]) addEventListener(type, () => { clearTimeout(timer); timer = setTimeout(check, 700); }, { passive: true });
})();

"use strict";

// Let Liquid Glass render the moving lens. MELORA owns clicks and routes.
// ?glass=auto|full|frost|off asks for a material, data-glass-status says which one is on the screen:
//   full  - the engine bends the real page behind the surface (Chromium): tab bar and phone header;
//   frost - CSS blur without a displacement map (style.css), also wherever the page cannot be bent.
//           The "More" menu is never more than frost: it is full of small labels;
//   off   - the plain surface: asked for, reduced transparency, forced colors, no blur in the browser, or the engine
//           did not start.
// The sidebar has nothing behind it to blur or bend: its current entry only gets some volume ("volume").
(() => {
  const nav = document.querySelector(".mobile-journal-nav");
  if (!nav) return;

  const asked = new URLSearchParams(location.search).get("glass");
  const mode = ["full", "frost", "off"].includes(asked) ? asked : "auto";
  // The engine's own test for its live mode. Its other mode bends a copy, and the bar has no picture to copy.
  const bends = /Chrom(e|ium)\//.test(navigator.userAgent) && CSS.supports("backdrop-filter", "url(#a)");
  // Frost is a thin tint over a blur: without the blur the text of the page would stand under the labels.
  const blurs = ["backdrop-filter", "-webkit-backdrop-filter"].some(name => CSS.supports(name, "blur(1px)"));
  const solid = ["(forced-colors: active)", "(prefers-reduced-transparency: reduce)"].map(query => matchMedia(query));
  const header = document.querySelector("body > header");
  const menu = document.getElementById("mobileMoreMenu");
  const sidebar = document.getElementById("workspaceSidebar");
  const phone = matchMedia("(max-width: 899px)"); // above it the header is not shown
  const glass = (element = nav) => { try { return window.LiquidGlass?.glass.get(element) || null; } catch { return null; } };
  const current = () => nav.querySelector(":scope > [aria-current]");
  const items = [...nav.children].filter(el => el.matches("a, button"));
  let gesture = null, suppress = null, frame = 0;

  const indexOf = item => glass()?.items.findIndex(entry => entry.el === item) ?? -1;
  // Frost has no engine, so no flying lens: style.css draws a plate under the current tab from these numbers.
  function place(item) {
    nav.style.setProperty("--tab-on", item?.offsetWidth ? "1" : "0");
    if (!item?.offsetWidth) return;
    for (const [name, value] of [["x", item.offsetLeft], ["y", item.offsetTop], ["w", item.offsetWidth], ["h", item.offsetHeight]]) {
      nav.style.setProperty("--tab-" + name, value + "px");
    }
    // The first place is a jump, the later ones slide.
    if (!nav.classList.contains("tab-slides")) requestAnimationFrame(() => nav.classList.add("tab-slides"));
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (gesture?.dragging) return;
      place(current());
      const controller = glass(), index = indexOf(current());
      if (controller && index >= 0 && controller.on !== index) controller.go(index);
    });
  }

  // The engine watches data-glass: it builds the glass when the attribute appears and takes it off when it goes.
  function engine(element, kind, wanted) {
    if (wanted !== "full") element.removeAttribute("data-glass");
    else if (!element.hasAttribute("data-glass")) element.setAttribute("data-glass", kind);
    element.dataset.glassStatus = wanted !== "full" ? wanted : glass(element) ? "full" : "off";
  }

  function material() {
    const plain = mode === "off" || solid.some(query => query.matches);
    const wanted = plain || !blurs ? "off" : mode === "frost" || !bends ? "frost" : "full";
    engine(nav, "tabs", wanted);
    if (header) engine(header, "panel", phone.matches ? wanted : "off");
    if (menu) menu.dataset.glassStatus = wanted === "off" ? "off" : "frost";
    if (sidebar) sidebar.dataset.glassStatus = plain ? "off" : "volume";
  }

  const bound = new WeakSet();
  function bind() {
    const controller = glass();
    if (!controller || bound.has(controller)) return;
    bound.add(controller);
    // The vendor's touch handlers suppress clicks after tiny movements and
    // pick() can overwrite aria-current. Its lenses and observers still work
    // when input is handled by the actual navigation controls below.
    // `off` is internal to liquid-glass 1.4.1: check it after an upgrade (see vendor/liquid-glass/NOTICE).
    if (Array.isArray(controller.off)) {
      controller.off.forEach(remove => remove());
      controller.off.length = 0;
    }
    nav.dataset.glassStatus = "full";
    sync();
  }

  nav.dataset.glassMode = mode;
  material();
  // A changed system setting can take the glass off and put a new one on: each new one is bound here.
  [...solid, phone].forEach(query => query.addEventListener?.("change", material));
  new MutationObserver(bind).observe(nav, { attributes: true, childList: true });
  bind();
  // The header has no input to take over: it only has to say that its glass was built.
  if (header) new MutationObserver(() => {
    if (header.hasAttribute("data-glass") && glass(header)) header.dataset.glassStatus = "full";
  }).observe(header, { attributeFilter: ["class"], childList: true });

  // Anchors are draggable by default. Native dragstart cancels pointer events
  // after a few pixels, especially on the Catalog -> Overview swipe.
  nav.addEventListener("dragstart", event => event.preventDefault());

  function itemAt(x, y) {
    const hit = items.find(item => {
      const box = item.getBoundingClientRect();
      return x >= box.left && x < box.right && y >= box.top && y < box.bottom;
    });
    if (hit) return hit;
    // The glass can change hit testing while it moves. Keep a horizontal
    // gesture inside the bar mapped to its closest real control.
    const box = nav.getBoundingClientRect();
    if (y < box.top - 12 || y > box.bottom + 12 || x < box.left || x > box.right) return null;
    return items.reduce((best, item) => {
      const rect = item.getBoundingClientRect(), mid = rect.left + rect.width / 2;
      return !best || Math.abs(mid - x) < best.distance ? { item, distance: Math.abs(mid - x) } : best;
    }, null)?.item || null;
  }

  nav.addEventListener("pointerdown", event => {
    const start = event.target.closest("a, button") || itemAt(event.clientX, event.clientY);
    if (event.button !== 0 || !event.isPrimary || start?.parentElement !== nav) return;
    suppress = null; // A fresh press is never the trailing click of a prior swipe.
    gesture = { id: event.pointerId, start, x: event.clientX, y: event.clientY, dragging: false };
  }, { passive: true });

  addEventListener("pointermove", event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
    if (!gesture.dragging && Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.2) gesture.dragging = true;
    if (!gesture.dragging) return;
    const over = itemAt(event.clientX, event.clientY);
    if (over) place(over);
    const controller = glass(), index = indexOf(over);
    if (controller && index >= 0 && index !== controller.on) controller.go(index);
  }, { passive: true });

  for (const type of ["pointerup", "pointercancel"]) addEventListener(type, event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const ended = gesture;
    gesture = null;
    if (type === "pointerup") {
      const nativeTarget = event.target.closest?.("a, button");
      const target = ended.dragging ? itemAt(event.clientX, event.clientY) :
        nativeTarget?.parentElement === nav ? null : ended.start;
      if (target) {
        // A glass layer or a swipe can leave the browser clicking the bar
        // rather than the control. Activate the real destination once.
        suppress = { id: ended.id, start: ended.start, target, until: performance.now() + 350 };
        // Route page swipes directly. A synthetic click may be followed by a
        // native click on the tab where the swipe began, undoing navigation.
        const navigation = window.MeloralabNavigation;
        if (target.matches('[data-nav="overview"]') && navigation?.showOverview) navigation.showOverview();
        else if (target.id === "mobileCatalogNav" && navigation?.openCatalog) navigation.openCatalog();
        else if (target.hasAttribute("data-open-diary") && navigation?.openDiary) navigation.openDiary();
        else target.click();
      }
    }
    sync();
  }, { passive: true });

  nav.addEventListener("click", event => {
    if (!suppress || !event.isTrusted || performance.now() > suppress.until) return;
    // The next real tap starts with pointerdown and clears suppress above.
    // This click belongs to the swipe that was already handled on pointerup.
    event.preventDefault();
    event.stopImmediatePropagation();
    suppress = null;
  }, true);

  new MutationObserver(sync).observe(nav, {
    subtree: true, attributes: true, attributeFilter: ["aria-current"]
  });
  addEventListener("hashchange", () => { gesture = null; sync(); });
  addEventListener("blur", () => { gesture = null; sync(); });
  new ResizeObserver(sync).observe(nav);
})();

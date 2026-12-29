"use strict";

// Let Liquid Glass render the moving lens. MELORA owns clicks and routes.
(() => {
  const nav = document.querySelector(".mobile-journal-nav");
  if (!nav) return;
  if (matchMedia("(forced-colors: active)").matches) { nav.removeAttribute("data-glass"); return; }

  const glass = () => { try { return window.LiquidGlass?.glass.get(nav) || null; } catch { return null; } };
  const current = () => nav.querySelector(":scope > [aria-current]");
  const items = [...nav.children].filter(el => el.matches("a, button"));
  let gesture = null, suppress = null, tap = null, frame = 0;

  const indexOf = item => glass()?.items.findIndex(entry => entry.el === item) ?? -1;
  function sync() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (gesture?.dragging || gesture?.held) return;
      const controller = glass(), index = indexOf(current());
      if (controller && index >= 0 && controller.on !== index) controller.go(index);
    });
  }

  // While a finger is down the lens is lifted and follows it; letting go puts it on `item`. Only the looks:
  // the library's own grab()/drag() move the lens, and the routes stay with the handlers below.
  function hold(event) {
    const controller = glass(), index = indexOf(gesture.start);
    if (!controller?.grab || index < 0) return;
    const at = controller.point(event);
    controller.p = { id: event.pointerId, i: index, at, from: at, trail: [] };
    controller.grab();
    gesture.held = Boolean(controller.p.on); // grab() does nothing when motion is reduced
    if (!gesture.held) controller.p = null;
  }
  function follow(event) {
    const controller = glass();
    if (!controller?.p) return;
    controller.p.at = controller.point(event);
    controller.drag(true);
  }
  function letGo(item) {
    const controller = glass();
    if (!controller?.p) return;
    controller.p = null;
    controller.give?.to(false);
    // Only pages become current. A tab that opens a panel (КБЖУ, Ещё) sends the lens straight back.
    const index = indexOf(item?.matches("[data-nav], [href], [data-open-diary]") ? item : current());
    controller.go(index >= 0 ? index : controller.on);
    setTimeout(() => { if (!gesture) sync(); }, 450); // in case the page did not change after all
  }

  function bind(controller) {
    // The vendor's touch handlers suppress clicks after tiny movements and
    // pick() can overwrite aria-current. Its lenses and observers still work
    // when input is handled by the actual navigation controls below.
    if (Array.isArray(controller.off)) {
      controller.off.forEach(remove => remove());
      controller.off.length = 0;
    }
    // Chromium bends the real page. See style.css: there the bar must not blur it a second time.
    if (controller.drop && !controller.drop.piece) nav.dataset.glassLens = "live";
    sync();
  }

  const ready = new MutationObserver(() => {
    const controller = glass();
    if (!controller) return;
    ready.disconnect();
    bind(controller);
  });
  ready.observe(nav, { attributes: true, childList: true });
  if (glass()) { ready.disconnect(); bind(glass()); }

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
    tap = null;
    gesture = { id: event.pointerId, start, x: event.clientX, y: event.clientY, dragging: false, held: false };
    hold(event);
  }, { passive: true });

  addEventListener("pointermove", event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
    if (!gesture.dragging && Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.2) gesture.dragging = true;
    if (!gesture.dragging) return;
    if (gesture.held) { follow(event); return; }
    const controller = glass(), index = indexOf(itemAt(event.clientX, event.clientY));
    if (controller && index >= 0 && index !== controller.on) controller.go(index);
  }, { passive: true });

  for (const type of ["pointerup", "pointercancel"]) addEventListener(type, event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const ended = gesture;
    gesture = null;
    // A drag picks what it is let go on. A tap picks what was pressed, unless the finger slid off the bar.
    const released = type === "pointerup" ? itemAt(event.clientX, event.clientY) : null;
    const picked = ended.dragging ? released : released && ended.start;
    if (ended.held) letGo(picked || current());
    if (type === "pointerup" && !ended.dragging && event.pointerType !== "mouse") tap = picked; // see touchend
    else if (type === "pointerup") {
      const nativeTarget = event.target.closest?.("a, button");
      const target = ended.dragging ? released :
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
    if (!ended.held) sync(); // a lens that was held is already on its way, and letGo() checks it again
  }, { passive: true });

  // A tapping finger that drifts gets no click from the browser, and the lens would just go back. So a touch tap is
  // acted on here, and the browser's own click is called off. Screen readers send a click with no touch: not ours.
  nav.addEventListener("touchend", event => {
    const item = tap;
    tap = null;
    if (!item) return;
    if (event.cancelable) event.preventDefault();
    item.click();
    // after a gesture the browser took for a scroll there is nothing to cancel: swallow a click, should one still come
    if (!event.cancelable) suppress = { until: performance.now() + 350 };
  }, { passive: false });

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
  const abandon = () => { if (gesture?.held) letGo(current()); gesture = null; sync(); };
  addEventListener("hashchange", abandon);
  addEventListener("blur", abandon);
  new ResizeObserver(sync).observe(nav);
})();

// The More panel is glass as well: only the panel, no loupe, so its entries behave as plain buttons.
// Without the library it is the plain panel.
(() => {
  const menu = document.getElementById("mobileMoreMenu");
  if (!menu || matchMedia("(forced-colors: active)").matches) return;
  // Made on the first opening: a hidden panel has no sizes. The library follows its size from then on.
  new MutationObserver(() => {
    if (menu.hidden || !window.LiquidGlass || window.LiquidGlass.glass.get(menu)) return;
    try {
      // Chromium bends the real page. See style.css: elsewhere the rim is drawn in CSS.
      if (window.LiquidGlass.glass(menu, { type: "panel" }).way === "live") menu.dataset.glassLens = "live";
    } catch { /* the plain panel stays */ }
  }).observe(menu, { attributes: true, attributeFilter: ["hidden"] });
})();

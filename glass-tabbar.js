"use strict";

// Let Liquid Glass render the moving lens. MELORA owns clicks and routes.
(() => {
  const nav = document.querySelector(".mobile-journal-nav");
  if (!nav) return;
  if (matchMedia("(forced-colors: active)").matches) { nav.removeAttribute("data-glass"); return; }

  const glass = () => { try { return window.LiquidGlass?.glass.get(nav) || null; } catch { return null; } };
  const current = () => nav.querySelector(":scope > [aria-current]");
  const items = [...nav.children].filter(el => el.matches("a, button"));
  let gesture = null, suppress = null, frame = 0;

  const indexOf = item => glass()?.items.findIndex(entry => entry.el === item) ?? -1;
  function sync() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (gesture?.dragging) return;
      const controller = glass(), index = indexOf(current());
      if (controller && index >= 0 && controller.on !== index) controller.go(index);
    });
  }

  function bind(controller) {
    // The vendor's touch handlers suppress clicks after tiny movements and
    // pick() can overwrite aria-current. Its lenses and observers still work
    // when input is handled by the actual navigation controls below.
    if (Array.isArray(controller.off)) {
      controller.off.forEach(remove => remove());
      controller.off.length = 0;
    }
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
    gesture = { id: event.pointerId, start, x: event.clientX, y: event.clientY, dragging: false };
  }, { passive: true });

  addEventListener("pointermove", event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
    if (!gesture.dragging && Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.2) gesture.dragging = true;
    if (!gesture.dragging) return;
    const controller = glass(), index = indexOf(itemAt(event.clientX, event.clientY));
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

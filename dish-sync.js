(function (root, factory) {
  "use strict";
  const api = factory(root.MeloralabSync || (typeof require === "function" ? require("./sync-engine.js") : null));
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraDishSync = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (sync) {
  "use strict";
  if (!sync) throw new Error("MeloralabSync is required");

  const FLAG_KEY = "melora-dishes-sync-v1";
  const STORAGE_KEY = "foodlab-dishes-v1";
  const ID_PATTERN = /^dish:[a-z0-9-]{1,80}$/;
  const isValidId = value => typeof value === "string" && ID_PATTERN.test(value);
  const storageKey = accountId => "foodlab-user:" + accountId + ":" + STORAGE_KEY;
  const RESTORE_KEY = "melora-dish-restores-v1";
  const restoreKey = scope => RESTORE_KEY + ":" + String(scope || "guest");
  const LEGACY_RESTORE_KEY = RESTORE_KEY;
  function restoreEntry(storage, scope, id) {
    try {
      const list = JSON.parse(storage.getItem(restoreKey(scope)) || "[]");
      if (!Array.isArray(list)) return null;
      const entry = list.find(item => item && item.id === id && Number.isFinite(item.at));
      return entry || null;
    } catch { return null; }
  }
  function markRestore(storage, scope, id) {
    if (!isValidId(id)) return false;
    try {
      const list = JSON.parse(storage.getItem(restoreKey(scope)) || "[]");
      const rows = Array.isArray(list) ? list.filter(item => item && item.id !== id) : [];
      rows.push({ id, at: Date.now() });
      storage.setItem(restoreKey(scope), JSON.stringify(rows.slice(-50)));
      return true;
    } catch { return false; }
  }
  function hasRestore(storage, scope, id) { return Boolean(restoreEntry(storage, scope, id)); }
  function consumeRestore(storage, scope, id) {
    try {
      const list = JSON.parse(storage.getItem(restoreKey(scope)) || "[]");
      if (!Array.isArray(list) || !list.some(item => item && item.id === id)) return false;
      storage.setItem(restoreKey(scope), JSON.stringify(list.filter(item => !item || item.id !== id)));
      return true;
    } catch { return false; }
  }
  function enabled(storage) {
    try {
      return storage.getItem(FLAG_KEY) === "1";
    } catch {
      return false;
    }
  }

  function parse(raw) {
    if (raw === null || raw === undefined || raw === "") return { version: 1, items: [], undo: null };
    const snapshot = JSON.parse(raw);
    if (!snapshot || snapshot.version !== 1 || !Array.isArray(snapshot.items)) throw new Error("Invalid dishes snapshot");
    return { version: 1, items: snapshot.items, undo: snapshot.undo ?? null };
  }

  function serialize(items, undo) {
    return JSON.stringify({ version: 1, items, undo: undo ?? null });
  }

  /* Three-way merge for recipes. `base` is null when no confirmed snapshot exists,
     which must never be read as a confirmed empty list. `remote` contains only
     active rows; deleted rows are tombstones and must not be resurrected. */
  function plan({ base, local, remote }) {
    const result = sync.planCollection({ base, local: local || [], remote: remote || [], idOf: row => row.id });
    return result;
  }

  function toRemoteRow(dish) {
    return { dish_id: dish.id, data: dish, updated_at: dish.updatedAt || null };
  }

  return Object.freeze({ FLAG_KEY, STORAGE_KEY, ID_PATTERN, isValidId, storageKey, RESTORE_KEY, LEGACY_RESTORE_KEY, restoreKey, restoreEntry, markRestore, hasRestore, consumeRestore, enabled, parse, serialize, plan, toRemoteRow });
});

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
  const REVISION_KEY = "melora-dish-revisions-v1";
  const scopedKey = (base, scope) => base + ":" + String(scope || "guest");
  const restoreKey = scope => scopedKey(RESTORE_KEY, scope);
  const revisionKey = scope => scopedKey(REVISION_KEY, scope);
  const LEGACY_RESTORE_KEY = RESTORE_KEY;
  function readJson(storage, key, fallback) {
    try { const value = JSON.parse(storage.getItem(key) || "null"); return value ?? fallback; } catch { return fallback; }
  }
  function restoreEntries(storage, scope) {
    const list = readJson(storage, restoreKey(scope), []);
    return Array.isArray(list) ? list.filter(item => item && isValidId(item.id) && typeof item.revision === "string") : [];
  }
  function restoreEntry(storage, scope, id) {
    return restoreEntries(storage, scope).find(item => item.id === id) || null;
  }
  function hasRestore(storage, scope, id) { return Boolean(restoreEntry(storage, scope, id)); }
  function markRestore(storage, scope, id, revision) {
    if (!isValidId(id) || typeof revision !== "string" || !revision) return false;
    try {
      const rows = restoreEntries(storage, scope).filter(item => item.id !== id);
      rows.push({ id, revision });
      storage.setItem(restoreKey(scope), JSON.stringify(rows.slice(-50)));
      return true;
    } catch { return false; }
  }
  function consumeRestore(storage, scope, id) {
    try {
      const rows = restoreEntries(storage, scope);
      if (!rows.some(item => item.id === id)) return false;
      storage.setItem(restoreKey(scope), JSON.stringify(rows.filter(item => item.id !== id)));
      return true;
    } catch { return false; }
  }
  function recordRevisions(storage, scope, rows) {
    if (!Array.isArray(rows)) return false;
    try {
      const map = readJson(storage, revisionKey(scope), {});
      const next = map && typeof map === "object" && !Array.isArray(map) ? { ...map } : {};
      for (const row of rows) if (row && isValidId(row.dish_id) && typeof row.updated_at === "string") next[row.dish_id] = row.updated_at;
      storage.setItem(revisionKey(scope), JSON.stringify(next));
      return true;
    } catch { return false; }
  }
  function revisionFor(storage, scope, id) {
    const map = readJson(storage, revisionKey(scope), {});
    return map && typeof map === "object" && typeof map[id] === "string" ? map[id] : null;
  }
  function pruneRestores(storage, scope, dishes, rows) {
    try {
      const local = new Set((dishes || []).map(item => item && item.id));
      const byId = new Map((rows || []).map(row => [row.dish_id, row]));
      const rowsLeft = restoreEntries(storage, scope).filter(entry => {
        if (!local.has(entry.id)) return false;
        const row = byId.get(entry.id);
        return Boolean(row && row.deleted_at && row.updated_at === entry.revision);
      });
      storage.setItem(restoreKey(scope), JSON.stringify(rowsLeft));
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

  return Object.freeze({ FLAG_KEY, STORAGE_KEY, ID_PATTERN, isValidId, storageKey, RESTORE_KEY, LEGACY_RESTORE_KEY, restoreKey, restoreEntry, markRestore, hasRestore, consumeRestore, recordRevisions, revisionFor, pruneRestores, enabled, parse, serialize, plan, toRemoteRow });
});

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

  return Object.freeze({ FLAG_KEY, STORAGE_KEY, ID_PATTERN, isValidId, storageKey, enabled, parse, serialize, plan, toRemoteRow });
});

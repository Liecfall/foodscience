(function (root) {
  "use strict";

  const KEY = "foodlab-diary-undo-v1";

  function isEntry(entry) {
    return entry && typeof entry === "object" && !Array.isArray(entry)
      && typeof entry.id === "string" && Boolean(entry.id.trim());
  }

  function readBatches(storage) {
    const raw = storage.getItem(KEY);
    if (raw === null) return [];
    const saved = JSON.parse(raw);
    if (saved?.version !== 1 || !Array.isArray(saved.batches)
        || !saved.batches.every(batch => Array.isArray(batch) && batch.length > 0
          && batch.every(record => isEntry(record?.entry) && Number.isSafeInteger(record.index) && record.index >= 0))) {
      throw new Error("Invalid diary undo journal");
    }
    return saved.batches;
  }

  function writeBatches(storage, batches) {
    storage.setItem(KEY, JSON.stringify({ version: 1, batches }));
  }

  function saveDeletion(storage, rows, ids, saveRows) {
    const batch = rows.flatMap((entry, index) => ids.has(entry.id) ? [{ entry, index }] : []);
    if (!batch.length || !batch.every(record => isEntry(record.entry))) return false;
    try {
      const previous = readBatches(storage)
        .map(records => records.filter(record => !ids.has(record.entry.id)))
        .filter(records => records.length > 0);
      writeBatches(storage, [...previous, batch]);
      return saveRows(rows.filter(entry => !ids.has(entry.id)));
    } catch {
      return false;
    }
  }

  function lastPending(batches, rows) {
    const currentIds = new Set(rows.map(entry => entry.id));
    for (let i = batches.length - 1; i >= 0; i--) {
      const absent = batches[i].filter(record => !currentIds.has(record.entry.id));
      if (absent.length) return { index: i, records: absent };
    }
    return null;
  }

  function pendingDeletion(storage, rows) {
    try {
      return lastPending(readBatches(storage), rows)?.records.map(record => record.entry) ?? [];
    } catch {
      return [];
    }
  }

  function restoreDeletion(storage, rows, saveRows) {
    try {
      const batches = readBatches(storage), pending = lastPending(batches, rows);
      if (!pending) return { status: "empty", entries: [] };
      const restored = [...rows];
      for (const record of pending.records) restored.splice(Math.min(record.index, restored.length), 0, record.entry);
      if (!saveRows(restored)) return { status: "error", entries: [] };
      // On a cleanup failure, the active IDs still mask the journal records.
      try { writeBatches(storage, batches.filter((_, i) => i !== pending.index)); } catch {}
      return { status: "restored", entries: pending.records.map(record => record.entry) };
    } catch {
      return { status: "error", entries: [] };
    }
  }

  const api = { KEY, saveDeletion, pendingDeletion, restoreDeletion };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabDiaryUndo = api;
})(globalThis);

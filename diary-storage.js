(function (root) {
  "use strict";

  const diaryKey = "foodlab-nutrition-diary-v1";
  const backupKey = "foodlab-nutrition-diary-v1-backup-v2";
  const goalsKey = "foodlab-diary-settings-v1";
  const meals = ["breakfast", "lunch", "dinner", "snack"];
  const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const isMeal = meal => meals.includes(meal);

  function validateEntries(entries) {
    const ids = new Set();
    if (!Array.isArray(entries)) throw new Error("Invalid diary entries");
    for (const entry of entries) {
      if (!isRecord(entry) || typeof entry.id !== "string" || !entry.id.trim() || ids.has(entry.id)) {
        throw new Error("Invalid diary entry");
      }
      ids.add(entry.id);
    }
    return entries;
  }

  function readSnapshot(raw) {
    if (raw === null) return [];
    const diary = JSON.parse(raw);
    if (diary?.version !== 2) throw new Error("Unsupported diary version");
    return validateEntries(diary.entries);
  }

  function readDiary(storage) {
    return readSnapshot(storage.getItem(diaryKey));
  }

  function migrateDiary(storage, legacyEntry) {
    const raw = storage.getItem(diaryKey);
    if (raw === null) return;
    const diary = JSON.parse(raw);
    if (!Array.isArray(diary)) {
      readSnapshot(raw);
      return;
    }
    if (!diary.every(isRecord)) throw new Error("Invalid legacy diary entry");
    const entries = validateEntries(diary.map(legacyEntry));
    if (storage.getItem(backupKey) === null) storage.setItem(backupKey, raw);
    if (storage.getItem(backupKey) !== raw) throw new Error("Diary backup mismatch");
    storage.setItem(diaryKey, JSON.stringify({ version: 2, entries }));
    readDiary(storage);
  }

  function writeDiary(storage, entries) {
    readDiary(storage); // Reject an already-damaged value instead of replacing it.
    storage.setItem(diaryKey, JSON.stringify({ version: 2, entries: validateEntries(entries) }));
  }

  function writeGoal(storage, goal) {
    storage.setItem(goalsKey, JSON.stringify({ goal }));
    return goal;
  }

  function canRepeat(day, meal) {
    return Boolean(day) && isMeal(meal);
  }

  const api = { goalsKey, isMeal, readDiary, migrateDiary, writeDiary, writeGoal, canRepeat };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabDiaryStorage = api;
})(globalThis);

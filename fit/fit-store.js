(function (root) {
  "use strict";

  const profileApi = root.MeloraFitProfile || (typeof require === "function" ? require("./fit-profile-logic.js") : null);

  const DATA_KEY = "melora-fit-data-v1";
  const BASE_KEY = "melora-fit-base-v1";
  // The same kinds, id shape and size limits as the fit_records migration.
  const KINDS = ["profile", "template", "session", "personal_product", "progress"];
  const ID_PATTERN = /^fit:[a-z0-9-]{8,64}$/;
  const LIMITS = { profile: 8192, other: 32768 };
  const PROFILE_ID = "fit:profile-main";

  // The same per-account prefix as the diary, so account deletion removes these keys with the rest.
  const scoped = (key, scope) => scope ? "foodlab-user:" + scope + ":" + key : key;
  const keyOf = record => record.kind + "/" + record.id;

  function isRecord(record) {
    if (!record || typeof record !== "object" || Array.isArray(record)) return false;
    if (!KINDS.includes(record.kind) || typeof record.id !== "string" || !ID_PATTERN.test(record.id)) return false;
    return new TextEncoder().encode(JSON.stringify(record)).length <= (record.kind === "profile" ? LIMITS.profile : LIMITS.other);
  }

  // Throws on damaged data: nothing may overwrite, or sync as deleted, what it cannot read.
  function read(storage, scope) {
    const text = storage.getItem(scoped(DATA_KEY, scope));
    if (!text) return [];
    const value = JSON.parse(text);
    if (value?.version !== 1 || !Array.isArray(value.records) || !value.records.every(isRecord)) throw new Error("Invalid Fit data");
    return value.records;
  }

  // Returns false when a record is invalid or the browser refuses to store (private mode, quota).
  function write(storage, scope, records) {
    if (!records.every(isRecord)) return false;
    try {
      storage.setItem(scoped(DATA_KEY, scope), JSON.stringify({ version: 1, records }));
      return true;
    } catch {
      return false;
    }
  }

  // What the cloud held at the last sync. A missing data key means "unknown", never "everything was deleted".
  function readBase(storage, scope) {
    if (storage.getItem(scoped(DATA_KEY, scope)) === null) return null;
    const text = storage.getItem(scoped(BASE_KEY, scope));
    if (!text) return null;
    const value = JSON.parse(text);
    if (value?.version !== 1 || !Number.isInteger(value.epoch) || !Array.isArray(value.records) || !Array.isArray(value.unsure)) {
      throw new Error("Invalid Fit snapshot");
    }
    return { epoch: value.epoch, records: value.records, unsure: value.unsure };
  }

  function writeBase(storage, scope, base) {
    storage.setItem(scoped(BASE_KEY, scope), JSON.stringify({ version: 1, ...base }));
  }

  const hasSynced = (storage, scope) => storage.getItem(scoped(BASE_KEY, scope)) !== null;

  function getProfile(storage, scope) {
    try {
      const record = read(storage, scope).find(item => item.kind === "profile" && item.id === PROFILE_ID);
      return record ? profileApi.normalize(record) : null;
    } catch {
      return null;
    }
  }

  // All records of one kind. Null means the stored data is damaged, which is not the same as "none".
  function records(storage, scope, kind) {
    try {
      return read(storage, scope).filter(item => item.kind === kind);
    } catch {
      return null;
    }
  }

  // Also works over plain HTTP (a phone on the local network), where randomUUID does not exist.
  const newId = () => "fit:" + Array.from(root.crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");

  // Replaces the record with the same kind and id, or adds it.
  function save(storage, scope, record) {
    try {
      return write(storage, scope, [...read(storage, scope).filter(item => keyOf(item) !== keyOf(record)), record]);
    } catch {
      return false;
    }
  }

  const saveProfile = (storage, scope, profile) => save(storage, scope, { id: PROFILE_ID, kind: "profile", ...profileApi.normalize(profile) });

  function remove(storage, scope, kind, id) {
    try {
      return write(storage, scope, read(storage, scope).filter(item => item.kind !== kind || item.id !== id));
    } catch {
      return false;
    }
  }

  function clear(storage, scope) {
    try {
      storage.removeItem(scoped(DATA_KEY, scope));
      storage.removeItem(scoped(BASE_KEY, scope));
      return true;
    } catch {
      return false;
    }
  }

  // Copies signed-out records the account does not have yet; the originals stay.
  function importGuest(storage, scope) {
    try {
      const mine = read(storage, scope);
      const known = new Set(mine.map(keyOf));
      return write(storage, scope, [...mine, ...read(storage, null).filter(item => !known.has(keyOf(item)))]);
    } catch {
      return false;
    }
  }

  // Damaged data is exported as it is, so it can still be rescued.
  function exportSnapshot(storage, scope) {
    let content = { records: [] };
    const text = storage.getItem(scoped(DATA_KEY, scope));
    try {
      if (text) content = { records: JSON.parse(text).records };
    } catch {
      content = { raw: text };
    }
    return { version: 1, exportedAt: new Date().toISOString(), ...content };
  }

  const api = {
    DATA_KEY, BASE_KEY, KINDS, ID_PATTERN, LIMITS, PROFILE_ID, scoped, keyOf, isRecord,
    read, write, readBase, writeBase, hasSynced, getProfile, saveProfile, records, newId, save, remove, clear, importGuest, exportSnapshot
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitStore = api;
})(globalThis);

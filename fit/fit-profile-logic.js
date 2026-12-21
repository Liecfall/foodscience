(function (root) {
  "use strict";

  const KEY = "melora-fit-profile-v1";
  const EXPERIENCE = ["beginner", "intermediate", "advanced"];
  const GOALS = ["general", "strength", "endurance", "mobility"];
  const EQUIPMENT = ["none", "dumbbells", "barbell", "machines", "bands"];
  const MINUTES = [20, 30, 45, 60, 90];

  // Accepts anything (old data, hand-edited storage) and returns a profile the UI can trust.
  function normalize(raw) {
    const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const days = Number(source.days);
    const minutes = Number(source.minutes);
    const equipment = Array.isArray(source.equipment)
      ? EQUIPMENT.filter(item => source.equipment.includes(item)) : [];
    return {
      version: 1,
      experience: EXPERIENCE.includes(source.experience) ? source.experience : "beginner",
      goal: GOALS.includes(source.goal) ? source.goal : "general",
      equipment: equipment.length ? equipment : ["none"],
      days: Number.isInteger(days) && days >= 1 && days <= 7 ? days : 3,
      minutes: MINUTES.includes(minutes) ? minutes : 45,
      adult: source.adult === true
    };
  }

  function load(storage) {
    try {
      const text = storage.getItem(KEY);
      return text ? normalize(JSON.parse(text)) : null;
    } catch {
      return null;
    }
  }

  // Returns false when the browser refuses to store (private mode, quota), so the UI can say so.
  function save(storage, profile) {
    try {
      storage.setItem(KEY, JSON.stringify(normalize(profile)));
      return true;
    } catch {
      return false;
    }
  }

  function clear(storage) {
    try {
      storage.removeItem(KEY);
      return true;
    } catch {
      return false;
    }
  }

  const api = { KEY, EXPERIENCE, GOALS, EQUIPMENT, MINUTES, normalize, load, save, clear };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitProfile = api;
})(globalThis);

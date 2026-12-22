(function (root) {
  "use strict";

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

  const api = { EXPERIENCE, GOALS, EQUIPMENT, MINUTES, normalize };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitProfile = api;
})(globalThis);

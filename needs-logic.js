(function (root) {
  "use strict";

  // Daily energy and protein estimate for healthy adults. An orientation value, not medical advice.
  // Idea from the MELORA 100 g experiment; formula: Mifflin-St Jeor (Am J Clin Nutr 1990;51:241-247).
  const PALS = [1.4, 1.6, 1.8, 2.0];
  const GOALS = ["keep", "lose", "gain"];
  const LIMITS = { age: [18, 99], height: [130, 230], weight: [35, 250], proteinPerKg: [0.8, 2.2] };

  // Returns the names of invalid fields (empty array = valid).
  function problems(profile) {
    const bad = [];
    if (!profile || (profile.sex !== "f" && profile.sex !== "m")) bad.push("sex");
    if (!profile || !PALS.includes(profile.pal)) bad.push("pal");
    if (!profile || !GOALS.includes(profile.goal)) bad.push("goal");
    for (const key of Object.keys(LIMITS)) {
      const value = profile ? profile[key] : NaN;
      if (typeof value !== "number" || !Number.isFinite(value) || value < LIMITS[key][0] || value > LIMITS[key][1]) bad.push(key);
    }
    return bad;
  }

  function restingEnergy(profile) {
    return 10 * profile.weight + 6.25 * profile.height - 5 * profile.age + (profile.sex === "m" ? 5 : -161);
  }

  // null when the profile is invalid. Calories never go below resting energy, also when losing weight.
  function dailyNeeds(profile) {
    if (problems(profile).length) return null;
    const bmr = restingEnergy(profile);
    const factor = profile.goal === "lose" ? 0.85 : profile.goal === "gain" ? 1.1 : 1;
    const kcal = Math.max(bmr, bmr * profile.pal * factor);
    const protein = profile.proteinPerKg * profile.weight;
    const fat = kcal * 0.3 / 9;
    const carbs = Math.max(0, (kcal - protein * 4 - fat * 9) / 4);
    return {
      bmr: Math.round(bmr), tdee: Math.round(bmr * profile.pal), kcal: Math.round(kcal / 10) * 10,
      protein: Math.round(protein), fat: Math.round(fat), carbs: Math.round(carbs)
    };
  }

  const api = { PALS, GOALS, LIMITS, problems, restingEnergy, dailyNeeds };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabNeeds = api;
})(globalThis);

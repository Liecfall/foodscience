"use strict";

// Only a locally served, explicitly configured copy of the repository is trusted
// to receive staging session tokens. Never inject sessions on a hosted page.
function localSite(url) {
  const value = new URL(url);
  if (!["http:", "https:"].includes(value.protocol) ||
      !["localhost", "127.0.0.1", "[::1]"].includes(value.hostname) ||
      value.username || value.password || value.search || value.hash) {
    throw new Error("REFUSED: test site must be a local loopback URL");
  }
  return value;
}

function fixtureIds(runId) {
  if (typeof runId !== "string" || !/^dish:it-[a-z0-9-]{8,50}$/.test(runId)) {
    throw new Error("REFUSED: invalid integration fixture id");
  }
  return [runId, runId + "-d"];
}

// Must be self-contained: the same function runs inside Playwright's page.
function replaceFixtures(snapshot, allowed, replacement) {
  if (!snapshot || snapshot.version !== 1 || !Array.isArray(snapshot.items)) {
    throw new Error("REFUSED: invalid recipe snapshot; no data was written");
  }
  if (!Array.isArray(allowed) || !Array.isArray(replacement) ||
      replacement.some(item => !item || !allowed.includes(item.id)) ||
      new Set(replacement.map(item => item.id)).size !== replacement.length) {
    throw new Error("REFUSED: attempted edit outside current run fixtures");
  }
  const keep = snapshot.items.filter(item => !allowed.includes(item?.id));
  // Discarding existing undo data could lose an unrelated edit; retain it.
  return { ...snapshot, items: [...keep, ...replacement] };
}

function cleanupUrl(projectUrl, accountId, ids) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(accountId)) {
    throw new Error("REFUSED: invalid staging account id");
  }
  if (!Array.isArray(ids) || ids.length !== 2 ||
      fixtureIds(ids[0])[1] !== ids[1]) {
    throw new Error("REFUSED: cleanup must target the two exact run fixtures");
  }
  const url = new URL("/rest/v1/user_dishes", projectUrl);
  url.searchParams.set("user_id", "eq." + accountId);
  url.searchParams.set("dish_id", "in.(" + ids.join(",") + ")");
  return url.href;
}

function makeFixtureRecipe(id, name, grams = 150) {
  const dishes = require("../dish-logic.js");
  const { recipe } = dishes.buildRecipe({
    ru: name, de: name, portionMode: "count", portions: 1,
    ingredients: [{ name: "Synthetic test ingredient", grams, per100: { kcal: 100, p: 10, fat: 4, carb: 6 } }]
  });
  if (!recipe || !/^dish:it-[a-z0-9-]+$/.test(id)) throw new Error("REFUSED: invalid recipe fixture");
  return { ...recipe, id };
}

module.exports = { localSite, fixtureIds, replaceFixtures, cleanupUrl, makeFixtureRecipe };

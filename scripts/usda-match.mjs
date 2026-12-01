#!/usr/bin/env node
/* Find the best SR Legacy records for the pilot mapping. Read-only helper. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const datasetPath = process.argv[2];
if (!datasetPath) { console.error("usage: node scripts/usda-match.mjs <json>"); process.exit(2); }

const data = JSON.parse(fs.readFileSync(datasetPath, "utf8"));
const foods = data.SRLegacyFoods;
const mapping = JSON.parse(fs.readFileSync(path.join(root, "data/usda-mapping.json"), "utf8"));

const normalize = value => value.toLowerCase().replace(/[^a-z0-9%]+/g, " ").trim();
const tokens = value => normalize(value).split(" ").filter(Boolean);

for (const item of mapping.products) {
  const query = normalize(item.query);
  const queryTokens = tokens(item.query);
  const scored = [];
  for (const food of foods) {
    const description = normalize(food.description);
    let score = 0;
    for (const token of queryTokens) if (description.includes(token)) score++;
    score = score / queryTokens.length;
    if (description === query) score += 1;
    if (score >= 0.55) scored.push({ score, description: food.description, fdcId: food.fdcId, ndb: food.ndbNumber });
  }
  scored.sort((a, b) => b.score - a.score);
  console.log("\n# " + item.id + "  query=" + item.query);
  for (const row of scored.slice(0, 4)) console.log(`  ${row.score.toFixed(2)}  ${row.fdcId}  ${row.description}`);
}

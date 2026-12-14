#!/usr/bin/env node
/*
  Reproducible USDA FoodData Central import for MELORA.

  Preferred (no API limits):
    node scripts/import-usda.mjs --dataset <FoodData_Central_sr_legacy_food_json_2018-04.json>

  API mode (fallback):
    USDA_API_KEY=DEMO_KEY node scripts/import-usda.mjs

  Reads data/usda-mapping.json (explicit fdcId), extracts a fixed nutrient set
  per 100 g and writes food-nutrients.js. Missing nutrients are omitted.
*/

import fs from "node:fs";
import { serializeNutrients } from "./serialize-nutrients.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mapping = JSON.parse(fs.readFileSync(path.join(root, "data/usda-mapping.json"), "utf8"));
const retrievedAt = new Date().toISOString().slice(0, 10);
const apiKey = process.env.USDA_API_KEY || "DEMO_KEY";
const datasetArg = process.argv.indexOf("--dataset");
const datasetPath = datasetArg > -1 ? process.argv[datasetArg + 1] : null;

const NUTRIENTS = {
  "320": ["vitaminA", "µg"], "323": ["vitaminE", "mg"], "328": ["vitaminD", "µg"], "430": ["vitaminK1", "µg"],
  "401": ["vitaminC", "mg"], "404": ["thiamin", "mg"], "405": ["riboflavin", "mg"], "406": ["niacin", "mg"],
  "410": ["pantothenicAcid", "mg"], "415": ["vitaminB6", "mg"], "418": ["vitaminB12", "µg"], "417": ["folate", "µg"], "435": ["folateDFE", "µg"],
  "421": ["choline", "mg"],
  "301": ["calcium", "mg"], "303": ["iron", "mg"], "304": ["magnesium", "mg"], "305": ["phosphorus", "mg"],
  "306": ["potassium", "mg"], "307": ["sodium", "mg"], "309": ["zinc", "mg"], "312": ["copper", "mg"],
  "315": ["manganese", "mg"], "317": ["selenium", "µg"],
  "501": ["tryptophan", "g"], "502": ["threonine", "g"], "503": ["isoleucine", "g"], "504": ["leucine", "g"],
  "505": ["lysine", "g"], "506": ["methionine", "g"], "507": ["cystine", "g"], "508": ["phenylalanine", "g"],
  "509": ["tyrosine", "g"], "510": ["valine", "g"], "511": ["arginine", "g"], "512": ["histidine", "g"],
  "513": ["alanine", "g"], "514": ["asparticAcid", "g"], "515": ["glutamicAcid", "g"], "516": ["glycine", "g"],
  "517": ["proline", "g"], "518": ["serine", "g"],
  "606": ["saturatedFat", "g"], "645": ["monounsaturatedFat", "g"], "646": ["polyunsaturatedFat", "g"],
  "601": ["cholesterol", "mg"], "605": ["transFat", "g"], "851": ["omega3ALA", "g"], "629": ["omega3EPA", "g"],
  "621": ["omega3DHA", "g"],
  "291": ["fiber", "g"], "269": ["sugars", "g"], "255": ["water", "g"]
};

const GROUPS = {
  vitamins: ["vitaminA", "vitaminC", "vitaminD", "vitaminE", "vitaminK1", "thiamin", "riboflavin", "niacin", "pantothenicAcid", "vitaminB6", "vitaminB12", "folate", "folateDFE", "choline"],
  minerals: ["calcium", "iron", "magnesium", "phosphorus", "potassium", "sodium", "zinc", "copper", "manganese", "selenium"],
  aminoAcids: ["tryptophan", "threonine", "isoleucine", "leucine", "lysine", "methionine", "cystine", "phenylalanine", "tyrosine", "valine", "arginine", "histidine", "alanine", "asparticAcid", "glutamicAcid", "glycine", "proline", "serine"],
  fattyAcids: ["saturatedFat", "monounsaturatedFat", "polyunsaturatedFat", "transFat", "omega3ALA", "omega3EPA", "omega3DHA", "cholesterol"],
  other: ["fiber", "sugars", "water"]
};

const round = value => Number(value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : value >= 1 ? 2 : 3));

function extract(food) {
  const values = {};
  for (const entry of food.foodNutrients || []) {
    const number = String(entry.nutrient?.number ?? entry.nutrientNumber ?? "");
    const target = NUTRIENTS[number];
    if (!target) continue;
    const amount = Number(entry.amount ?? entry.value);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const [key, unit] = target;
    if (!values[key]) values[key] = { value: round(amount), unit };
  }
  const groups = {};
  for (const [group, keys] of Object.entries(GROUPS)) {
    const rows = keys.filter(key => values[key]).map(key => [key, values[key]]);
    if (rows.length) groups[group] = Object.fromEntries(rows);
  }
  return groups;
}

async function fetchFood(fdcId) {
  const url = new URL("https://api.nal.usda.gov/fdc/v1/food/" + fdcId);
  url.searchParams.set("api_key", apiKey);
  const response = await fetch(url);
  if (!response.ok) throw new Error("USDA food request failed: " + response.status);
  return response.json();
}

let byFdcId = null;
if (datasetPath) {
  const data = JSON.parse(fs.readFileSync(datasetPath, "utf8"));
  byFdcId = new Map(data.SRLegacyFoods.map(food => [food.fdcId, food]));
}

const entries = {};
const report = { retrievedAt, provider: mapping.provider, license: mapping.license, source: datasetPath ? "SR Legacy dataset 2018-04" : "FDC API", imported: [], skipped: [] };

for (const item of mapping.products) {
  try {
    let food;
    if (byFdcId) {
      food = byFdcId.get(item.fdcId);
      if (!food) { report.skipped.push({ id: item.id, reason: "fdcId not found in dataset" }); continue; }
    } else {
      await new Promise(resolve => setTimeout(resolve, 400));
      food = await fetchFood(item.fdcId);
    }
    const groups = extract(food);
    if (!Object.keys(groups).length) { report.skipped.push({ id: item.id, reason: "no nutrients" }); continue; }
    entries[item.id] = {
      source: {
        provider: "USDA FoodData Central",
        fdcId: food.fdcId,
        ndbNumber: food.ndbNumber ? String(food.ndbNumber) : null,
        description: food.description,
        dataType: food.dataType || "SR Legacy",
        license: mapping.license,
        retrievedAt
      },
      basis: { amount: 100, unit: "g" },
      groups
    };
    report.imported.push({ id: item.id, fdcId: food.fdcId, description: food.description, groups: Object.keys(groups) });
  } catch (error) {
    report.skipped.push({ id: item.id, reason: error.message });
  }
}

const header = `/* Generated by scripts/import-usda.mjs. Do not edit by hand.
   Source: USDA FoodData Central, SR Legacy (public domain, CC0). Retrieved ${retrievedAt}.
   Values are per 100 g; missing nutrients are omitted, never zero-filled. */\n`;
fs.writeFileSync(path.join(root, "food-nutrients.js"), header + "window.MELORA_NUTRIENTS = " + serializeNutrients(entries) + ";\n", "utf8");
fs.mkdirSync(path.join(root, "reports"), { recursive: true });
fs.writeFileSync(path.join(root, "reports/usda-import-report.json"), JSON.stringify(report, null, 2) + "\n", "utf8");

console.log(JSON.stringify({ imported: report.imported.length, skipped: report.skipped.length, skippedIds: report.skipped.map(item => item.id) }, null, 1));

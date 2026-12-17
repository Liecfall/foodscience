#!/usr/bin/env node
/*
  Adds the foods listed in data/usda-additions.json to food-data.js and food-nutrients.js.
  Existing products and profiles are never touched; a rerun adds nothing.

    node scripts/add-usda-foods.mjs --dataset <FoodData_Central_sr_legacy_food_json_2018-04.json>
*/
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { extract } from "./usda-extract.mjs";
import { serializeNutrients } from "./serialize-nutrients.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const datasetArg = process.argv.indexOf("--dataset");
if (datasetArg < 0 || !process.argv[datasetArg + 1]) { console.error("usage: add-usda-foods.mjs --dataset <json>"); process.exit(2); }
const dataset = JSON.parse(fs.readFileSync(process.argv[datasetArg + 1], "utf8"));
const byFdcId = new Map(dataset.SRLegacyFoods.map(food => [food.fdcId, food]));
const { products, retrievedAt } = JSON.parse(fs.readFileSync(path.join(root, "data/usda-additions.json"), "utf8"));
const license = "Public domain (CC0 1.0)";

const read = file => fs.readFileSync(path.join(root, file), "utf8");
const context = { window: {} };
vm.runInNewContext(read("food-data.js"), context);
const known = new Set(context.window.MELORALAB_FOODS.map(row => row[0]));
const knownNames = new Set(context.window.MELORALAB_FOODS.map(row => row[3].toLowerCase()));
vm.runInNewContext(read("food-nutrients.js"), context);
const nutrients = context.window.MELORA_NUTRIENTS;

const amount = (food, number) => {
  const entry = (food.foodNutrients || []).find(item => String(item.nutrient?.number) === number);
  return entry ? Number(entry.amount) : 0;
};
const round2 = value => Number(value.toFixed(2));
const rows = [];
let profiles = 0;

for (const item of products) {
  const id = "usda-" + item.fdcId;
  if (known.has(id)) continue;
  const food = byFdcId.get(item.fdcId);
  if (!food) throw new Error("fdcId not in dataset: " + item.fdcId);
  if (knownNames.has(item.ru.toLowerCase())) throw new Error("Russian name already in catalog: " + item.ru);
  const ru = (item.noteRu ? item.noteRu + " " : "") + "Справочное значение USDA FoodData Central, SR Legacy, FDC " + item.fdcId + "; на 100 г.";
  const de = (item.noteDe ? item.noteDe + " " : "") + "Referenzwert aus USDA FoodData Central, SR Legacy, FDC " + item.fdcId + "; je 100 g.";
  rows.push([id, item.cat, item.emoji, item.ru, item.de,
    round2(amount(food, "203")), round2(amount(food, "204")), round2(amount(food, "205")), Math.round(amount(food, "208")), ru, de]);
  const groups = extract(food);
  if (Object.keys(groups).length && !nutrients[id]) {
    nutrients[id] = {
      source: { provider: "USDA FoodData Central", fdcId: food.fdcId, ndbNumber: food.ndbNumber ? String(food.ndbNumber) : null,
        description: food.description, dataType: food.dataType || "SR Legacy", license, retrievedAt },
      basis: { amount: 100, unit: "g" },
      groups
    };
    profiles++;
  }
}

if (rows.length) {
  const file = path.join(root, "food-data.js");
  let text = fs.readFileSync(file, "utf8");
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const marker = eol + "];" + eol + "foods.push(...moreFoods.map(";
  if (text.split(marker).length !== 2) throw new Error("moreFoods end marker not found exactly once");
  const added = rows.map(row => "," + eol + JSON.stringify(row)).join("");
  fs.writeFileSync(file, text.replace(marker, () => added + marker), "utf8");

  const nutrientFile = path.join(root, "food-nutrients.js");
  const old = fs.readFileSync(nutrientFile, "utf8");
  const header = old.slice(0, old.indexOf("window.MELORA_NUTRIENTS"));
  fs.writeFileSync(nutrientFile, header + "window.MELORA_NUTRIENTS = " + serializeNutrients(nutrients) + ";\n", "utf8");
}
console.log(JSON.stringify({ addedProducts: rows.length, addedProfiles: profiles }));

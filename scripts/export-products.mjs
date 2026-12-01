#!/usr/bin/env node
/* Export current product ids and names for matching against external databases. */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "food-data.js"), "utf8"), context);
const foods = context.window.MELORALAB_FOODS;
const rows = foods.map(food => ({
  id: food[0],
  cat: food[1],
  ru: food[3],
  de: food[4]
}));
fs.mkdirSync(path.join(root, "data"), { recursive: true });
fs.writeFileSync(path.join(root, "data/products-index.json"), JSON.stringify(rows, null, 2) + "\n", "utf8");
console.log(JSON.stringify({ products: rows.length, sample: rows.slice(0, 5) }, null, 1));

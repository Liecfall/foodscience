"use strict";
const fs = require("fs");
const file = "C:/Users/chill zone/Documents/Codex/2026-11-27/foodscience-design-refresh/data/usda-mapping.json";
const mapping = JSON.parse(fs.readFileSync(file, "utf8"));
const extra = {
  yogurt: [171284, "Yogurt, plain, whole milk"],
  cucumber: [168409, "Cucumber, with peel, raw"],
  pear: [169118, "Pears, raw"],
  strawberry: [167762, "Strawberries, raw"],
  blueberry: [171711, "Blueberries, raw"],
  raspberry: [167755, "Raspberries, raw"],
  grapes: [174683, "Grapes, red or green (European type, such as Thompson seedless), raw"],
  kiwi: [168153, "Kiwifruit, green, raw"],
  watermelon: [167765, "Watermelon, raw"],
  lemon: [167746, "Lemons, raw, without peel"],
  avocado: [171705, "Avocados, raw, all commercial varieties"],
  pineapple: [169124, "Pineapple, raw, all varieties"],
  onion: [170000, "Onions, raw"],
  bellpepper: [170108, "Peppers, sweet, red, raw"],
  spinach: [168462, "Spinach, raw"],
  lettuce: [169248, "Lettuce, iceberg (includes crisphead types), raw"],
  mushrooms: [169251, "Mushrooms, white, raw"],
  zucchini: [169291, "Squash, summer, zucchini, includes skin, raw"],
  beef: [168726, "Beef, top sirloin, steak, separable lean and fat, trimmed to 1/8\" fat, all grades, raw"],
  pork: [168249, "Pork, fresh, loin, tenderloin, separable lean only, raw"],
  turkey: [171480, "Turkey, whole, meat only, raw"],
  tuna: [171986, "Fish, tuna, light, canned in water, without salt, drained solids"],
  shrimp: [175179, "Crustaceans, shrimp, raw"],
  cottage_cheese: [172182, "Cheese, cottage, lowfat, 2% milkfat"],
  pasta_dry: [168927, "Pasta, dry, unenriched"],
  quinoa: [168874, "Quinoa, uncooked"],
  bulgur: [170688, "Bulgur, dry"],
  flour: [169761, "Wheat flour, white, all-purpose, unenriched"],
  walnuts: [170187, "Nuts, walnuts, english"],
  peanuts: [172430, "Peanuts, all types, raw"],
  chia: [170554, "Seeds, chia seeds, dried"],
  pumpkin_seeds: [170556, "Seeds, pumpkin and squash seed kernels, dried"],
  sunflower_seeds: [170562, "Seeds, sunflower seed kernels, dried"],
  dark_chocolate: [170273, "Chocolate, dark, 70-85% cacao solids"],
  popcorn: [167959, "Snacks, popcorn, air-popped"]
};
const known = new Set(mapping.products.map(item => item.id));
for (const [id, [fdcId, query]] of Object.entries(extra)) {
  if (!known.has(id)) mapping.products.push({ id, fdcId, query });
}
fs.writeFileSync(file, JSON.stringify(mapping, null, 2) + "\n", "utf8");
console.log("products in USDA mapping:", mapping.products.length);

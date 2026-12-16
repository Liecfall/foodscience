/* MELORA Lab catalog: 8 calculators (5.9 raw-material consumption/shift remainder intentionally excluded). */
window.MELORA_LAB_CALCULATORS = [
  { id: "scaling", category: "formulation", icon: "bi-arrows-angle-expand" },
  { id: "mass-fraction", category: "formulation", icon: "bi-percent" },
  { id: "dilution", category: "formulation", icon: "bi-droplet-half" },
  { id: "dry-matter", category: "balance", icon: "bi-sun" },
  { id: "material-balance", category: "balance", icon: "bi-arrow-left-right" },
  { id: "yield", category: "balance", icon: "bi-graph-up-arrow" },
  { id: "raw-material", category: "balance", icon: "bi-box-seam" },
  { id: "cost", category: "economy", icon: "bi-currency-euro" }
];

window.MELORA_LAB_CATEGORIES = [
  { key: "formulation", ru: "Рецептуры и концентрации", de: "Rezepturen und Konzentrationen" },
  { key: "balance", ru: "Масса и баланс", de: "Masse und Bilanz" },
  { key: "economy", ru: "Экономика", de: "Wirtschaftlichkeit" }
];

window.MELORA_LAB_EXAMPLES = {
  scaling: { baseMass: "10", baseUnit: "kg", targetMass: "50", targetUnit: "kg", ingredients: [{ name: { ru: "Вода", de: "Wasser" }, mass: "6", unit: "kg" }, { name: { ru: "Соль", de: "Salz" }, mass: "200", unit: "g" }, { name: { ru: "Мука", de: "Mehl" }, mass: "3,8", unit: "kg" }] },
  "mass-fraction": { componentMass: "200", componentUnit: "g", totalMass: "10", totalUnit: "kg", targetPercent: "" },
  dilution: { solutionMass: "10", solutionUnit: "kg", initialPercent: "20", addedWater: "10", addedWaterUnit: "kg", solution2Mass: "", solution2Unit: "kg", secondPercent: "", targetPercent: "" },
  "dry-matter": { productMass: "100", productUnit: "kg", moisture: "80", targetMoisture: "" },
  "material-balance": { inputs: "100", inputsUnit: "kg", additional: "0", additionalUnit: "kg", product: "85", productUnit: "kg", waste: "10", wasteUnit: "kg", residual: "3", residualUnit: "kg" },
  yield: { inputMass: "100", inputUnit: "kg", outputMass: "85", outputUnit: "kg", addedMass: "0", addedUnit: "kg" },
  "raw-material": { targetOutput: "85", targetUnit: "kg", yieldPercent: "85" },
  cost: { ingredients: [{ name: { ru: "Мука", de: "Mehl" }, mass: "2", unit: "kg", price: "5" }, { name: { ru: "Масло", de: "Öl" }, mass: "3", unit: "kg", price: "2" }], additionalCost: "4", outputMass: "4", outputUnit: "kg", unitCount: "20" }
};

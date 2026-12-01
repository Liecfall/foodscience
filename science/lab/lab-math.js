/* MELORA Lab — pure mathematical functions. Masses are kilograms, money EUR. No DOM. */
(function () {
  "use strict";
  var EPS = 1e-9;

  function positive(value, name) {
    if (typeof value !== "number" || !Number.isFinite(value)) throw new TypeError(name + ": invalid number");
    if (value <= 0) throw new RangeError(name + ": must be positive");
    return value;
  }

  function nonNegative(value, name) {
    if (typeof value !== "number" || !Number.isFinite(value)) throw new TypeError(name + ": invalid number");
    if (value < 0) throw new RangeError(name + ": must not be negative");
    return value;
  }

  function percent(value, name, allowHundred) {
    if (typeof value !== "number" || !Number.isFinite(value)) throw new TypeError(name + ": invalid percent");
    if (value < 0 || value > (allowHundred === false ? 100 - EPS : 100)) throw new RangeError(name + ": percent out of range");
    return value;
  }

  /* 5.1 Recipe scaling */
  function scaleRecipe(baseMass, targetMass, ingredients) {
    positive(baseMass, "baseMass");
    positive(targetMass, "targetMass");
    if (!Array.isArray(ingredients) || !ingredients.length) throw new TypeError("ingredients: empty");
    var factor = targetMass / baseMass;
    var baseSum = ingredients.reduce(function (sum, item) { return sum + nonNegative(item.mass, "ingredient.mass"); }, 0);
    var rows = ingredients.map(function (item) {
      nonNegative(item.mass, "ingredient.mass");
      return { name: item.name || "", mass: item.mass * factor };
    });
    var total = rows.reduce(function (sum, item) { return sum + item.mass; }, 0);
    return { factor: factor, rows: rows, total: total, target: targetMass, difference: total - targetMass, baseMismatch: baseSum - baseMass };
  }

  /* 5.2 Mass fraction and reverse */
  function massFraction(componentMass, totalMass) {
    nonNegative(componentMass, "componentMass");
    positive(totalMass, "totalMass");
    if (componentMass > totalMass) throw new RangeError("componentMass: exceeds total mass");
    return { percent: componentMass / totalMass * 100, componentMass: componentMass, totalMass: totalMass };
  }
  function massForFraction(percentValue, totalMass) {
    percent(percentValue, "percent");
    positive(totalMass, "totalMass");
    return { componentMass: percentValue / 100 * totalMass, percent: percentValue, totalMass: totalMass };
  }

  /* 5.3 Mixing and dilution (mass balance of solute) */
  function mixSolutions(massA, percentA, massB, percentB) {
    positive(massA, "massA");
    percent(percentA, "percentA");
    positive(massB, "massB");
    percent(percentB, "percentB");
    var solute = massA * percentA / 100 + massB * percentB / 100;
    var total = massA + massB;
    return { soluteMass: solute, totalMass: total, percent: solute / total * 100 };
  }

  function dilutedConcentration(solutionMass, concentrationPercent, addedWaterMass) {
    positive(solutionMass, "solutionMass");
    percent(concentrationPercent, "concentration");
    nonNegative(addedWaterMass, "addedWaterMass");
    var solute = solutionMass * concentrationPercent / 100;
    var total = solutionMass + addedWaterMass;
    return { soluteMass: solute, totalMass: total, percent: solute / total * 100 };
  }
  function waterToReachConcentration(solutionMass, initialPercent, targetPercent) {
    positive(solutionMass, "solutionMass");
    percent(initialPercent, "initialPercent");
    positive(targetPercent, "targetPercent");
    if (targetPercent >= initialPercent) throw new RangeError("targetPercent: must be below initialPercent");
    var solute = solutionMass * initialPercent / 100;
    var finalMass = solute / (targetPercent / 100);
    return { waterMass: finalMass - solutionMass, finalMass: finalMass, soluteMass: solute };
  }

  /* 5.4 Dry matter and moisture */
  function dryMatter(productMass, moisturePercent) {
    positive(productMass, "productMass");
    percent(moisturePercent, "moisturePercent");
    var water = productMass * moisturePercent / 100;
    var dry = productMass - water;
    return { dryMass: dry, waterMass: water, dryPercent: 100 - moisturePercent, productMass: productMass };
  }
  function massAfterWaterRemoval(productMass, moisturePercent, targetMoisturePercent) {
    var base = dryMatter(productMass, moisturePercent);
    percent(targetMoisturePercent, "targetMoisturePercent");
    if (targetMoisturePercent >= moisturePercent) throw new RangeError("targetMoisturePercent: must be below current moisture");
    var finalMass = base.dryMass / (1 - targetMoisturePercent / 100);
    return { finalMass: finalMass, removedWater: productMass - finalMass, dryMass: base.dryMass };
  }

  /* 5.5 Material balance */
  function materialBalance(inputs) {
    var sum = function (list) { return (list || []).reduce(function (total, item) { return total + nonNegative(item.mass, "mass"); }, 0); };
    var incoming = sum(inputs.inputs);
    var additional = sum(inputs.additional);
    var product = sum(inputs.product);
    var waste = sum(inputs.waste);
    var residual = sum(inputs.residual);
    var totalIn = incoming + additional;
    var totalOut = product + waste + residual;
    return {
      totalIn: totalIn,
      totalOut: totalOut,
      difference: totalIn - totalOut,
      unexplained: totalIn - totalOut,
      balanced: Math.abs(totalIn - totalOut) < 1e-6
    };
  }

  /* 5.6 Yield and loss */
  function yieldAndLoss(inputMass, outputMass, addedMass) {
    positive(inputMass, "inputMass");
    nonNegative(outputMass, "outputMass");
    var added = addedMass == null ? 0 : nonNegative(addedMass, "addedMass");
    var totalIn = inputMass + added;
    return {
      totalIn: totalIn,
      outputMass: outputMass,
      yieldPercent: outputMass / totalIn * 100,
      difference: totalIn - outputMass,
      addedMass: added,
      exceedsInput: outputMass > totalIn
    };
  }

  /* 5.7 Raw material requirement */
  function rawMaterialNeed(targetOutput, yieldPercent) {
    positive(targetOutput, "targetOutput");
    positive(yieldPercent, "yieldPercent");
    if (yieldPercent > 100) throw new RangeError("yieldPercent: must not exceed 100");
    var input = targetOutput / (yieldPercent / 100);
    return { inputMass: input, targetOutput: targetOutput, losses: input - targetOutput, yieldPercent: yieldPercent };
  }

  /* 5.8 Cost */
  function cost(ingredients, additionalCost, outputMass, unitCount) {
    if (!Array.isArray(ingredients) || !ingredients.length) throw new TypeError("ingredients: empty");
    var materialCost = ingredients.reduce(function (sum, item) {
      nonNegative(item.mass, "ingredient.mass");
      nonNegative(item.pricePerKg, "ingredient.pricePerKg");
      return sum + item.mass * item.pricePerKg;
    }, 0);
    var additional = additionalCost == null ? 0 : nonNegative(additionalCost, "additionalCost");
    positive(outputMass, "outputMass");
    var total = materialCost + additional;
    var result = {
      materialCost: materialCost,
      additionalCost: additional,
      totalCost: total,
      costPerKg: total / outputMass
    };
    if (unitCount != null) {
      positive(unitCount, "unitCount");
      if (!Number.isInteger(unitCount)) throw new RangeError("unitCount: must be an integer");
      result.costPerUnit = total / unitCount;
      result.unitCount = unitCount;
    }
    return result;
  }

  window.MeloraLabMath = {
    scaleRecipe: scaleRecipe,
    massFraction: massFraction,
    massForFraction: massForFraction,
    mixSolutions: mixSolutions,
    dilutedConcentration: dilutedConcentration,
    waterToReachConcentration: waterToReachConcentration,
    dryMatter: dryMatter,
    massAfterWaterRemoval: massAfterWaterRemoval,
    materialBalance: materialBalance,
    yieldAndLoss: yieldAndLoss,
    rawMaterialNeed: rawMaterialNeed,
    cost: cost
  };
})();

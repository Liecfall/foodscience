/* MELORA Lab — units, parsing, validation, formatting. No DOM dependencies. */
(function () {
  "use strict";
  var MASS_TO_KG = { g: 0.001, kg: 1, t: 1000 };
  var TIME_TO_MIN = { min: 1, h: 60 };
  var MAX_MASS_KG = 1e9;
  var MAX_MONEY = 1e12;

  function parseNumber(input) {
    if (typeof input === "number") return input;
    if (input == null) return NaN;
    var text = String(input).trim().replace(/\s+/g, "").replace(",", ".");
    if (!/^[+-]?\d*\.?\d+(?:[eE][+-]?\d+)?$/.test(text)) return NaN;
    return Number(text);
  }

  function toKg(value, unit) {
    if (!(unit in MASS_TO_KG)) throw new RangeError("unknown mass unit");
    return value * MASS_TO_KG[unit];
  }

  function fromKg(valueKg, unit) {
    if (!(unit in MASS_TO_KG)) throw new RangeError("unknown mass unit");
    return valueKg / MASS_TO_KG[unit];
  }

  function toMinutes(value, unit) {
    if (!(unit in TIME_TO_MIN)) throw new RangeError("unknown time unit");
    return value * TIME_TO_MIN[unit];
  }

  function validateNumber(value, options) {
    options = options || {};
    if (typeof value !== "number" || !Number.isFinite(value)) return { ok: false, code: "invalid_number" };
    if (options.min != null && value < options.min) return { ok: false, code: options.code || "too_small" };
    if (options.max != null && value > options.max) return { ok: false, code: "too_large" };
    if (options.integer && !Number.isInteger(value)) return { ok: false, code: "not_integer" };
    return { ok: true, value: value };
  }

  function validateMass(value, unit) {
    var parsed = parseNumber(value);
    var checked = validateNumber(parsed, { min: 0, max: Number.MAX_SAFE_INTEGER });
    if (!checked.ok) return checked;
    if (!(unit in MASS_TO_KG)) return { ok: false, code: "incompatible_unit" };
    var kg = toKg(parsed, unit);
    if (kg > MAX_MASS_KG) return { ok: false, code: "too_large" };
    return { ok: true, value: kg, unit: unit, display: parsed };
  }

  function validatePercent(value, options) {
    options = options || {};
    var parsed = parseNumber(value);
    var checked = validateNumber(parsed, { min: options.allowZero === false ? 0.000001 : 0, max: 100, code: "invalid_percent" });
    return checked.ok ? { ok: true, value: parsed } : checked;
  }

  function validateMoney(value) {
    var parsed = parseNumber(value);
    return validateNumber(parsed, { min: 0, max: MAX_MONEY, code: "invalid_money" });
  }

  function formatNumber(value, lang, digits) {
    if (!Number.isFinite(value)) return "—";
    var locale = lang === "de" ? "de-DE" : "ru-RU";
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits == null ? 0 : digits,
      maximumFractionDigits: digits == null ? 4 : digits
    }).format(value);
  }

  function formatMass(valueKg, lang, digits) {
    if (!Number.isFinite(valueKg)) return "—";
    var unit = lang === "de" ? { t: " t", kg: " kg", g: " g" } : { t: " т", kg: " кг", g: " г" };
    if (Math.abs(valueKg) >= 1000) return formatNumber(valueKg / 1000, lang, digits == null ? 3 : digits) + unit.t;
    if (Math.abs(valueKg) >= 1) return formatNumber(valueKg, lang, digits == null ? 3 : digits) + unit.kg;
    return formatNumber(valueKg * 1000, lang, digits == null ? 1 : digits) + unit.g;
  }

  window.MeloraLabFormat = {
    MASS_TO_KG: MASS_TO_KG,
    TIME_TO_MIN: TIME_TO_MIN,
    MAX_MASS_KG: MAX_MASS_KG,
    parseNumber: parseNumber,
    toKg: toKg,
    fromKg: fromKg,
    toMinutes: toMinutes,
    validateNumber: validateNumber,
    validateMass: validateMass,
    validatePercent: validatePercent,
    validateMoney: validateMoney,
    formatNumber: formatNumber,
    formatMass: formatMass
  };
})();

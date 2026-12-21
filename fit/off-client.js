(function (root) {
  "use strict";

  // Open Food Facts, only after a click and a consent (docs/fit/ARCHITECTURE-ADDENDUM.md §2).
  // The answer is untrusted: named fields only, strings cut, no images.
  const store = root.MeloraFitStore || (typeof require === "function" ? require("./fit-store.js") : null);

  const HOST = "https://world.openfoodfacts.org";
  const CACHE_KEY = "melora-fit-off-cache-v1";
  const CONSENT_KEY = "melora-fit-off-consent-v1";
  const CACHE_MS = 7 * 24 * 60 * 60 * 1000;
  const CACHE_SIZE = 50;
  const GAP_MS = 4000; // Their limit is 15 reads a minute for one address.
  const TIMEOUT_MS = 8000;
  const TEXT_FIELDS = { product_name: 80, product_name_de: 80, product_name_ru: 80, brands: 60, product_quantity_unit: 4, serving_quantity_unit: 4, ingredients_text: 2000, ingredients_text_de: 2000, ingredients_text_ru: 2000 };
  const NUTRIENTS = { kcal: "energy-kcal_100g", kj: "energy-kj_100g", fat: "fat_100g", satFat: "saturated-fat_100g", carb: "carbohydrates_100g", sugar: "sugars_100g", fiber: "fiber_100g", protein: "proteins_100g", salt: "salt_100g", sodium: "sodium_100g" };
  const FIELDS = ["code", ...Object.keys(TEXT_FIELDS), "serving_quantity", "nutriments"];

  const url = gtin => HOST + "/api/v2/product/" + encodeURIComponent(gtin) + ".json?fields=" + FIELDS.join(",");
  const page = gtin => HOST + "/product/" + encodeURIComponent(gtin);

  const text = (value, max) => typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
  function number(value) {
    const amount = typeof value === "string" && value.trim() ? Number(value) : value;
    return typeof amount === "number" && Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 1000) / 1000 : null;
  }

  // Only what is used, so nothing else reaches the cache.
  function pick(product) {
    const raw = {};
    for (const [field, max] of Object.entries(TEXT_FIELDS)) raw[field] = text(product[field], max);
    raw.serving_quantity = number(product.serving_quantity);
    const nutriments = product.nutriments && typeof product.nutriments === "object" ? product.nutriments : {};
    raw.nutriments = {};
    for (const [field, source] of Object.entries(NUTRIENTS)) raw.nutriments[field] = number(nutriments[source]);
    raw.nutriments.kj ??= number(nutriments.energy_100g); // Their plain "energy" is in kJ.
    return raw;
  }

  function toProduct(raw, language) {
    const local = field => raw[field + "_" + language] || raw[field] || "";
    const liquid = raw.product_quantity_unit === "ml" || raw.serving_quantity_unit === "ml";
    const serving = raw.serving_quantity > 0 && raw.serving_quantity <= 5000 ? raw.serving_quantity : null;
    return {
      name: local("product_name"), brand: raw.brands.split(",")[0].trim(), basis: liquid ? "100ml" : "100g",
      servingSize: serving, servingUnit: liquid ? "ml" : "g",
      values: { ...raw.nutriments }, ingredients: local("ingredients_text")
    };
  }

  const key = (name, scope) => store.scoped(name, scope);

  function consented(storage, scope) {
    try { return storage.getItem(key(CONSENT_KEY, scope)) === "1"; } catch { return false; }
  }

  function consent(storage, scope) {
    try { storage.setItem(key(CONSENT_KEY, scope), "1"); return true; } catch { return false; }
  }

  // Withdraws the consent and drops the stored answers: they show which products were looked up.
  function forget(storage, scope) {
    try {
      storage.removeItem(key(CONSENT_KEY, scope));
      storage.removeItem(key(CACHE_KEY, scope));
      return true;
    } catch {
      return false;
    }
  }

  function readCache(storage, scope) {
    try {
      const value = JSON.parse(storage.getItem(key(CACHE_KEY, scope)));
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch {
      return {};
    }
  }

  function writeCache(storage, scope, cache) {
    const newest = Object.entries(cache).sort((a, b) => b[1].at - a[1].at).slice(0, CACHE_SIZE);
    try { storage.setItem(key(CACHE_KEY, scope), JSON.stringify(Object.fromEntries(newest))); } catch { /* A full store only costs a repeated request. */ }
  }

  function createClient({ fetch, storage, now = Date.now, wait = ms => new Promise(done => setTimeout(done, ms)), timeout = TIMEOUT_MS }) {
    let last = -Infinity;

    // {status: "found", product, fetchedAt} or {status: "consent" | "notfound" | "busy" | "timeout" | "offline" | "error"}
    async function lookup(gtin, { scope = null, language = "de" } = {}) {
      if (!consented(storage, scope)) return { status: "consent" };
      if (!/^\d{8,14}$/.test(gtin)) return { status: "error" };
      const found = entry => ({ status: "found", product: toProduct(entry.raw, language), fetchedAt: new Date(entry.at).toISOString() });
      const cached = readCache(storage, scope)[gtin];
      if (cached?.raw?.nutriments && now() - cached.at < CACHE_MS) return found(cached);

      // Each request takes its own slot, so two quick clicks cannot go out together.
      last = Math.max(now(), last + GAP_MS);
      if (last > now()) await wait(last - now());
      if (!consented(storage, scope)) return { status: "consent" };

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeout);
      try {
        const response = await fetch(url(gtin), { credentials: "omit", referrerPolicy: "no-referrer", signal: controller.signal });
        if (response.status === 429 || response.status === 503) return { status: "busy" };
        if (response.status !== 200 && response.status !== 404) return { status: "error" };
        let data;
        try {
          data = await response.json();
        } catch {
          return { status: controller.signal.aborted ? "timeout" : "error" };
        }
        if (data?.status === 0) return { status: "notfound" };
        if (data?.status !== 1 || !data.product || typeof data.product !== "object") return { status: "error" };
        const entry = { at: now(), raw: pick(data.product) };
        writeCache(storage, scope, { ...readCache(storage, scope), [gtin]: entry });
        return found(entry);
      } catch {
        return { status: controller.signal.aborted ? "timeout" : "offline" };
      } finally {
        clearTimeout(timer);
      }
    }

    return { lookup };
  }

  const api = { HOST, CACHE_KEY, CONSENT_KEY, url, page, toProduct, consented, consent, forget, createClient };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitOff = api;
})(globalThis);

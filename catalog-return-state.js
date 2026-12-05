(function attachCatalogReturnState(root, createApi) {
  const api = createApi();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.MeloralabCatalogReturnState = api;
})(typeof globalThis === "undefined" ? null : globalThis, function createCatalogReturnStateApi() {
  const KEY = "foodlab-catalog-return-v1";

  function normalize(value) {
    if (!value || typeof value !== "object" || typeof value.query !== "string" || typeof value.category !== "string") return null;
    return {
      query: value.query,
      category: value.category,
      favoritesOnly: value.favoritesOnly === true,
      sortMode: typeof value.sortMode === "string" ? value.sortMode : null,
      scrollY: Number.isFinite(value.scrollY) ? Math.max(0, value.scrollY) : 0,
      cardKey: typeof value.cardKey === "string" ? value.cardKey : "",
      ...(Number.isSafeInteger(value.visibleLimit) && value.visibleLimit > 0 ? { visibleLimit: value.visibleLimit } : {})
    };
  }

  function save(storage, value) {
    const state = normalize(value);
    if (!storage || !state) return false;
    try {
      storage.setItem(KEY, JSON.stringify({ version: 1, ...state }));
      return true;
    } catch {
      return false;
    }
  }

  function read(storage) {
    if (!storage) return null;
    try {
      const saved = JSON.parse(storage.getItem(KEY) || "null");
      return saved?.version === 1 ? normalize(saved) : null;
    } catch {
      return null;
    }
  }

  function clear(storage) {
    try {
      storage?.removeItem(KEY);
    } catch {
      return false;
    }
    return true;
  }

  function take(storage) {
    const state = read(storage);
    if (state) clear(storage);
    return state;
  }

  return { KEY, normalize, save, read, clear, take };
});

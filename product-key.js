(function (root) {
  "use strict";

  /* Canonical product key resolver.
     Accepts "chicken", "catalog:chicken" and percent-encoded variants.
     Returns null for malformed or unknown shapes — never throws. */

  var ID_PATTERN = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;

  function decode(value) {
    try {
      return decodeURIComponent(value);
    } catch {
      return null;
    }
  }

  function resolve(key) {
    if (typeof key !== "string" || !key.trim()) return null;
    var raw = decode(key.trim());
    if (raw === null) return null;
    var id = raw.indexOf("catalog:") === 0 ? raw.slice(8) : raw;
    if (!ID_PATTERN.test(id)) return null;
    return { id: id, key: "catalog:" + id };
  }

  var api = { resolve: resolve, pattern: ID_PATTERN };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraKeys = api;
})(typeof window !== "undefined" ? window : globalThis);

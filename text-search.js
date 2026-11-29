(function (root) {
  "use strict";
  function normalize(text) {
    return String(text ?? "").toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replaceAll("ß", "ss")
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  if (typeof module === "object" && module.exports) module.exports = { normalize };
  else root.MeloralabTextSearch = { normalize };
})(globalThis);

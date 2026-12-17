(function (root) {
  "use strict";

  // The same food kept under two ids (different imports). The catalog keeps both ids so old
  // favorites, diary entries and links still open, but lists only the main one. Same map the
  // reference pages use for canonical links (scripts/build-reference.mjs).
  const aliases = {
    almonds: "almond", coffee: "black_coffee", "broccoli-reference": "broccoli", "carrot-reference": "carrot",
    gouda: "cheese_gouda", "lentils-legumes": "lentils", olive_oil: "oliveoil", "orange-reference": "orange",
    "usda-172336": "rapeseed_oil", "tomato-alias": "tomato"
  };

  const isAlias = id => Object.prototype.hasOwnProperty.call(aliases, id);
  const canonical = id => (isAlias(id) ? aliases[id] : id);

  const api = { aliases, isAlias, canonical };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraAliases = api;
})(typeof window !== "undefined" ? window : globalThis);

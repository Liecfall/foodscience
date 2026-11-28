(function (root) {
  "use strict";

  function normalizeSearch(value) {
    return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replaceAll("ß", "ss").trim();
  }

  function createTeaFinder(teas) {
    const index = teas.map(row => normalizeSearch(row.join(" ")));
    return (query, category = "all") => {
      const search = normalizeSearch(query);
      return teas.filter((tea, indexPosition) =>
        (category === "all" || tea[0] === category) && index[indexPosition].includes(search)
      );
    };
  }

  const api = { createTeaFinder };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabTeaLogic = api;
})(globalThis);

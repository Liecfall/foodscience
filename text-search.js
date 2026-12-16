(function (root) {
  "use strict";
  function normalize(text) {
    return String(text ?? "").toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replaceAll("ß", "ss")
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  // Umlauts are already stripped to a/o/u, so "Haehnchen" must also try "hahnchen".
  function matches(field, word) {
    return field.includes(word) || field.includes(word.replace(/([aou])e/g, "$1"));
  }

  function oneEdit(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    const skipA = a.length >= b.length ? 1 : 0, skipB = b.length >= a.length ? 1 : 0;
    return a === b || a.slice(i + skipA) === b.slice(i + skipB);
  }

  // Typo or word form: one edit against the start of any word. Short words would match anything.
  function near(field, word) {
    return word.length >= 5 && field.split(" ").some(part =>
      [-1, 0, 1].some(shift => oneEdit(word, part.slice(0, word.length + shift))));
  }

  const api = { normalize, matches, near };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabTextSearch = api;
})(globalThis);

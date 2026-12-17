(function (root) {
  "use strict";
  function normalize(text) {
    return String(text ?? "").toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replaceAll("ß", "ss")
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  // Everyday words for products listed under another name. Keys are normalized (no umlauts),
  // values are the stem found in the product names. shortcut: a short hand-kept list, extend as
  // real searches show gaps.
  const SYNONYMS = {
    "картошка": "картофел", "картошку": "картофел", "картошки": "картофел",
    "морковка": "морков", "морковку": "морков", "курица": "курин", "курицу": "курин",
    "овсянка": "овсян", "грибы": "шампиньон", "mohre": "karott", "mohren": "karott", "truthahn": "pute"
  };

  // Umlauts are already stripped to a/o/u, so "Haehnchen" must also try "hahnchen".
  // One or two letters ("Ei") only count at the start of a word, or "ei" would hit "Fleisch".
  function matches(field, word) {
    if (word.length <= 2) return (" " + field).includes(" " + word);
    return field.includes(word) || field.includes(word.replace(/([aou])e/g, "$1"))
      || (SYNONYMS[word] !== undefined && field.includes(SYNONYMS[word]));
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

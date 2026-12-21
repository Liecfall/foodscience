(function (root) {
  "use strict";

  // GS1 check digit: weights 3, 1, 3, 1… from the right over every digit except the last.
  function checkDigit(body) {
    let sum = 0;
    for (let i = 0; i < body.length; i += 1) sum += Number(body[body.length - 1 - i]) * (i % 2 ? 1 : 3);
    return (10 - sum % 10) % 10;
  }
  const valid = code => checkDigit(code.slice(0, -1)) === Number(code.at(-1));

  // UPC-E (number system, six digits, check digit) back to the twelve digits of its UPC-A.
  function expandUpcE(code) {
    const [system, a, b, c, d, e, f, check] = code;
    const body = f <= "2" ? a + b + f + "0000" + c + d + e
      : f === "3" ? a + b + c + "00000" + d + e
        : f === "4" ? a + b + c + d + "00000" + e
          : a + b + c + d + e + "0000" + f;
    return system + body + check;
  }

  // One spelling per product, as Open Food Facts stores it: EAN-8 keeps 8 digits, the rest become 13 (or 14).
  function canonical(digits) {
    const short = digits.replace(/^0+/, "");
    return short.padStart(short.length <= 8 ? 8 : 13, "0");
  }

  // Returns {gtin} or {error: "format" | "length" | "check"}.
  function parse(text) {
    const digits = String(text ?? "").replace(/[\s-]/g, "");
    if (!/^\d+$/.test(digits)) return { error: "format" };
    if (![8, 12, 13, 14].includes(digits.length)) return { error: "length" };
    if (valid(digits)) return { gtin: canonical(digits) };
    if (digits.length === 8 && digits[0] <= "1") {
      const long = expandUpcE(digits);
      if (valid(long)) return { gtin: canonical(long) };
    }
    return { error: "check" };
  }

  const api = { parse, checkDigit, expandUpcE };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitGtin = api;
})(globalThis);

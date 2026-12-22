(function (root) {
  "use strict";

  // Health claims authorised in the EU, quoted from the German text of Regulation (EU) No 432/2012,
  // consolidated version of 20.08.2025. A selection, not the whole list; the Russian is MELORA's translation.
  // They speak about a substance, never about the person's product. An editor should read them before publishing.
  const SOURCE = { url: "https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:02012R0432-20250820" };

  const CONDITIONS = {
    source: {
      ru: "Только для продукта, который по правилам ЕС считается источником этого вещества.",
      de: "Nur für Lebensmittel, die nach EU-Recht als Quelle dieses Stoffs gelten."
    },
    protein: {
      ru: "Только для продукта, который по правилам ЕС считается источником белка.",
      de: "Nur für Lebensmittel, die nach EU-Recht als Proteinquelle gelten."
    },
    creatine: {
      ru: "Эффект заявлен при суточном потреблении 3 г креатина. Только для продуктов для взрослых с интенсивными физическими нагрузками.",
      de: "Die Wirkung gilt bei einer täglichen Aufnahme von 3 g Kreatin. Nur für Lebensmittel für Erwachsene, die sich intensiv körperlich betätigen."
    },
    creatine55: {
      ru: "Только для взрослых старше 55 лет с регулярными силовыми тренировками (не реже трёх раз в неделю); эффект заявлен при 3 г креатина в день.",
      de: "Nur für Erwachsene über 55 Jahre mit regelmäßigem Krafttraining (mindestens dreimal pro Woche); die Wirkung gilt bei 3 g Kreatin täglich."
    },
    dha: {
      ru: "Только для продуктов с не менее 40 мг DHA на 100 г и на 100 ккал; эффект заявлен при 250 мг DHA в день.",
      de: "Nur für Lebensmittel mit mindestens 40 mg DHA je 100 g und je 100 kcal; die Wirkung gilt bei 250 mg DHA täglich."
    },
    epaDha: {
      ru: "Только для источников омега-3 жирных кислот по правилам ЕС; эффект заявлен при 250 мг EPA и DHA в день.",
      de: "Nur für Quellen von Omega-3-Fettsäuren nach EU-Recht; die Wirkung gilt bei 250 mg EPA und DHA täglich."
    }
  };

  const HEART = [["epaDha", "EPA und DHA tragen zu einer normalen Herzfunktion bei", "EPA и DHA способствуют нормальной работе сердца"]];

  // [id, [ru name, de name], aliases, claims [condition, de, ru]]. An alias ending in * also matches longer words.
  const LIST = [
    ["protein", ["Белок", "Eiweiß"], ["белок", "белки", "белка", "протеин*", "eiweiß*", "eiweiss*", "protein*", "whey*"], [
      ["protein", "Proteine tragen zu einer Zunahme an Muskelmasse bei", "Белки способствуют росту мышечной массы"],
      ["protein", "Proteine tragen zur Erhaltung von Muskelmasse bei", "Белки способствуют сохранению мышечной массы"],
      ["protein", "Proteine tragen zur Erhaltung normaler Knochen bei", "Белки способствуют сохранению нормального состояния костей"]
    ]],
    ["creatine", ["Креатин", "Kreatin"], ["креатин", "креатина", "kreatin", "kreatinmonohydrat", "creatine", "creapure"], [
      ["creatine", "Kreatin erhöht die körperliche Leistung bei Schnellkrafttraining im Rahmen kurzzeitiger intensiver körperlicher Betätigung", "Креатин повышает работоспособность при скоростно-силовой нагрузке в коротких интенсивных упражнениях"],
      ["creatine55", "Die tägliche Einnahme von Kreatin kann die Wirkung von Krafttraining auf die Muskelkraft von Erwachsenen über 55 Jahre steigern", "Ежедневный приём креатина может усилить влияние силовых тренировок на мышечную силу у взрослых старше 55 лет"]
    ]],
    ["vitamin-d", ["Витамин D", "Vitamin D"], ["витамин d*", "витамин д*", "vitamin d", "vitamin d2", "vitamin d3", "холекальциферол", "cholecalciferol"], [
      ["source", "Vitamin D trägt zur Erhaltung normaler Knochen bei", "Витамин D способствует сохранению нормального состояния костей"],
      ["source", "Vitamin D trägt zur Erhaltung einer normalen Muskelfunktion bei", "Витамин D способствует сохранению нормальной функции мышц"],
      ["source", "Vitamin D trägt zu einer normalen Funktion des Immunsystems bei", "Витамин D способствует нормальной работе иммунной системы"]
    ]],
    ["vitamin-b12", ["Витамин B12", "Vitamin B12"], ["витамин b12", "витамин в12", "vitamin b12", "b12", "кобаламин", "цианокобаламин", "cobalamin", "cyanocobalamin"], [
      ["source", "Vitamin B12 trägt zu einem normalen Energiestoffwechsel bei", "Витамин B12 способствует нормальному энергетическому обмену"],
      ["source", "Vitamin B12 trägt zu einer normalen Bildung roter Blutkörperchen bei", "Витамин B12 способствует нормальному образованию эритроцитов"],
      ["source", "Vitamin B12 trägt zur Verringerung von Müdigkeit und Ermüdung bei", "Витамин B12 способствует уменьшению усталости и утомления"]
    ]],
    ["vitamin-c", ["Витамин C", "Vitamin C"], ["витамин c", "витамин с", "vitamin c", "аскорбинов*", "ascorbinsäure", "ascorbic"], [
      ["source", "Vitamin C trägt zu einer normalen Funktion des Immunsystems bei", "Витамин C способствует нормальной работе иммунной системы"],
      ["source", "Vitamin C trägt zur Verringerung von Müdigkeit und Ermüdung bei", "Витамин C способствует уменьшению усталости и утомления"],
      ["source", "Vitamin C erhöht die Eisenaufnahme", "Витамин C повышает усвоение железа"]
    ]],
    ["magnesium", ["Магний", "Magnesium"], ["магни*", "magnesium*"], [
      ["source", "Magnesium trägt zur Verringerung von Müdigkeit und Ermüdung bei", "Магний способствует уменьшению усталости и утомления"],
      ["source", "Magnesium trägt zum Elektrolytgleichgewicht bei", "Магний способствует электролитному балансу"],
      ["source", "Magnesium trägt zu einer normalen Muskelfunktion bei", "Магний способствует нормальной функции мышц"]
    ]],
    ["zinc", ["Цинк", "Zink"], ["цинк*", "zink*", "zinc"], [
      ["source", "Zink trägt zu einer normalen Eiweißsynthese bei", "Цинк способствует нормальному синтезу белка"],
      ["source", "Zink trägt zur Erhaltung normaler Haut bei", "Цинк способствует сохранению нормального состояния кожи"],
      ["source", "Zink trägt zu einer normalen Funktion des Immunsystems bei", "Цинк способствует нормальной работе иммунной системы"]
    ]],
    ["iron", ["Железо", "Eisen"], ["железо", "железа", "eisen*", "iron"], [
      ["source", "Eisen trägt zur normalen Bildung von roten Blutkörperchen und Hämoglobin bei", "Железо способствует нормальному образованию эритроцитов и гемоглобина"],
      ["source", "Eisen trägt zu einem normalen Sauerstofftransport im Körper bei", "Железо способствует нормальному переносу кислорода в организме"],
      ["source", "Eisen trägt zur Verringerung von Müdigkeit und Ermüdung bei", "Железо способствует уменьшению усталости и утомления"]
    ]],
    ["calcium", ["Кальций", "Calcium"], ["кальци*", "calcium*", "kalzium*"], [
      ["source", "Calcium trägt zu einer normalen Muskelfunktion bei", "Кальций способствует нормальной функции мышц"],
      ["source", "Calcium wird für die Erhaltung normaler Knochen benötigt", "Кальций необходим для сохранения нормального состояния костей"]
    ]],
    ["potassium", ["Калий", "Kalium"], ["калий", "калия", "kalium", "kaliumcitrat", "kaliumchlorid", "potassium"], [
      ["source", "Kalium trägt zu einer normalen Funktion des Nervensystems bei", "Калий способствует нормальной работе нервной системы"],
      ["source", "Kalium trägt zu einer normalen Muskelfunktion bei", "Калий способствует нормальной функции мышц"]
    ]],
    ["epa-dha", ["EPA и DHA", "EPA und DHA"], ["epa/dha", "dha/epa", "epa+dha", "dha+epa", "epa и dha", "epa und dha"], HEART],
    ["epa", ["EPA", "EPA"], ["epa", "эпк", "эйкозапентаен*", "eicosapentaen*"], HEART],
    ["dha", ["DHA", "DHA"], ["dha", "дгк", "докозагексаен*", "docosahexaen*"], [
      ["dha", "DHA trägt zur Erhaltung einer normalen Gehirnfunktion bei", "DHA способствует сохранению нормальной функции мозга"],
      ["dha", "DHA trägt zur Erhaltung normaler Sehkraft bei", "DHA способствует сохранению нормального зрения"]
    ]],
    ["bcaa", ["BCAA", "BCAA"], ["bcaa", "лейцин", "изолейцин", "валин", "leucin", "isoleucin", "valin"], []],
    ["glutamine", ["Глутамин", "Glutamin"], ["глутамин*", "l-глутамин*", "glutamin*", "l-glutamin*"], []],
    ["beta-alanine", ["Бета-аланин", "Beta-Alanin"], ["бета-аланин*", "beta-alanin*", "β-alanin*"], []],
    ["carnitine", ["L-карнитин", "L-Carnitin"], ["карнитин*", "l-карнитин*", "carnitin*", "l-carnitin*"], []],
    ["citrulline", ["Цитруллин", "Citrullin"], ["цитруллин*", "l-цитруллин*", "citrullin*", "l-citrullin*"], []],
    ["arginine", ["Аргинин", "Arginin"], ["аргинин*", "l-аргинин*", "arginin*", "l-arginin*"], []],
    ["caffeine", ["Кофеин", "Koffein"], ["кофеин*", "koffein*", "coffein*", "caffeine"], []],
    ["taurine", ["Таурин", "Taurin"], ["таурин*", "taurin*"], []],
    ["hmb", ["HMB", "HMB"], ["hmb"], []]
  ];

  const ALL = LIST.map(([id, [ru, de], aliases, claims]) => ({
    id, ru, de, aliases,
    claims: claims.map(([condition, german, russian]) => ({ condition, de: german, ru: russian }))
  }));
  const byId = new Map(ALL.map(item => [item.id, item]));

  const api = { SOURCE, CONDITIONS, ALL, get: id => byId.get(id) || null };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitSupplementData = api;
})(globalThis);

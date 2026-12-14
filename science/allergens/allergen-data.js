/* MELORA Science data: 14 allergen groups of Annex II, Regulation (EU) No 1169/2011. UI: allergen-ui.js */
window.MELORA_ALLERGENS = [
  {
    id: "gluten", number: 1,
    names: { ru: "Злаки, содержащие глютен", de: "Glutenhaltiges Getreide" },
    synonyms: { ru: ["пшеница", "рожь", "ячмень", "овёс", "спельта", "камут"], de: ["Weizen", "Roggen", "Gerste", "Hafer", "Dinkel", "Kamut"] },
    description: {
      ru: "Пшеница, рожь, ячмень, овёс, спельта, камут и их гибриды. Для некоторых производных в приложении II предусмотрены исключения из обязательной маркировки.",
      de: "Weizen, Roggen, Gerste, Hafer, Dinkel, Kamut und deren Hybridformen. Für bestimmte daraus gewonnene Erzeugnisse sieht Anhang II Ausnahmen von der Kennzeichnungspflicht vor."
    },
    examples: { ru: "Хлеб, макароны, пиво, солод, панировка, соусы.", de: "Brot, Teigwaren, Bier, Malz, Panade, Saucen." },
    labeling: { ru: "В составе выделяется: «пшеничная мука», «рожь», «ячмень».", de: "In der Zutatenliste hervorgehoben: „Weizenmehl“, „Roggen“, „Gerste“." }
  },
  {
    id: "crustaceans", number: 2,
    names: { ru: "Ракообразные", de: "Krebstiere" },
    synonyms: { ru: ["креветки", "крабы", "лангусты", "омары", "раки"], de: ["Garnelen", "Krabben", "Langusten", "Hummer", "Flusskrebse"] },
    description: { ru: "Ракообразные и продукты из них.", de: "Krebstiere und daraus gewonnene Erzeugnisse." },
    examples: { ru: "Креветки, крабовое мясо, супы и соусы с морепродуктами.", de: "Garnelen, Krabbenfleisch, Suppen und Saucen mit Meeresfrüchten." },
    labeling: { ru: "Маркируется родовое название: «ракообразные», «креветки».", de: "Die Gattungsbezeichnung wird angegeben: „Krebstiere“, „Garnelen“." }
  },
  {
    id: "eggs", number: 3,
    names: { ru: "Яйца", de: "Eier" },
    synonyms: { ru: ["яичный белок", "яичный желток", "альбумин"], de: ["Eiklar", "Eigelb", "Albumin"] },
    description: { ru: "Яйца и продукты из них.", de: "Eier und daraus gewonnene Erzeugnisse." },
    examples: { ru: "Выпечка, майонез, паста, глазурь.", de: "Backwaren, Mayonnaise, Teigwaren, Glasur." },
    labeling: { ru: "Указывается «яйцо», «яичный белок», «яичный желток».", de: "Angegeben werden „Ei“, „Eiklar“, „Eigelb“." }
  },
  {
    id: "fish", number: 4,
    names: { ru: "Рыба", de: "Fisch" },
    synonyms: { ru: ["рыбный белок", "рыбный соус", "желатин из рыбы"], de: ["Fischeiweiß", "Fischsauce", "Fischgelatine"] },
    description: { ru: "Рыба и продукты из неё, кроме рыбного желатина, используемого как носитель витаминов или каротиноидов.", de: "Fisch und daraus gewonnene Erzeugnisse, ausgenommen Fischgelatine als Träger von Vitaminen oder Carotinoiden." },
    examples: { ru: "Рыба, рыбные соусы, некоторые приправы.", de: "Fisch, Fischsaucen, einige Würzmittel." },
    labeling: { ru: "Указывается вид или «рыба».", de: "Die Art oder „Fisch“ wird angegeben." }
  },
  {
    id: "peanuts", number: 5,
    names: { ru: "Арахис", de: "Erdnüsse" },
    synonyms: { ru: ["земляной орех", "арахисовая паста"], de: ["Erdnuss", "Erdnusspaste"] },
    description: { ru: "Арахис и продукты из него.", de: "Erdnüsse und daraus gewonnene Erzeugnisse." },
    examples: { ru: "Арахисовая паста, снеки, соусы, кондитерские изделия.", de: "Erdnusspaste, Snacks, Saucen, Süßwaren." },
    labeling: { ru: "Указывается «арахис» в составе.", de: "„Erdnüsse“ werden in der Zutatenliste angegeben." }
  },
  {
    id: "soybeans", number: 6,
    names: { ru: "Соя", de: "Soja" },
    synonyms: { ru: ["соевый белок", "соевый лецитин", "тофу", "соевый соус"], de: ["Sojaeiweiß", "Sojalecithin", "Tofu", "Sojasauce"] },
    description: { ru: "Соя и продукты из неё, кроме полностью очищенных соевых масел и жиров и некоторых производных.", de: "Soja und daraus gewonnene Erzeugnisse, ausgenommen vollständig raffinierte Sojaöle und -fette sowie bestimmte Derivate." },
    examples: { ru: "Тофу, соевый соус, соевый лецитин E322, растительные напитки.", de: "Tofu, Sojasauce, Sojalecithin E322, Pflanzendrinks." },
    labeling: { ru: "Указывается «соя» или «соевый лецитин».", de: "„Soja“ oder „Sojalecithin“ werden angegeben." }
  },
  {
    id: "milk", number: 7,
    names: { ru: "Молоко и лактоза", de: "Milch und Laktose" },
    synonyms: { ru: ["лактоза", "молочный белок", "казеин", "сыворотка"], de: ["Laktose", "Milcheiweiß", "Kasein", "Molke"] },
    description: { ru: "Молоко и продукты из него, включая лактозу.", de: "Milch und daraus gewonnene Erzeugnisse, einschließlich Laktose." },
    examples: { ru: "Молоко, сыр, масло, сливки, йогурт, молочный шоколад.", de: "Milch, Käse, Butter, Sahne, Joghurt, Milchschokolade." },
    labeling: { ru: "Указывается «молоко», «лактоза», «молочный белок».", de: "„Milch“, „Laktose“, „Milcheiweiß“ werden angegeben." }
  },
  {
    id: "nuts", number: 8,
    names: { ru: "Орехи", de: "Schalenfrüchte" },
    synonyms: { ru: ["миндаль", "лесной орех", "грецкий орех", "кешью", "пекан", "бразильский орех", "фисташки", "макадамия"], de: ["Mandeln", "Haselnüsse", "Walnüsse", "Cashewkerne", "Pekannüsse", "Paranüsse", "Pistazien", "Macadamianüsse"] },
    description: { ru: "Миндаль, лесной орех, грецкий орех, кешью, пекан, бразильский орех, фисташки, макадамия и продукты из них.", de: "Mandeln, Haselnüsse, Walnüsse, Cashewkerne, Pekannüsse, Paranüsse, Pistazien, Macadamianüsse und daraus gewonnene Erzeugnisse." },
    examples: { ru: "Ореховые пасты, шоколад, выпечка, смеси орехов.", de: "Nusspasten, Schokolade, Backwaren, Nussmischungen." },
    labeling: { ru: "Указывается конкретный вид ореха.", de: "Die konkrete Nussart wird angegeben." }
  },
  {
    id: "celery", number: 9,
    names: { ru: "Сельдерей", de: "Sellerie" },
    synonyms: { ru: ["сельдерей корневой", "сельдерей черешковый", "семена сельдерея"], de: ["Knollensellerie", "Stangensellerie", "Selleriesamen"] },
    description: { ru: "Сельдерей и продукты из него.", de: "Sellerie und daraus gewonnene Erzeugnisse." },
    examples: { ru: "Супы, соусы, приправы, бульоны, сок.", de: "Suppen, Saucen, Gewürze, Brühen, Saft." },
    labeling: { ru: "Указывается «сельдерей» в составе или приправах.", de: "„Sellerie“ wird in den Zutaten oder Gewürzen angegeben." }
  },
  {
    id: "mustard", number: 10,
    names: { ru: "Горчица", de: "Senf" },
    synonyms: { ru: ["горчичные семена", "горчичный порошок"], de: ["Senfsaat", "Senfmehl"] },
    description: { ru: "Горчица и продукты из неё.", de: "Senf und daraus gewonnene Erzeugnisse." },
    examples: { ru: "Горчица, соусы, маринады, приправы.", de: "Senf, Saucen, Marinaden, Würzmittel." },
    labeling: { ru: "Указывается «горчица» или «горчичные семена».", de: "„Senf“ oder „Senfsaat“ werden angegeben." }
  },
  {
    id: "sesame", number: 11,
    names: { ru: "Кунжут", de: "Sesam" },
    synonyms: { ru: ["сезам", "кунжутное семя", "тахини"], de: ["Sesamsaat", "Tahini"] },
    description: { ru: "Кунжут и продукты из него.", de: "Sesam und daraus gewonnene Erzeugnisse." },
    examples: { ru: "Выпечка, хумус, тахини, масла, снеки.", de: "Backwaren, Hummus, Tahini, Öle, Snacks." },
    labeling: { ru: "Указывается «кунжут» в составе.", de: "„Sesam“ wird in der Zutatenliste angegeben." }
  },
  {
    id: "sulphites", number: 12,
    names: { ru: "Сульфиты и диоксид серы", de: "Sulfite und Schwefeldioxid" },
    synonyms: { ru: ["диоксид серы", "E220–E228", "метабисульфит"], de: ["Schwefeldioxid", "E220–E228", "Metabisulfit"] },
    description: { ru: "Диоксид серы и сульфиты в концентрации более 10 мг/кг или 10 мг/л в пересчёте на SO₂.", de: "Schwefeldioxid und Sulfite in Konzentrationen von mehr als 10 mg/kg oder 10 mg/l, ausgedrückt als SO₂." },
    examples: { ru: "Вино, сухофрукты, консервы, соки.", de: "Wein, Trockenfrüchte, Konserven, Säfte." },
    labeling: { ru: "Указывается «сульфиты» или «диоксид серы» при превышении порога.", de: "„Sulfite“ oder „Schwefeldioxid“ werden oberhalb des Schwellenwerts angegeben." }
  },
  {
    id: "lupin", number: 13,
    names: { ru: "Люпин", de: "Lupinen" },
    synonyms: { ru: ["люпиновая мука", "люпиновый белок"], de: ["Lupinenmehl", "Lupinenprotein"] },
    description: { ru: "Люпин и продукты из него.", de: "Lupinen und daraus gewonnene Erzeugnisse." },
    examples: { ru: "Безглютеновая выпечка, заменители мяса, снеки.", de: "Glutenfreies Gebäck, Fleischersatz, Snacks." },
    labeling: { ru: "Указывается «люпин» или «люпиновая мука».", de: "„Lupine“ oder „Lupinenmehl“ werden angegeben." }
  },
  {
    id: "molluscs", number: 14,
    names: { ru: "Моллюски", de: "Weichtiere" },
    synonyms: { ru: ["мидии", "устрицы", "гребешки", "кальмары", "осьминоги", "улитки"], de: ["Muscheln", "Austern", "Jakobsmuscheln", "Tintenfische", "Oktopus", "Schnecken"] },
    description: { ru: "Моллюски и продукты из них.", de: "Weichtiere und daraus gewonnene Erzeugnisse." },
    examples: { ru: "Мидии, устрицы, кальмары, соусы с морепродуктами.", de: "Muscheln, Austern, Tintenfisch, Saucen mit Meeresfrüchten." },
    labeling: { ru: "Указывается «моллюски» или конкретный вид.", de: "„Weichtiere“ oder die konkrete Art werden angegeben." }
  }
];

window.MELORA_ALLERGEN_SOURCE = {
  regulation: { title: "Regulation (EU) No 1169/2011, Annex II", url: "https://eur-lex.europa.eu/eli/reg/2011/1169/2025-04-01/eng", publisher: "EUR-Lex, European Union" },
  guidance: { title: "European Commission — Food allergens (labelling guidance)", url: "https://food.ec.europa.eu/food-safety/labelling-and-nutrition/food-information-consumers-legislation/food-allergens_en", publisher: "European Commission" }
};

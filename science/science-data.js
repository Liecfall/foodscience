/* MELORA Science data: food additives (EU). UI lives in science.js. */
window.MELORA_ADDITIVE_CATEGORIES = [
  { key: "colour", ru: "Красители", de: "Farbstoffe" },
  { key: "preservative", ru: "Консерванты", de: "Konservierungsstoffe" },
  { key: "antioxidant", ru: "Антиоксиданты", de: "Antioxidationsmittel" },
  { key: "emulsifier", ru: "Эмульгаторы", de: "Emulgatoren" },
  { key: "acidity", ru: "Регуляторы кислотности", de: "Säureregulatoren" },
  { key: "thickener", ru: "Загустители и стабилизаторы", de: "Verdickungs- und Stabilisierungsmittel" },
  { key: "flavour", ru: "Усилители вкуса", de: "Geschmacksverstärker" }
];

const EU_REG = { title: "Regulation (EC) No 1333/2008 on food additives", url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32008R1333", publisher: "EUR-Lex, European Union" };
const EU_SPEC = { title: "Regulation (EU) No 231/2012 (specifications for food additives)", url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32012R0231", publisher: "EUR-Lex, European Union" };
const EFSA = { title: "EFSA — Food additives: re-evaluation programme", url: "https://www.efsa.europa.eu/en/topics/topic/food-additives", publisher: "European Food Safety Authority" };
const sources = [EU_REG, EU_SPEC, EFSA];

function entry(id, eNumber, ru, de, category, synonyms, ruText, deText) {
  const synonymList = Array.isArray(synonyms) ? synonyms : String(synonyms || "").split(",").map(value => value.trim()).filter(Boolean);
  return {
    id, eNumber, category,
    names: { ru, de },
    synonyms: { ru: synonymList, de: synonymList },
    description: { ru: ruText.description, de: deText.description },
    function: { ru: ruText.function, de: deText.function },
    uses: { ru: ruText.uses, de: deText.uses },
    mechanism: (ruText.mechanism || deText.mechanism) ? { ru: ruText.mechanism || "", de: deText.mechanism || "" } : null,
    notes: { ru: ruText.notes, de: deText.notes },
    regulatory: {
      jurisdiction: "EU",
      status: "authorised",
      statusRu: "Разрешена в ЕС как пищевая добавка при условиях применения, установленных Приложением II к Reg. (EC) 1333/2008.",
      statusDe: "In der EU als Lebensmittelzusatzstoff unter den Bedingungen des Anhangs II der Verordnung (EG) 1333/2008 zugelassen."
    },
    sources,
    checkedAt: "2026-12-01",
    editorialStatus: "checked"
  };
}

window.MELORA_ADDITIVES = [
  entry("e100", "E 100", "Куркумин", "Curcumin", "colour", "Turmeric yellow",
    { description: "Жёлтый природный краситель, получаемый из корневища куркумы.", function: "Краситель", uses: "Кондитерские изделия, напитки, соусы.", mechanism: "Относится к полифенолам куркуминоидам; цвет обусловлен системой сопряжённых двойных связей.", notes: "Интенсивность цвета зависит от pH и света." },
    { description: "Natürlicher gelber Farbstoff aus dem Rhizom von Curcuma.", function: "Farbstoff", uses: "Süßwaren, Getränke, Saucen.", mechanism: "Gehört zu den Polyphenol-Curcuminoiden; die Farbe beruht auf einem konjugierten Doppelbindungssystem.", notes: "Die Farbintensität hängt von pH-Wert und Licht ab." }),
  entry("e160a", "E 160a", "Каротины", "Carotine", "colour", "Carotene, beta-carotene",
    { description: "Красители жёлто-оранжевого цвета из класса каротиноидов.", function: "Краситель", uses: "Молочные продукты, напитки, кондитерские изделия.", mechanism: "Жирорастворимые пигменты; цвет обусловлен системой сопряжённых двойных связей.", notes: "Может использоваться как источник витамина A только при указании в составе." },
    { description: "Gelb-orange Farbstoffe aus der Klasse der Carotinoide.", function: "Farbstoff", uses: "Milchprodukte, Getränke, Süßwaren.", mechanism: "Fettlösliche Pigmente; die Farbe beruht auf einem konjugierten Doppelbindungssystem.", notes: "Eine Verwendung als Vitamin-A-Quelle ist nur bei entsprechender Kennzeichnung zulässig." }),
  entry("e200", "E 200", "Сорбиновая кислота", "Sorbinsäure", "preservative", "Sorbic acid",
    { description: "Ненасыщенная жирная кислота, применяемая для подавления роста микроорганизмов.", function: "Консервант", uses: "Напитки, хлебобулочные изделия, соусы, сыры.", mechanism: "Подавляет развитие плесеней и дрожжей; активность зависит от pH.", notes: "Наиболее эффективна в кислой среде." },
    { description: "Ungesättigte Fettsäure zur Hemmung des Mikrobenwachstums.", function: "Konservierungsstoff", uses: "Getränke, Backwaren, Saucen, Käse.", mechanism: "Hemmt Schimmel- und Hefepilze; die Wirksamkeit ist pH-abhängig.", notes: "Am wirksamsten im sauren Milieu." }),
  entry("e202", "E 202", "Сорбат калия", "Kaliumsorbat", "preservative", "Potassium sorbate",
    { description: "Калиевая соль сорбиновой кислоты.", function: "Консервант", uses: "Напитки, кондитерские изделия, соусы.", mechanism: "Диссоциирует с образованием сорбиновой кислоты, подавляющей микроорганизмы.", notes: "Эффективность снижается при нейтральном pH." },
    { description: "Kaliumsalz der Sorbinsäure.", function: "Konservierungsstoff", uses: "Getränke, Süßwaren, Saucen.", mechanism: "Dissoziiert zu Sorbinsäure, die Mikroorganismen hemmt.", notes: "Die Wirksamkeit sinkt bei neutralem pH-Wert." }),
  entry("e211", "E 211", "Бензоат натрия", "Natriumbenzoat", "preservative", "Sodium benzoate",
    { description: "Натриевая соль бензойной кислоты.", function: "Консервант", uses: "Безалкогольные напитки, соусы, джемы.", mechanism: "Бензойная кислота ингибирует ферменты микроорганизмов; активность зависит от pH.", notes: "При наличии витамина C и света возможно образование бензола в следовых количествах; условия контролируются производителем." },
    { description: "Natriumsalz der Benzoesäure.", function: "Konservierungsstoff", uses: "Erfrischungsgetränke, Saucen, Konfitüren.", mechanism: "Benzoesäure hemmt mikrobielle Enzyme; die Wirksamkeit ist pH-abhängig.", notes: "Bei Vitamin C und Lichteinwirkung können Spuren von Benzol entstehen; die Bedingungen werden vom Hersteller kontrolliert." }),
  entry("e250", "E 250", "Нитрит натрия", "Natriumnitrit", "preservative", "Sodium nitrite",
    { description: "Соль азотистой кислоты, применяемая в мясной промышленности.", function: "Консервант; стабилизатор цвета", uses: "Мясные продукты, колбасы, копчёности.", mechanism: "Образует нитрозильные соединения, участвующие в стабилизации цвета и подавлении Clostridium botulinum.", notes: "Применение ограничено условиями и допустимыми количествами, установленными законодательством ЕС." },
    { description: "Salz der salpetrigen Säure, das in der Fleischwirtschaft verwendet wird.", function: "Konservierungsstoff; Farbstabilisator", uses: "Fleischwaren, Wurst, Räucherwaren.", mechanism: "Bildet Nitrosylverbindungen, die zur Farbstabilisierung und Hemmung von Clostridium botulinum beitragen.", notes: "Die Verwendung ist durch die Bedingungen und Höchstmengen des EU-Rechts begrenzt." }),
  entry("e300", "E 300", "Аскорбиновая кислота", "Ascorbinsäure", "antioxidant", "Vitamin C, L-ascorbic acid",
    { description: "Водорастворимый антиоксидант, витамин C.", function: "Антиоксидант", uses: "Напитки, мясные продукты, хлебобулочные изделия.", mechanism: "Окисляется легче субстрата, защищая продукт от окисления; участвует в восстановлении нитритов.", notes: "Чувствительна к свету, теплу и кислороду." },
    { description: "Wasserlösliches Antioxidans, Vitamin C.", function: "Antioxidationsmittel", uses: "Getränke, Fleischwaren, Backwaren.", mechanism: "Wird leichter oxidiert als das Substrat und schützt das Produkt vor Oxidation; beteiligt sich an der Reduktion von Nitrit.", notes: "Empfindlich gegenüber Licht, Wärme und Sauerstoff." }),
  entry("e322", "E 322", "Лецитины", "Lecithine", "emulsifier", "Lecithin, soya lecithin",
    { description: "Смесь фосфолипидов, получаемая из растительных масел (чаще соевого, подсолнечного) или яиц.", function: "Эмульгатор", uses: "Шоколад, хлебобулочные изделия, маргарины, соусы.", mechanism: "Молекула имеет гидрофильную и липофильную части, что снижает поверхностное натяжение на границе фаз.", notes: "Происхождение (соя, яйцо) указывается в маркировке." },
    { description: "Mischung von Phospholipiden aus Pflanzenölen (meist Soja, Sonnenblume) oder Eiern.", function: "Emulgator", uses: "Schokolade, Backwaren, Margarine, Saucen.", mechanism: "Das Molekül besitzt hydrophile und lipophile Anteile und senkt die Grenzflächenspannung.", notes: "Die Herkunft (Soja, Ei) wird gekennzeichnet." }),
  entry("e330", "E 330", "Лимонная кислота", "Citronensäure", "acidity", "Citric acid",
    { description: "Трёхосновная органическая кислота, широко распространённая в природе.", function: "Регулятор кислотности", uses: "Напитки, кондитерские изделия, консервы, соусы.", mechanism: "Снижает pH и образует буферные системы с цитратами.", notes: "Может усиливать ощущение кислотности; применяется как антиоксидант-синергист." },
    { description: "Dreiprotonige organische Säure, die in der Natur weit verbreitet ist.", function: "Säureregulator", uses: "Getränke, Süßwaren, Konserven, Saucen.", mechanism: "Senkt den pH-Wert und bildet mit Citraten Puffersysteme.", notes: "Kann den Säureeindruck verstärken; wird als Synergist für Antioxidantien eingesetzt." }),
  entry("e331", "E 331", "Цитраты натрия", "Natriumcitrate", "acidity", "Sodium citrate",
    { description: "Натриевые соли лимонной кислоты.", function: "Регулятор кислотности; эмульгирующая соль", uses: "Напитки, плавленые сыры, кондитерские изделия.", mechanism: "Образуют буферные системы и связывают ионы кальция.", notes: "Может использоваться для регулирования кислотности и стабильности эмульсий." },
    { description: "Natriumsalze der Citronensäure.", function: "Säureregulator; Schmelzsalz", uses: "Getränke, Schmelzkäse, Süßwaren.", mechanism: "Bilden Puffersysteme und binden Calciumionen.", notes: "Können zur Regelung der Acidität und zur Stabilisierung von Emulsionen dienen." }),
  entry("e338", "E 338", "Ортофосфорная кислота", "Phosphorsäure", "acidity", "Phosphoric acid",
    { description: "Неорганическая кислота фосфора.", function: "Регулятор кислотности", uses: "Безалкогольные напитки, особенно кола; пищевые концентраты.", mechanism: "Обеспечивает кислый вкус и буферные свойства.", notes: "Общее потребление фосфатов учитывается в рекомендациях по питанию." },
    { description: "Anorganische Phosphorsäure.", function: "Säureregulator", uses: "Erfrischungsgetränke, insbesondere Cola; Lebensmittelkonzentrate.", mechanism: "Liefert sauren Geschmack und Puffereigenschaften.", notes: "Die Gesamtaufnahme von Phosphaten wird in Ernährungsempfehlungen berücksichtigt." }),
  entry("e407", "E 407", "Каррагинан", "Carrageen", "thickener", "Carrageenan, E407",
    { description: "Сульфатированные полисахариды, получаемые из красных водорослей.", function: "Загуститель; стабилизатор; гелеобразователь", uses: "Молочные продукты, десерты, мясные и рыбные изделия.", mechanism: "Образует гели и вязкие растворы за счёт взаимодействия сульфатных групп с ионами.", notes: "Различают каппа-, йота- и лямбда-формы с разными свойствами." },
    { description: "Sulfatierte Polysaccharide aus Rotalgen.", function: "Verdickungsmittel; Stabilisator; Geliermittel", uses: "Milchprodukte, Desserts, Fleisch- und Fischerzeugnisse.", mechanism: "Bildet Gele und viskose Lösungen durch Wechselwirkung der Sulfatgruppen mit Ionen.", notes: "Kappa-, Iota- und Lambda-Formen besitzen unterschiedliche Eigenschaften." }),
  entry("e410", "E 410", "Камедь рожкового дерева", "Johannisbrotkernmehl", "thickener", "Locust bean gum, carob bean gum",
    { description: "Галактоманнан, получаемый из семян рожкового дерева.", function: "Загуститель; стабилизатор", uses: "Мороженое, соусы, кондитерские изделия, молочные продукты.", mechanism: "Набухает в воде, повышая вязкость; синергичен с ксантаном.", notes: "Требует нагрева для полного набухания." },
    { description: "Galactomannan aus den Samen des Johannisbrotbaums.", function: "Verdickungsmittel; Stabilisator", uses: "Speiseeis, Saucen, Süßwaren, Milchprodukte.", mechanism: "Quillt in Wasser und erhöht die Viskosität; wirkt synergistisch mit Xanthan.", notes: "Zum vollständigen Quellen ist Erwärmen erforderlich." }),
  entry("e412", "E 412", "Гуаровая камедь", "Guarkernmehl", "thickener", "Guar gum",
    { description: "Галактоманнан, получаемый из семян гуара.", function: "Загуститель; стабилизатор", uses: "Мороженое, соусы, напитки, безглютеновые продукты.", mechanism: "Образует высоковязкие растворы при гидратации.", notes: "Может снижать усвоение некоторых минералов при высоком потреблении." },
    { description: "Galactomannan aus den Samen der Guarpflanze.", function: "Verdickungsmittel; Stabilisator", uses: "Speiseeis, Saucen, Getränke, glutenfreie Produkte.", mechanism: "Bildet bei Hydratation hochviskose Lösungen.", notes: "Kann bei hoher Aufnahme die Aufnahme einiger Mineralstoffe beeinträchtigen." }),
  entry("e415", "E 415", "Ксантан", "Xanthan", "thickener", "Xanthan gum",
    { description: "Полисахарид, получаемый ферментацией глюкозы бактериями Xanthomonas campestris.", function: "Загуститель; стабилизатор", uses: "Соусы, напитки, безглютеновая выпечка, молочные продукты.", mechanism: "Образует псевдопластичные растворы; стабилен в широком диапазоне pH и температур.", notes: "Часто применяется совместно с галактоманнанами." },
    { description: "Polysaccharid aus der Fermentation von Glucose mit Xanthomonas campestris.", function: "Verdickungsmittel; Stabilisator", uses: "Saucen, Getränke, glutenfreies Gebäck, Milchprodukte.", mechanism: "Bildet pseudoplastische Lösungen; stabil über einen weiten pH- und Temperaturbereich.", notes: "Wird häufig zusammen mit Galactomannanen eingesetzt." }),
  entry("e440", "E 440", "Пектины", "Pektine", "thickener", "Pectin",
    { description: "Полисахариды, получаемые из растительного сырья (яблоки, цитрусовые).", function: "Гелеобразователь; стабилизатор", uses: "Джемы, желе, кондитерские изделия, кисломолочные продукты.", mechanism: "Образуют гели в кислой среде в присутствии сахара или ионов кальция.", notes: "Высоко- и низкометоксилированные пектины имеют разные условия гелеобразования." },
    { description: "Polysaccharide aus pflanzlichen Rohstoffen (Äpfel, Zitrusfrüchte).", function: "Geliermittel; Stabilisator", uses: "Konfitüren, Gelees, Süßwaren, Sauermilchprodukte.", mechanism: "Bilden im sauren Milieu in Gegenwart von Zucker oder Calciumionen Gele.", notes: "Hoch- und niedrigveresterte Pektine haben unterschiedliche Gelierbedingungen." }),
  entry("e450", "E 450", "Дифосфаты", "Diphosphate", "thickener", "Diphosphates, pyrophosphates",
    { description: "Соли пирофосфорной кислоты.", function: "Эмульгирующая соль; стабилизатор; разрыхлитель", uses: "Мясные продукты, рыба, выпечка, плавленые сыры.", mechanism: "Связывают ионы и влияют на гидратацию белков.", notes: "Применение в мясных продуктах ограничено правилами ЕС." },
    { description: "Salze der Diphosphorsäure.", function: "Schmelzsalz; Stabilisator; Backtriebmittel", uses: "Fleischwaren, Fisch, Backwaren, Schmelzkäse.", mechanism: "Binden Ionen und beeinflussen die Hydratation von Proteinen.", notes: "Die Verwendung in Fleischerzeugnissen ist durch EU-Regeln begrenzt." }),
  entry("e471", "E 471", "Моно- и диглицериды жирных кислот", "Mono- und Diglyceride von Speisefettsäuren", "emulsifier", "Mono- and diglycerides of fatty acids",
    { description: "Смесь моно- и диглицеридов, получаемых из пищевых жиров.", function: "Эмульгатор", uses: "Хлебобулочные изделия, маргарины, мороженое, кондитерские изделия.", mechanism: "Снижают поверхностное натяжение и стабилизируют эмульсии; взаимодействуют с крахмалом.", notes: "Могут быть животного или растительного происхождения — для вегетарианцев это важно." },
    { description: "Mischung von Mono- und Diglyceriden aus Speisefetten.", function: "Emulgator", uses: "Backwaren, Margarine, Speiseeis, Süßwaren.", mechanism: "Senken die Grenzflächenspannung und stabilisieren Emulsionen; wechselwirken mit Stärke.", notes: "Können tierischer oder pflanzlicher Herkunft sein — wichtig für Vegetarier." }),
  entry("e500", "E 500", "Карбонаты натрия", "Natriumcarbonate", "acidity", "Sodium carbonate, sodium bicarbonate",
    { description: "Натриевые соли угольной кислоты, включая гидрокарбонат.", function: "Регулятор кислотности; разрыхлитель", uses: "Выпечка, напитки, сухие смеси.", mechanism: "Выделяют углекислый газ при взаимодействии с кислотами; регулируют pH.", notes: "Гидрокарбонат натрия известен как питьевая сода." },
    { description: "Natriumsalze der Kohlensäure, einschließlich Hydrogencarbonat.", function: "Säureregulator; Backtriebmittel", uses: "Backwaren, Getränke, Trockenmischungen.", mechanism: "Setzen bei Reaktion mit Säuren Kohlendioxid frei; regulieren den pH-Wert.", notes: "Natriumbicarbonat ist als Speisesoda bekannt." }),
  entry("e621", "E 621", "Глутамат натрия", "Mononatriumglutamat", "flavour", "Monosodium glutamate, MSG",
    { description: "Натриевая соль глутаминовой кислоты.", function: "Усилитель вкуса", uses: "Соусы, супы, готовые блюда, приправы.", mechanism: "Глутамат связывается с вкусовыми рецепторами умами и усиливает восприятие вкуса.", notes: "Не является обязательным ингредиентом; маркируется как усилитель вкуса." },
    { description: "Natriumsalz der Glutaminsäure.", function: "Geschmacksverstärker", uses: "Saucen, Suppen, Fertiggerichte, Gewürze.", mechanism: "Glutamat bindet an Umami-Rezeptoren und verstärkt die Geschmackswahrnehmung.", notes: "Kein Pflichtbestandteil; wird als Geschmacksverstärker gekennzeichnet." })
];

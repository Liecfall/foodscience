/* MELORA Science data: food technology articles (12). UI: technology-ui.js */
window.MELORA_TECH_CATEGORIES = [
  { key: "heat", ru: "Термическая обработка", de: "Thermische Verfahren" },
  { key: "biotech", ru: "Биотехнологические процессы", de: "Biotechnologische Verfahren" },
  { key: "physchem", ru: "Физико-химические процессы", de: "Physikalisch-chemische Verfahren" },
  { key: "mechanical", ru: "Механическая обработка", de: "Mechanische Verfahren" },
  { key: "preservation", ru: "Консервация и хранение", de: "Konservierung und Lagerung" },
  { key: "hygiene", ru: "Производственная гигиена", de: "Produktionshygiene" }
];

const S = {
  hygiene: { title: "Regulation (EC) No 852/2004 on the hygiene of foodstuffs", url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32004R0852", publisher: "EUR-Lex, European Union" },
  specific: { title: "Regulation (EC) No 853/2004 — specific hygiene rules", url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32004R0853", publisher: "EUR-Lex, European Union" },
  codex: { title: "Codex Alimentarius — General Principles of Food Hygiene (CXC 1-1969)", url: "https://www.fao.org/fao-who-codexalimentarius/codex-texts/codes-of-practice/en/", publisher: "FAO/WHO Codex Alimentarius" },
  faoMilk: { title: "FAO — Milk and dairy products in human nutrition", url: "https://www.fao.org/3/i3396e/i3396e.pdf", publisher: "FAO" },
  fdaPmo: { title: "FDA — Grade A Pasteurized Milk Ordinance", url: "https://www.fda.gov/food/milk-guidance-documents-regulatory-information/national-conference-interstate-milk-shipments-ncims-model-documents", publisher: "U.S. Food and Drug Administration" },
  faoFruit: { title: "FAO — Fruit and vegetable processing", url: "https://www.fao.org/3/v5030e/v5030e00.htm", publisher: "FAO" },
  efsaAcrylamide: { title: "EFSA — Acrylamide", url: "https://www.efsa.europa.eu/en/topics/topic/acrylamide", publisher: "European Food Safety Authority" },
  codexLowAcid: { title: "Codex Alimentarius — Code of Hygienic Practice for Low-Acid and Acidified Low-Acid Canned Foods (CXC 23-1979)", url: "https://www.fao.org/fao-who-codexalimentarius/codex-texts/codes-of-practice/en/", publisher: "FAO/WHO Codex Alimentarius" }
};
const sourceList = list => list.map(key => S[key]);
const L = (ru, de) => ({ ru, de });
const steps = rows => rows.map(row => L(row[0], row[1]));

function article(id, category, names, fields) {
  return {
    id, category,
    names,
    synonyms: fields.synonyms,
    simple: fields.simple,
    professional: fields.professional,
    principle: fields.principle,
    purpose: fields.purpose,
    stages: fields.stages,
    equipment: fields.equipment,
    parameters: fields.parameters,
    applications: fields.applications,
    effects: fields.effects,
    advantages: fields.advantages,
    limitations: fields.limitations,
    related: fields.related || [],
    sources: sourceList(fields.sources),
    checkedAt: "2026-12-01",
    editorialStatus: "checked"
  };
}

window.MELORA_TECHNOLOGIES = [
  article("pasteurisation", "heat", L("Пастеризация", "Pasteurisation"), {
    synonyms: L(["пастеризация", "термическая пастеризация"], ["Pasteurisieren", "Pasteurisation"]),
    simple: L("Нагрев продукта ниже точки кипения, чтобы снизить число опасных микроорганизмов и продлить срок хранения.", "Erwärmen eines Lebensmittels unterhalb des Siedepunkts, um gefährliche Mikroorganismen zu reduzieren und die Haltbarkeit zu verlängern."),
    professional: L("Термическая обработка в непрерывном или периодическом режиме при температурах ниже 100 °C с выдержкой, обеспечивающей требуемое снижение патогенных микроорганизмов для конкретного продукта.", "Thermische Behandlung im kontinuierlichen oder diskontinuierlichen Betrieb bei Temperaturen unter 100 °C mit einer Haltezeit, die die geforderte Reduktion pathogener Mikroorganismen für das jeweilige Produkt erreicht."),
    principle: L("Тепловая энергия инактивирует ферменты и повреждает клетки микроорганизмов; эффективность определяется температурой, временем и свойствами продукта.", "Wärmeenergie inaktiviert Enzyme und schädigt Mikrobenzellen; die Wirksamkeit hängt von Temperatur, Haltezeit und Produkteigenschaften ab."),
    purpose: L("Снизить микробиологическую опасность и продлить срок хранения без полной стерильности.", "Mikrobiologische Gefahren reduzieren und die Haltbarkeit verlängern, ohne vollständige Sterilität zu erreichen."),
    stages: steps([
      ["Приём и подготовка сырья", "Annahme und Vorbereitung des Rohstoffs"],
      ["Нагрев до заданной температуры", "Erwärmen auf die Zieltemperatur"],
      ["Выдержка при температуре", "Halten bei Temperatur"],
      ["Охлаждение", "Abkühlen"],
      ["Упаковка и хранение", "Verpackung und Lagerung"]
    ]),
    equipment: L("Пластинчатые и трубчатые теплообменники, пастеризаторы, ёмкости с рубашкой, системы автоматического контроля.", "Platten- und Rohrwärmetauscher, Pasteurisatoren, Mantelbehälter, automatische Regelungssysteme."),
    parameters: L(["Температура и время выдержки — задаются для продукта и подтверждаются валидацией.", "Расход и равномерность потока.", "Начальная микробиологическая нагрузка.", "pH, вязкость и содержание жира."], ["Temperatur und Haltezeit — produktspezifisch festgelegt und validiert.", "Durchfluss und Gleichmäßigkeit der Strömung.", "Ausgangskeimbelastung.", "pH-Wert, Viskosität und Fettgehalt."]),
    applications: L("Молоко и молочные продукты, соки, жидкие яйца, пиво, готовые блюда.", "Milch und Milchprodukte, Säfte, Flüssigei, Bier, Fertiggerichte."),
    effects: L("Снижение числа вегетативных микроорганизмов, частичная инактивация ферментов, возможные изменения вкуса и цвета.", "Reduktion vegetativer Mikroorganismen, teilweise Enzyminaktivierung, mögliche Veränderungen von Geschmack und Farbe."),
    advantages: L("Сохраняет больше сенсорных свойств, чем стерилизация; подходит для непрерывного производства.", "Erhält mehr sensorische Eigenschaften als die Sterilisation; für kontinuierliche Produktion geeignet."),
    limitations: L("Не обеспечивает стерильность; требует холодовой цепи для скоропортящихся продуктов.", "Erreicht keine Sterilität; gekühlte Produkte benötigen eine Kühlkette."),
    related: ["sterilisation", "uht"],
    sources: ["specific", "faoMilk", "fdaPmo"]
  }),
  article("sterilisation", "heat", L("Стерилизация", "Sterilisation"), {
    synonyms: L(["стерилизация", "тепловая стерилизация"], ["Sterilisieren", "Sterilisation"]),
    simple: L("Обработка при температурах выше 100 °C, при которой достигается промышленная стерильность: в продукте нет микроорганизмов, способных расти при обычных условиях хранения. Это не абсолютная стерильность в лабораторном смысле.", "Behandlung bei Temperaturen über 100 °C, bei der kommerzielle Sterilität erreicht wird: Das Produkt enthält keine Mikroorganismen, die unter normalen Lagerbedingungen wachsen können. Das ist keine absolute Laborsterilität."),
    professional: L("Термическая обработка в герметичной упаковке или автоклаве для достижения промышленной стерильности (commercial sterility) — состояния, при котором продукт не содержит микроорганизмов, способных размножаться при нормальных условиях хранения; режим валидируется для конкретной рецептуры и упаковки.", "Thermische Behandlung in hermetisch verschlossener Verpackung oder im Autoklaven zur Erreichung kommerzieller Sterilität — eines Zustands, in dem das Produkt keine unter normalen Lagerbedingungen vermehrungsfähigen Mikroorganismen enthält; das Verfahren wird für Rezeptur und Verpackung validiert."),
    principle: L("При температурах выше 100 °C денатурируют белки и разрушаются клеточные структуры, включая термоустойчивые споры.", "Bei Temperaturen über 100 °C werden Proteine denaturiert und Zellstrukturen einschließlich hitzeresistenter Sporen zerstört."),
    purpose: L("Получить микробиологически стабильный продукт длительного хранения без холодовой цепи.", "Ein mikrobiologisch stabiles, lange haltbares Produkt ohne Kühlkette erhalten."),
    stages: steps([
      ["Подготовка и наполнение упаковки", "Vorbereitung und Abfüllen"],
      ["Герметизация", "Hermetisches Verschließen"],
      ["Нагрев и выдержка в автоклаве", "Erhitzen und Halten im Autoklaven"],
      ["Охлаждение под давлением", "Druckabkühlung"],
      ["Хранение и контроль герметичности", "Lagerung und Dichtheitskontrolle"]
    ]),
    equipment: L("Автоклавы, роторные стерилизаторы, системы непрерывной стерилизации, контроль давления и температуры.", "Autoklaven, Rotationssterilisatoren, kontinuierliche Sterilisationsanlagen, Druck- und Temperaturregelung."),
    parameters: L(["Температура и время — зависят от продукта, упаковки и целевого уровня инактивации.", "Давление и теплораспределение в автоклаве.", "pH и вязкость продукта.", "Начальная микробиологическая нагрузка."], ["Temperatur und Zeit — abhängig von Produkt, Verpackung und Zielreduktion.", "Druck und Wärmeverteilung im Autoklaven.", "pH-Wert und Viskosität.", "Ausgangskeimbelastung."]),
    applications: L("Консервы, готовые блюда, детское питание, соусы, напитки в упаковке.", "Konserven, Fertiggerichte, Babynahrung, Saucen, verpackte Getränke."),
    effects: L("Микробиологическая стабильность, более выраженные изменения вкуса, цвета и текстуры по сравнению с пастеризацией.", "Mikrobiologische Stabilität, stärkere Veränderungen von Geschmack, Farbe und Textur als bei der Pasteurisation."),
    advantages: L("Длительное хранение при комнатной температуре; высокая микробиологическая надёжность при валидированном режиме.", "Lange Lagerung bei Raumtemperatur; hohe mikrobiologische Sicherheit bei validiertem Verfahren."),
    limitations: L("Потери термолабильных витаминов и сенсорики; энергоёмкость; риск перегрева продукта.", "Verluste hitzeempfindlicher Vitamine und Sensorik; hoher Energiebedarf; Risiko der Überhitzung."),
    related: ["pasteurisation", "uht"],
    sources: ["specific", "codex", "codexLowAcid", "faoMilk"]
  }),
  article("uht", "heat", L("Ультравысокотемпературная обработка (UHT)", "Ultrahochtemperatur-Erhitzung (UHT)"), {
    synonyms: L(["UHT", "ультрапастеризация"], ["UHT", "Ultrahochtemperatur"]),
    simple: L("Очень быстрый нагрев жидкости до высокой температуры и быстрое охлаждение с асептической упаковкой.", "Sehr schnelles Erhitzen einer Flüssigkeit auf hohe Temperatur und schnelles Abkühlen mit aseptischer Verpackung."),
    professional: L("Непрерывная термическая обработка в потоке при высокой температуре с короткой выдержкой и последующим асептическим наполнением; конкретные режимы устанавливаются для продукта и валидируются.", "Kontinuierliche thermische Behandlung im Durchfluss bei hoher Temperatur mit kurzer Haltezeit und anschließender aseptischer Abfüllung; konkrete Parameter sind produktspezifisch und werden validiert."),
    principle: L("Короткая высокотемпературная выдержка инактивирует микроорганизмы и споры при меньшем тепловом воздействии на сенсорику.", "Kurze Hochtemperaturhaltung inaktiviert Mikroorganismen und Sporen bei geringerer thermischer Belastung der Sensorik."),
    purpose: L("Получить длительно хранящийся жидкий продукт с минимальными изменениями вкуса и цвета.", "Ein lagerfähiges flüssiges Produkt mit minimalen Veränderungen von Geschmack und Farbe erhalten."),
    stages: steps([
      ["Подготовка и предварительный нагрев", "Vorbereitung und Vorwärmen"],
      ["Высокотемпературная выдержка", "Hochtemperaturhaltung"],
      ["Быстрое охлаждение", "Schnelles Abkühlen"],
      ["Асептическое наполнение", "Aseptische Abfüllung"],
      ["Хранение без холодовой цепи", "Lagerung ohne Kühlkette"]
    ]),
    equipment: L("UHT-установки, пластинчатые/трубчатые теплообменники, асептические наполнители, системы стерильного воздуха.", "UHT-Anlagen, Platten-/Rohrwärmetauscher, aseptische Abfüller, Sterilluftsysteme."),
    parameters: L(["Температура, время выдержки и скорость охлаждения — для конкретного продукта.", "Гомогенность потока и теплопередача.", "Стерильность упаковки и зоны наполнения.", "Качество исходного сырья."], ["Temperatur, Haltezeit und Abkühlgeschwindigkeit — produktspezifisch.", "Strömungsgleichmäßigkeit und Wärmeübertragung.", "Sterilität von Verpackung und Abfüllzone.", "Rohstoffqualität."]),
    applications: L("Молоко и сливки длительного хранения, соки, растительные напитки, соусы.", "Haltbare Milch und Sahne, Säfte, Pflanzendrinks, Saucen."),
    effects: L("Микробиологическая стабильность при хранении; меньше изменений цвета, чем при стерилизации в таре.", "Mikrobiologische Stabilität bei Lagerung; geringere Farbveränderungen als bei der Sterilisation in der Verpackung."),
    advantages: L("Длительное хранение, высокая производительность, бережнее к сенсорике.", "Lange Haltbarkeit, hohe Kapazität, schonender für die Sensorik."),
    limitations: L("Требует асептических условий и герметичной упаковки; после вскрытия продукт скоропортящийся.", "Erfordert aseptische Bedingungen und dichte Verpackung; nach dem Öffnen ist das Produkt verderblich."),
    related: ["pasteurisation", "sterilisation"],
    sources: ["specific", "faoMilk", "fdaPmo"]
  }),
  article("fermentation", "biotech", L("Ферментация", "Fermentation"), {
    synonyms: L(["брожение", "ферментация"], ["Fermentation", "Gärung"]),
    simple: L("Процесс, в котором микроорганизмы или ферменты превращают компоненты продукта, меняя вкус, текстуру и сохраняемость.", "Prozess, bei dem Mikroorganismen oder Enzyme Inhaltsstoffe umwandeln und Geschmack, Textur und Haltbarkeit verändern."),
    professional: L("Контролируемое микробное или ферментативное превращение субстратов в целевые метаболиты; управляется культурой, температурой, pH, доступом кислорода и гигиеной процесса.", "Kontrollierte mikrobielle oder enzymatische Umwandlung von Substraten in Zielmetabolite; gesteuert über Kultur, Temperatur, pH, Sauerstoffzugang und Prozesshygiene."),
    principle: L("Микроорганизмы используют питательные вещества как источник энергии и образуют кислоты, спирты, газы или ароматические соединения.", "Mikroorganismen nutzen Nährstoffe als Energiequelle und bilden Säuren, Alkohole, Gase oder Aromastoffe."),
    purpose: L("Улучшить вкус и текстуру, продлить хранение, получить новые продукты.", "Geschmack und Textur verbessern, Haltbarkeit verlängern, neue Produkte gewinnen."),
    stages: steps([
      ["Подготовка субстрата", "Substratvorbereitung"],
      ["Внесение закваски или ферментов", "Zugabe von Starterkultur oder Enzymen"],
      ["Основная ферментация", "Hauptfermentation"],
      ["Контроль pH и метаболитов", "Kontrolle von pH und Metaboliten"],
      ["Остановка процесса и хранение", "Prozessstopp und Lagerung"]
    ]),
    equipment: L("Ферментеры, ёмкости с терморегуляцией, системы контроля pH, дозирование культур.", "Fermenter, temperierte Behälter, pH-Regelung, Kulturendosierung."),
    parameters: L(["Температура и время.", "Вид и активность культуры.", "pH, кислотность, содержание сахаров.", "Гигиена и отсутствие посторонней микрофлоры."], ["Temperatur und Zeit.", "Art und Aktivität der Kultur.", "pH-Wert, Säuregehalt, Zuckergehalt.", "Hygiene und Abwesenheit fremder Mikroflora."]),
    applications: L("Кисломолочные продукты, хлеб, пиво, вино, соевые продукты, овощные консервы.", "Sauermilchprodukte, Brot, Bier, Wein, Sojaprodukte, Gemüsekonserven."),
    effects: L("Снижение pH, образование ароматов и газов, изменение текстуры, подавление нежелательной микрофлоры.", "pH-Absenkung, Aroma- und Gasbildung, Texturveränderung, Hemmung unerwünschter Mikroflora."),
    advantages: L("Улучшает вкус и хранение; часто требует меньше энергии, чем термические методы.", "Verbessert Geschmack und Haltbarkeit; oft energieärmer als thermische Verfahren."),
    limitations: L("Чувствительна к гигиене; требует контроля культуры и стабильности процесса.", "Hygieneempfindlich; erfordert Kontrolle von Kultur und Prozessstabilität."),
    related: ["pasteurisation", "maillard"],
    sources: ["codex", "faoMilk"]
  }),
  article("emulsification", "physchem", L("Эмульгирование", "Emulgieren"), {
    synonyms: L(["эмульгирование", "получение эмульсий"], ["Emulgieren", "Emulsionsherstellung"]),
    simple: L("Смешивание двух несмешивающихся жидкостей, например масла и воды, в устойчивую эмульсию.", "Mischen zweier nicht mischbarer Flüssigkeiten, etwa Öl und Wasser, zu einer stabilen Emulsion."),
    professional: L("Диспергирование одной фазы в другой с помощью механической энергии и эмульгаторов; стабильность определяется размером капель, межфазным натяжением и свойствами рецептуры.", "Dispergieren einer Phase in einer anderen mit mechanischer Energie und Emulgatoren; die Stabilität hängt von Tropfengröße, Grenzflächenspannung und Rezeptur ab."),
    principle: L("Механическая энергия дробит капли, а эмульгаторы снижают межфазное натяжение и препятствуют коалесценции.", "Mechanische Energie zerkleinert Tropfen; Emulgatoren senken die Grenzflächenspannung und hemmen die Koaleszenz."),
    purpose: L("Создать однородную стабильную структуру продукта.", "Eine homogene, stabile Produktstruktur erzeugen."),
    stages: steps([
      ["Подготовка фаз", "Vorbereitung der Phasen"],
      ["Внесение эмульгатора", "Zugabe des Emulgators"],
      ["Диспергирование", "Dispergieren"],
      ["Стабилизация и охлаждение", "Stabilisierung und Abkühlen"],
      ["Контроль размера капель", "Kontrolle der Tropfengröße"]
    ]),
    equipment: L("Гомогенизаторы, роторно-статорные смесители, коллоидные мельницы, ультразвуковые диспергаторы.", "Homogenisatoren, Rotor-Stator-Mischer, Kolloidmühlen, Ultraschalldispergatoren."),
    parameters: L(["Соотношение фаз и состав рецептуры.", "Тип и дозировка эмульгатора.", "Энергия и время диспергирования.", "Температура и вязкость."], ["Phasenverhältnis und Rezeptur.", "Art und Dosierung des Emulgators.", "Energie und Dauer der Dispergierung.", "Temperatur und Viskosität."]),
    applications: L("Майонез, соусы, мороженое, молочные напитки, косметические аналоги в пище.", "Mayonnaise, Saucen, Speiseeis, Milchgetränke."),
    effects: L("Однородность, кремовая текстура, стабильность при хранении.", "Homogenität, cremige Textur, Lagerstabilität."),
    advantages: L("Позволяет совмещать водную и жировую фазы; улучшает текстуру.", "Ermöglicht die Kombination wässriger und fetter Phasen; verbessert die Textur."),
    limitations: L("Эмульсии термодинамически нестабильны; требуют эмульгаторов и контроля условий.", "Emulsionen sind thermodynamisch instabil; Emulgatoren und Prozesskontrolle sind erforderlich."),
    related: ["homogenisation", "pasteurisation"],
    sources: ["faoFruit", "codex"]
  }),
  article("homogenisation", "physchem", L("Гомогенизация", "Homogenisieren"), {
    synonyms: L(["гомогенизация", "диспергирование"], ["Homogenisieren", "Feinzerkleinerung"]),
    simple: L("Сильное измельчение капель или частиц, чтобы продукт стал однородным.", "Starke Zerkleinerung von Tropfen oder Partikeln für ein gleichmäßiges Produkt."),
    professional: L("Механическое диспергирование при высоком давлении или сдвиге для уменьшения размеров капель/частиц и повышения стабильности; результат зависит от давления, температуры и числа проходов.", "Mechanische Dispergierung unter hohem Druck oder Schergefälle zur Verkleinerung von Tropfen/Partikeln und Erhöhung der Stabilität; das Ergebnis hängt von Druck, Temperatur und Durchläufen ab."),
    principle: L("Высокое давление и узкие зазоры создают сдвиг и кавитацию, дробящие капли.", "Hoher Druck und enge Spalte erzeugen Scherung und Kavitation, die Tropfen zerkleinern."),
    purpose: L("Получить стабильную однородную эмульсию или суспензию.", "Eine stabile, gleichmäßige Emulsion oder Suspension erhalten."),
    stages: steps([
      ["Подготовка продукта", "Produktvorbereitung"],
      ["Нагрев при необходимости", "Gegebenenfalls Erwärmen"],
      ["Гомогенизация под давлением", "Hochdruckhomogenisierung"],
      ["Охлаждение", "Abkühlen"],
      ["Контроль дисперсности", "Kontrolle der Dispersion"]
    ]),
    equipment: L("Клапанные гомогенизаторы, роторно-статорные установки, ультразвуковые системы.", "Ventilhomogenisatoren, Rotor-Stator-Anlagen, Ultraschallsysteme."),
    parameters: L(["Давление и число проходов.", "Температура продукта.", "Состав и вязкость.", "Размер частиц до обработки."], ["Druck und Anzahl der Durchläufe.", "Produkttemperatur.", "Zusammensetzung und Viskosität.", "Partikelgröße vor der Behandlung."]),
    applications: L("Молоко, сливки, соки, соусы, мороженое.", "Milch, Sahne, Säfte, Saucen, Speiseeis."),
    effects: L("Меньший размер капель, более белый цвет молока, стабильность, изменение текстуры.", "Kleinere Tropfen, weißere Milch, Stabilität, veränderte Textur."),
    advantages: L("Повышает стабильность и однородность; улучшает внешний вид.", "Erhöht Stabilität und Gleichmäßigkeit; verbessert das Aussehen."),
    limitations: L("Может требовать значительной энергии; возможен перегрев и повреждение структуры.", "Kann viel Energie benötigen; Überhitzung und Strukturschäden sind möglich."),
    related: ["emulsification", "pasteurisation"],
    sources: ["faoMilk", "fdaPmo"]
  }),
  article("maillard", "physchem", L("Реакция Майяра", "Maillard-Reaktion"), {
    synonyms: L(["реакция Майяра", "неферментативное потемнение"], ["Maillard-Reaktion", "nichtenzymatische Bräunung"]),
    simple: L("Реакция между сахарами и аминокислотами при нагреве, дающая коричневый цвет и аромат.", "Reaktion zwischen Zuckern und Aminosäuren beim Erhitzen, die braune Farbe und Aroma erzeugt."),
    professional: L("Комплекс последовательных реакций между карбонильными соединениями и аминогруппами с образованием меланоидинов и летучих соединений; скорость зависит от температуры, pH, активности воды и состава.", "Komplexe Folgereaktionen zwischen Carbonylverbindungen und Aminogruppen unter Bildung von Melanoidinen und flüchtigen Verbindungen; die Geschwindigkeit hängt von Temperatur, pH, Wasseraktivität und Zusammensetzung ab."),
    principle: L("Аминокислоты и восстанавливающие сахара образуют промежуточные продукты, которые полимеризуются и дают цвет и аромат.", "Aminosäuren und reduzierende Zucker bilden Zwischenprodukte, die polymerisieren und Farbe sowie Aroma liefern."),
    purpose: L("Формировать вкус, аромат и цвет при нагреве.", "Geschmack, Aroma und Farbe beim Erhitzen erzeugen."),
    stages: steps([
      ["Смешивание реагентов", "Mischen der Reaktanten"],
      ["Нагрев", "Erhitzen"],
      ["Образование промежуточных продуктов", "Bildung von Zwischenprodukten"],
      ["Полимеризация и окрашивание", "Polymerisation und Färbung"],
      ["Охлаждение и стабилизация", "Abkühlen und Stabilisierung"]
    ]),
    equipment: L("Печи, обжарочные аппараты, реакторы, системы контроля температуры и влажности.", "Öfen, Röster, Reaktoren, Temperatur- und Feuchteregelung."),
    parameters: L(["Температура и время.", "pH.", "Активность воды.", "Состав сахаров и аминокислот."], ["Temperatur und Zeit.", "pH-Wert.", "Wasseraktivität.", "Zucker- und Aminosäureprofil."]),
    applications: L("Хлеб, кофе, шоколад, жареное мясо, солод.", "Brot, Kaffee, Schokolade, gebratenes Fleisch, Malz."),
    effects: L("Коричневый цвет, аромат, вкус; при интенсивном нагреве возможно образование нежелательных соединений.", "Braune Farbe, Aroma, Geschmack; bei intensiver Hitze können unerwünschte Verbindungen entstehen."),
    advantages: L("Формирует привлекательные сенсорные свойства.", "Erzeugt attraktive sensorische Eigenschaften."),
    limitations: L("Трудно полностью контролировать; возможен перегрев и образование нежелательных веществ.", "Schwer vollständig zu steuern; Überhitzung und unerwünschte Stoffe sind möglich."),
    related: ["drying", "fermentation"],
    sources: ["efsaAcrylamide", "faoFruit"]
  }),
  article("comminution", "mechanical", L("Измельчение", "Zerkleinern"), {
    synonyms: L(["измельчение", "дробление", "резание"], ["Zerkleinern", "Mahlen", "Schneiden"]),
    simple: L("Уменьшение размера частиц продукта механическим воздействием.", "Mechanische Verkleinerung der Partikel eines Produkts."),
    professional: L("Механическое уменьшение размера частиц резанием, дроблением или истиранием; результат характеризуется гранулометрическим составом и зависит от оборудования и свойств сырья.", "Mechanische Partikelverkleinerung durch Schneiden, Brechen oder Mahlen; das Ergebnis wird durch die Korngrößenverteilung beschrieben und hängt von Anlage und Rohstoffeigenschaften ab."),
    principle: L("Механические силы преодолевают прочность материала и создают новые поверхности.", "Mechanische Kräfte überwinden die Materialfestigkeit und erzeugen neue Oberflächen."),
    purpose: L("Получить нужный размер частиц, текстуру и скорость последующих процессов.", "Gewünschte Partikelgröße, Textur und Geschwindigkeit nachfolgender Prozesse erreichen."),
    stages: steps([
      ["Подготовка сырья", "Rohstoffvorbereitung"],
      ["Подача в измельчитель", "Zuführung zum Zerkleinerer"],
      ["Измельчение", "Zerkleinerung"],
      ["Сортировка или просеивание", "Sortierung oder Siebung"],
      ["Контроль размера частиц", "Kontrolle der Partikelgröße"]
    ]),
    equipment: L("Ножи, мельницы, дробилки, коллоидные мельницы, просеиватели.", "Messer, Mühlen, Brecher, Kolloidmühlen, Siebe."),
    parameters: L(["Размер и форма частиц.", "Влажность и температура.", "Скорость подачи.", "Износ оборудования."], ["Partikelgröße und -form.", "Feuchte und Temperatur.", "Durchsatz.", "Verschleiß der Anlage."]),
    applications: L("Мука, специи, мясной фарш, шоколадная масса, овощные пюре.", "Mehl, Gewürze, Hackfleisch, Schokoladenmasse, Gemüsepüree."),
    effects: L("Увеличение поверхности, изменение текстуры и вкуса, возможный нагрев продукта.", "Größere Oberfläche, veränderte Textur und Geschmack, mögliche Erwärmung."),
    advantages: L("Универсальность; улучшает смешивание и теплопередачу.", "Vielseitig; verbessert Mischen und Wärmeübertragung."),
    limitations: L("Энергоёмкость, износ, риск перегрева и потери аромата.", "Energiebedarf, Verschleiß, Risiko von Überhitzung und Aromaverlust."),
    related: ["mixing", "drying"],
    sources: ["faoFruit", "faoMilk"]
  }),
  article("mixing", "mechanical", L("Смешивание", "Mischen"), {
    synonyms: L(["смешивание", "перемешивание"], ["Mischen", "Durchmischen"]),
    simple: L("Равномерное распределение компонентов друг в друге.", "Gleichmäßige Verteilung von Komponenten ineinander."),
    professional: L("Механическое распределение компонентов до целевой однородности; эффективность определяется типом смесителя, физическими свойствами компонентов и временем.", "Mechanische Verteilung von Komponenten bis zur Zielhomogenität; die Effizienz hängt von Mischertyp, physikalischen Eigenschaften und Mischzeit ab."),
    principle: L("Конвекция, диффузия и сдвиг перемещают частицы и уменьшают неоднородность.", "Konvektion, Diffusion und Scherung bewegen Partikel und verringern die Inhomogenität."),
    purpose: L("Обеспечить однородный состав и стабильное качество.", "Gleichmäßige Zusammensetzung und konstante Qualität sicherstellen."),
    stages: steps([
      ["Дозирование компонентов", "Dosierung der Komponenten"],
      ["Загрузка смесителя", "Beschickung des Mischers"],
      ["Смешивание", "Mischen"],
      ["Контроль однородности", "Kontrolle der Homogenität"],
      ["Выгрузка", "Entleerung"]
    ]),
    equipment: L("Лопастные, планетарные, ленточные и вакуумные смесители.", "Rührwerke, Planeten-, Band- und Vakuummischer."),
    parameters: L(["Время и скорость смешивания.", "Порядок внесения компонентов.", "Размер частиц и плотность.", "Влажность и температура."], ["Mischzeit und Drehzahl.", "Reihenfolge der Zugabe.", "Partikelgröße und Dichte.", "Feuchte und Temperatur."]),
    applications: L("Выпечка, колбасы, соусы, сухие смеси, шоколад.", "Backwaren, Wurst, Saucen, Trockenmischungen, Schokolade."),
    effects: L("Однородность, стабильность рецептуры, равномерность дальнейшей обработки.", "Homogenität, Rezepturstabilität, gleichmäßige Weiterverarbeitung."),
    advantages: L("Необходим для постоянного состава и качества.", "Notwendig für konstante Zusammensetzung und Qualität."),
    limitations: L("Риск расслоения, пересмешивания и загрязнения.", "Risiko von Entmischung, Übermischung und Kontamination."),
    related: ["comminution", "emulsification"],
    sources: ["codex", "faoFruit"]
  }),
  article("freezing", "preservation", L("Замораживание", "Tiefgefrieren"), {
    synonyms: L(["замораживание", "шоковая заморозка"], ["Tiefgefrieren", "Schockfrosten"]),
    simple: L("Охлаждение продукта ниже точки замерзания воды, чтобы замедлить порчу.", "Abkühlen des Produkts unter den Gefrierpunkt des Wassers, um Verderb zu verlangsamen."),
    professional: L("Консервирование путём понижения температуры и превращения значительной части воды в лёд; скорость замораживания влияет на размер кристаллов и качество.", "Konservierung durch Temperaturabsenkung und Umwandlung eines wesentlichen Wasseranteils in Eis; die Gefriergeschwindigkeit beeinflusst Kristallgröße und Qualität."),
    principle: L("Низкая температура подавляет рост микроорганизмов и активность ферментов; вода переходит в лёд.", "Niedrige Temperatur hemmt Mikrobenwachstum und Enzymaktivität; Wasser wird zu Eis."),
    purpose: L("Длительное хранение с сохранением свойств продукта.", "Lange Lagerung unter Erhalt der Produkteigenschaften."),
    stages: steps([
      ["Подготовка и охлаждение", "Vorbereitung und Kühlung"],
      ["Замораживание", "Gefrieren"],
      ["Хранение при низкой температуре", "Lagerung bei niedriger Temperatur"],
      ["Размораживание", "Auftauen"],
      ["Контроль холодовой цепи", "Kontrolle der Kühlkette"]
    ]),
    equipment: L("Скороморозильные аппараты, туннели, плиточные и спиральные замораживатели, холодильные камеры.", "Schockfroster, Tunnel, Platten- und Spiralfroster, Kühlräume."),
    parameters: L(["Температура и скорость замораживания.", "Размер и упаковка продукта.", "Влажность и воздухообмен.", "Стабильность холодовой цепи."], ["Temperatur und Gefriergeschwindigkeit.", "Produktgröße und Verpackung.", "Feuchte und Luftwechsel.", "Stabilität der Kühlkette."]),
    applications: L("Овощи, фрукты, мясо, рыба, готовые блюда, мороженое.", "Gemüse, Obst, Fleisch, Fisch, Fertiggerichte, Speiseeis."),
    effects: L("Замедление порчи, возможное повреждение клеток кристаллами льда.", "Verzögerter Verderb, mögliche Zellschäden durch Eiskristalle."),
    advantages: L("Длительное сохранение свойств без химических консервантов.", "Langer Eigenschaftserhalt ohne chemische Konservierungsstoffe."),
    limitations: L("Требует непрерывной холодовой цепи; после размораживания качество снижается.", "Erfordert durchgängige Kühlkette; nach dem Auftauen sinkt die Qualität."),
    related: ["drying", "pasteurisation"],
    sources: ["faoFruit", "codex"]
  }),
  article("drying", "preservation", L("Сушка", "Trocknung"), {
    synonyms: L(["сушка", "дегидратация"], ["Trocknung", "Dehydratisierung"]),
    simple: L("Удаление воды из продукта, чтобы микроорганизмы не могли расти.", "Entzug von Wasser aus dem Produkt, damit Mikroorganismen nicht wachsen können."),
    professional: L("Термическое или вакуумное удаление влаги с понижением активности воды; режим зависит от продукта, способа теплоподвода и целевой влажности.", "Thermische oder vakuumgestützte Wasserentfernung mit Senkung der Wasseraktivität; das Verfahren hängt von Produkt, Wärmeeintrag und Zielrestfeuchte ab."),
    principle: L("Вода испаряется при подводе тепла; низкая активность воды подавляет микроорганизмы и ферменты.", "Wasser verdampft bei Wärmezufuhr; niedrige Wasseraktivität hemmt Mikroorganismen und Enzyme."),
    purpose: L("Продлить хранение, уменьшить массу и получить новые текстуры.", "Haltbarkeit verlängern, Masse reduzieren und neue Texturen erzeugen."),
    stages: steps([
      ["Подготовка сырья", "Rohstoffvorbereitung"],
      ["Подвод тепла", "Wärmezufuhr"],
      ["Испарение влаги", "Wasserverdampfung"],
      ["Выравнивание влажности", "Feuchteausgleich"],
      ["Упаковка и хранение", "Verpackung und Lagerung"]
    ]),
    equipment: L("Сушильные шкафы, туннельные и распылительные сушилки, вакуумные сушилки, сублиматоры.", "Trockenschränke, Tunnel- und Sprühtrockner, Vakuumtrockner, Gefriertrockner."),
    parameters: L(["Температура и влажность воздуха.", "Скорость воздуха и давление.", "Размер частиц и толщина слоя.", "Целевая активность воды."], ["Temperatur und Luftfeuchte.", "Luftgeschwindigkeit und Druck.", "Partikelgröße und Schichtdicke.", "Ziel-Wasseraktivität."]),
    applications: L("Сухофрукты, специи, сухое молоко, макароны, снеки.", "Trockenfrüchte, Gewürze, Milchpulver, Teigwaren, Snacks."),
    effects: L("Уменьшение массы, изменение цвета и аромата, длительное хранение.", "Masseverlust, Farb- und Aromaveränderung, lange Haltbarkeit."),
    advantages: L("Снижает затраты на хранение и транспортировку; длительная стабильность.", "Senkt Lager- und Transportkosten; lange Stabilität."),
    limitations: L("Потери термолабильных веществ; возможна неравномерность сушки.", "Verluste hitzeempfindlicher Stoffe; ungleichmäßige Trocknung möglich."),
    related: ["freezing", "maillard"],
    sources: ["faoFruit", "faoMilk"]
  }),
  article("cip", "hygiene", L("CIP-мойка", "Cleaning in Place (CIP)"), {
    synonyms: L(["CIP", "безразборная мойка"], ["CIP", "Reinigung ohne Demontage"]),
    simple: L("Промывка оборудования моющими растворами без разборки.", "Reinigung von Anlagen mit Reinigungslösungen ohne Demontage."),
    professional: L("Автоматизированная безразборная очистка внутренних поверхностей оборудования потоками моющих и дезинфицирующих растворов с контролем концентрации, температуры, времени и расхода.", "Automatisierte Reinigung innerer Anlagenoberflächen mit Spül-, Reinigungs- und Desinfektionslösungen unter Kontrolle von Konzentration, Temperatur, Zeit und Durchfluss."),
    principle: L("Механическое действие потока, химическое растворение загрязнений и температура совместно удаляют остатки и микроорганизмы.", "Mechanische Strömung, chemisches Lösen von Verschmutzungen und Temperatur entfernen Rückstände und Mikroorganismen gemeinsam."),
    purpose: L("Обеспечить гигиену оборудования и предотвратить перекрёстное загрязнение.", "Anlagenhygiene sicherstellen und Kreuzkontamination verhindern."),
    stages: steps([
      ["Предварительное ополаскивание", "Vorspülen"],
      ["Щелочная мойка", "Alkalische Reinigung"],
      ["Кислотная мойка", "Saure Reinigung"],
      ["Ополаскивание", "Nachspülen"],
      ["Дезинфекция и контроль", "Desinfektion und Kontrolle"]
    ]),
    equipment: L("CIP-станции, насосы, баки растворов, теплообменники, датчики концентрации и проводимости.", "CIP-Stationen, Pumpen, Lösungstanks, Wärmetauscher, Konzentrations- und Leitfähigkeitssensoren."),
    parameters: L(["Концентрация и тип моющего средства.", "Температура растворов.", "Время и скорость потока.", "Качество ополаскивания и контроль остатков."], ["Konzentration und Art des Reinigungsmittels.", "Temperatur der Lösungen.", "Zeit und Strömungsgeschwindigkeit.", "Qualität des Nachspülens und Rückstandskontrolle."]),
    applications: L("Молочные, пивоваренные, соковые и пищевые линии, танки, трубопроводы.", "Molkerei-, Brauerei-, Saft- und Lebensmittellinien, Tanks, Rohrleitungen."),
    effects: L("Снижение микробиологической нагрузки, удаление остатков, стабильность качества.", "Reduktion der Keimbelastung, Entfernung von Rückständen, gleichbleibende Qualität."),
    advantages: L("Автоматизация, воспроизводимость, меньше разборки и простоев.", "Automatisierung, Reproduzierbarkeit, weniger Demontage und Stillstand."),
    limitations: L("Требует валидации; ошибки концентрации или времени снижают эффективность.", "Erfordert Validierung; Fehler bei Konzentration oder Zeit mindern die Wirksamkeit."),
    related: ["pasteurisation", "fermentation"],
    sources: ["hygiene", "codex", "specific"]
  })
];

// Normalise parameters to bilingual rows for the UI.
window.MELORA_TECHNOLOGIES.forEach(function (item) {
  if (item.parameters && !Array.isArray(item.parameters) && item.parameters.ru) {
    item.parameters = item.parameters.ru.map(function (ru, index) { return { ru: ru, de: item.parameters.de[index] }; });
  }
});

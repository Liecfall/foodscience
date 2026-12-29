/* MELORA Science: texts and sources of the four interactive diagrams (ru/de).
   The diagrams are qualitative: no times, temperatures, pH values or amounts are modelled. */
(function () {
  "use strict";
  function L(ru, de) { return { ru: ru, de: de }; }
  function join(parts) { return L(parts.map(function (p) { return p.ru; }).join(" "), parts.map(function (p) { return p.de; }).join(" ")); }

  var S = {
    emulsifiers: { title: "Jin & Adhikari (2025): Recent Developments and Applications of Food-Based Emulsifiers, Colloids and Interfaces", url: "https://www.mdpi.com/2504-5377/9/5/61" },
    emulsification: { title: "Perrin et al. (2022): Review of High-Frequency Ultrasounds Emulsification Methods, Foods 11, 2194", url: "https://www.mdpi.com/2304-8158/11/15/2194" },
    maillard: { title: "El Hosry et al. (2025): Maillard Reaction: Mechanism, Influencing Parameters, Advantages, Disadvantages, and Food Industrial Applications, Foods 14, 1881", url: "https://www.mdpi.com/2304-8158/14/11/1881" },
    caramel: { title: "Rogers Lab, University of Guelph: Caramelization and Maillard Reaction", url: "https://rogerslab.uoguelph.ca/home/an-introduction-to-food-nutritional-sciences/food-chemistry/carbohydrate-chemistry/caramelization-and-maillard-reaction" },
    denaturation: { title: "LibreTexts, Microbiology (Boundless) 7.7B: Denaturation and Protein Folding", url: "https://bio.libretexts.org/Bookshelves/Microbiology/Microbiology_(Boundless)/07%3A_Microbial_Genetics/7.07%3A_Protein_Modification_Folding_Secretion_and_Degradation/7.7B%3A_Denaturation_and_Protein_Folding" },
    fermented: { title: "Marco et al. (2021): ISAPP consensus statement on fermented foods, Nature Reviews Gastroenterology & Hepatology 18, 196–208", url: "https://doi.org/10.1038/s41575-020-00390-5" },
    fermentation: { title: "LibreTexts, Microbiology (OpenStax) 8.4: Fermentation", url: "https://bio.libretexts.org/Bookshelves/Microbiology/Microbiology_(OpenStax)/08:_Microbial_Metabolism/8.04:_Fermentation" },
    yogurt: { title: "Sfakianakis & Tzia (2014): Conventional and Innovative Processing of Milk for Yogurt Manufacture, Foods 3, 176–193", url: "https://www.mdpi.com/2304-8158/3/1/176" }
  };

  var emulsion = {
    id: "emulsion",
    article: "emulsification",
    title: L("Эмульсия: масло в воде", "Emulsion: Öl in Wasser"),
    goal: L("Увидеть, что дают перемешивание и эмульгатор по отдельности и вместе.", "Sehen, was Rühren und Emulgator einzeln und zusammen bewirken."),
    controls: [
      { id: "mix", label: L("Перемешивание", "Rühren"), initial: "none", options: [["none", L("Нет", "Ohne")], ["weak", L("Слабое", "Leicht")], ["strong", L("Сильное", "Kräftig")]] },
      { id: "emulsifier", label: L("Эмульгатор", "Emulgator"), initial: "no", options: [["no", L("Нет", "Ohne")], ["yes", L("Есть", "Mit")]] }
    ],
    step: { label: L("Момент", "Zeitpunkt"), options: [L("Сразу", "Direkt danach"), L("Позже", "Später"), L("После отстаивания", "Nach dem Stehen")] },
    legend: [
      ["circle", "demo-oil", L("капля масла", "Öltropfen")],
      ["rect", "demo-water", L("вода", "Wasser")],
      ["circle", "demo-ring", L("эмульгатор на поверхности капли", "Emulgator an der Tropfenoberfläche")]
    ],
    describe: function (s) {
      if (s.mix === "none") return L("Масло лежит отдельным слоем поверх воды: без перемешивания капли не образуются.", "Das Öl liegt als eigene Schicht auf dem Wasser: Ohne Rühren entstehen keine Tropfen.");
      var coated = s.emulsifier === "yes";
      if (s.step === 0) {
        var drops = s.mix === "weak"
          ? L("Масло разбито на несколько крупных капель в воде.", "Das Öl ist in wenige große Tropfen zerteilt.")
          : L("Масло разбито на множество мелких капель в воде.", "Das Öl ist in viele kleine Tropfen zerteilt.");
        return coated ? join([drops, L("Каждую каплю окружает эмульгатор.", "Jeder Tropfen ist von Emulgator umhüllt.")]) : drops;
      }
      if (s.step === 1) return coated
        ? L("Эмульгатор мешает каплям сливаться: они остаются отдельными.", "Der Emulgator hemmt das Verschmelzen: Die Tropfen bleiben getrennt.")
        : L("Без эмульгатора капли сталкиваются и сливаются в более крупные.", "Ohne Emulgator stoßen die Tropfen zusammen und verschmelzen zu größeren.");
      return coated
        ? L("Капли не слились, но всплыли кверху: эмульсия начала расслаиваться.", "Die Tropfen sind nicht verschmolzen, aber aufgestiegen: Die Emulsion rahmt auf.")
        : L("Капли слились: масло снова образовало слой сверху.", "Die Tropfen sind verschmolzen: Das Öl bildet oben wieder eine Schicht.");
    },
    why: [
      L("Масло и вода не смешиваются. Эмульсия — это мелкие капли одной жидкости внутри другой.", "Öl und Wasser mischen sich nicht. Eine Emulsion besteht aus feinen Tropfen einer Flüssigkeit in einer anderen."),
      L("Чтобы разбить масло на капли, нужна энергия: взбалтывание, взбивание, гомогенизация. Более интенсивная обработка даёт более мелкие капли.", "Um das Öl in Tropfen zu zerteilen, braucht es Energie: Schütteln, Schlagen oder Homogenisieren. Intensivere Bearbeitung ergibt kleinere Tropfen."),
      L("Эмульгатор собирается на границе масла и воды, снижает поверхностное натяжение и мешает каплям слипаться и сливаться.", "Der Emulgator sammelt sich an der Grenzfläche zwischen Öl und Wasser, senkt die Grenzflächenspannung und hemmt das Zusammenlagern und Verschmelzen der Tropfen."),
      L("Даже с эмульгатором эмульсия не вечна: со временем капли могут всплывать, слипаться и в конце расслаиваться.", "Auch mit Emulgator hält eine Emulsion nicht ewig: Mit der Zeit können die Tropfen aufsteigen, sich zusammenlagern und sich schließlich entmischen.")
    ],
    limits: [
      L("Размеры капель и сроки не показаны: они зависят от рецептуры, температуры и оборудования.", "Tropfengrößen und Zeiten sind nicht maßstabsgetreu: Sie hängen von Rezeptur, Temperatur und Gerät ab."),
      L("Есть особые способы получить долго живущую эмульсию без эмульгатора (например, ультразвук высокой частоты). Здесь показан обычный случай.", "Mit besonderen Verfahren (z. B. hochfrequentem Ultraschall) lassen sich auch ohne Emulgator länger stabile Emulsionen herstellen. Gezeigt ist der übliche Fall.")
    ],
    sources: [S.emulsifiers, S.emulsification]
  };

  var BROWN = [
    L("Поверхность светлая: подрумянивания почти нет.", "Die Oberfläche ist hell: kaum Bräunung."),
    L("Поверхность слегка золотистая.", "Die Oberfläche ist leicht goldgelb."),
    L("Поверхность золотистая.", "Die Oberfläche ist goldbraun."),
    L("Поверхность коричневая.", "Die Oberfläche ist braun."),
    L("Поверхность тёмно-коричневая.", "Die Oberfläche ist dunkelbraun.")
  ];
  /* Ordinal 0..4, only for the drawing: more heat and time brown more, very wet or very dry slows it. */
  function browning(s) {
    var heat = { low: 0, medium: 1, high: 2 }[s.heat];
    return Math.max(0, Math.min(4, heat + s.step - (s.surface === "moist" ? 0 : 1)));
  }
  var maillard = {
    id: "maillard",
    article: "maillard",
    title: L("Реакция Майяра: корочка", "Maillard-Reaktion: die Bräunung"),
    goal: L("Понять, как нагрев, время и влажность поверхности влияют на подрумянивание.", "Verstehen, wie Hitze, Zeit und Feuchte der Oberfläche die Bräunung beeinflussen."),
    controls: [
      { id: "heat", label: L("Нагрев", "Hitze"), initial: "medium", options: [["low", L("Слабый", "Schwach")], ["medium", L("Средний", "Mittel")], ["high", L("Сильный", "Stark")]] },
      { id: "surface", label: L("Поверхность", "Oberfläche"), initial: "moist", options: [["wet", L("Мокрая", "Nass")], ["moist", L("Слегка влажная", "Leicht feucht")], ["dry", L("Совсем сухая", "Ganz trocken")]] }
    ],
    step: { label: L("Время", "Dauer"), options: [L("Мало", "Kurz"), L("Дольше", "Länger"), L("Долго", "Lang")] },
    legend: [
      ["circle", "demo-pigment", L("коричневые пигменты (меланоидины)", "braune Pigmente (Melanoidine)")],
      ["circle", "demo-drop", L("вода на поверхности", "Wasser auf der Oberfläche")],
      ["line", "demo-crack", L("очень сухая поверхность", "sehr trockene Oberfläche")],
      ["line", "demo-heat", L("сила нагрева", "Stärke der Hitze")]
    ],
    level: browning,
    describe: function (s) {
      var level = browning(s);
      var parts = [BROWN[level], L("Условная степень: " + level + " из 4.", "Schematische Stufe: " + level + " von 4.")];
      if (s.surface === "wet") parts.push(L("Вода на поверхности замедляет реакцию.", "Wasser auf der Oberfläche bremst die Reaktion."));
      if (s.surface === "dry") parts.push(L("Очень сухая поверхность тоже замедляет реакцию.", "Auch eine sehr trockene Oberfläche bremst die Reaktion."));
      return join(parts);
    },
    why: [
      L("Реакция Майяра — это реакция восстанавливающих сахаров (например, глюкозы) с аминогруппами аминокислот и белков. Она даёт коричневые пигменты и новые ароматы.", "Bei der Maillard-Reaktion reagieren reduzierende Zucker (z. B. Glucose) mit Aminogruppen von Aminosäuren und Proteinen. Dabei entstehen braune Pigmente und neue Aromen."),
      L("При более высокой температуре и более долгом нагреве подрумянивание обычно идёт сильнее.", "Höhere Temperatur und längeres Erhitzen führen meist zu stärkerer Bräunung."),
      L("Влага действует не по прямой: быстрее всего реакция идёт при средней активности воды (примерно 0,5–0,8), а в очень мокром или очень сухом продукте замедляется.", "Feuchtigkeit wirkt nicht linear: Am schnellsten läuft die Reaktion bei mittlerer Wasseraktivität (etwa 0,5 bis 0,8); in sehr nassen oder sehr trockenen Lebensmitteln ist sie langsamer."),
      L("В щелочной среде реакция идёт быстрее, в кислой — медленнее.", "In alkalischem Milieu läuft sie schneller, in saurem langsamer."),
      L("Это не карамелизация: при карамелизации от нагрева темнеют сами сахара, аминокислоты для неё не нужны.", "Das ist keine Karamellisierung: Dabei bräunen die Zucker selbst durch Hitze, Aminosäuren sind dafür nicht nötig.")
    ],
    limits: [
      L("Цвет на схеме условный: он не говорит, за сколько минут и при какой температуре появится корочка.", "Die Farbe ist schematisch: Sie sagt nicht, nach wie vielen Minuten oder bei welcher Temperatur die Kruste entsteht."),
      L("Цвет корочки не показывает готовность или безопасность продукта.", "Die Bräunung zeigt weder, ob ein Lebensmittel gar ist, noch ob es sicher ist."),
      L("Подгорание и другие процессы при очень сильном нагреве схема не показывает.", "Anbrennen und andere Vorgänge bei sehr starker Hitze zeigt das Modell nicht.")
    ],
    sources: [S.maillard, S.caramel]
  };

  /* 0 folded, 1 partly unfolded, 2 unfolded; the robust example needs one level more. */
  function unfolding(s) { return s.protein === "robust" ? Math.max(0, s.step - 1) : s.step; }
  var denaturation = {
    id: "denaturation",
    article: null,
    title: L("Денатурация белка", "Proteindenaturierung"),
    goal: L("Увидеть, что белок теряет форму, а цепочка аминокислот остаётся целой.", "Sehen, dass ein Protein seine Form verliert, die Aminosäurekette aber ganz bleibt."),
    controls: [
      { id: "agent", label: L("Что действует", "Einfluss"), initial: "heat", options: [["heat", L("Нагрев", "Hitze")], ["acid", L("Кислота", "Säure")]] },
      { id: "protein", label: L("Белок", "Protein"), initial: "sensitive", options: [["sensitive", L("Чувствительный", "Empfindlich")], ["robust", L("Устойчивый", "Robust")]] }
    ],
    step: { label: L("Сила воздействия", "Stärke"), options: [L("Нет", "Keine"), L("Умеренная", "Mäßig"), L("Сильная", "Stark")] },
    legend: [
      ["circle", "demo-residue", L("аминокислоты в цепочке", "Aminosäuren in der Kette")],
      ["line", "demo-bond", L("внутренние взаимодействия", "innere Wechselwirkungen")],
      ["line", "demo-heat", L("нагрев", "Hitze")],
      ["dia", "demo-acid", L("кислота", "Säure")]
    ],
    level: unfolding,
    describe: function (s) {
      var level = unfolding(s);
      if (level === 0 && s.step > 0) return L("Этот белок устойчивее: при такой силе воздействия он ещё держит форму.", "Dieses Protein ist robuster: Bei dieser Stärke behält es noch seine Form.");
      return [
        L("Цепочка свёрнута в компактную форму. Пунктиры — внутренние взаимодействия, удерживающие форму.", "Die Kette ist kompakt gefaltet. Die gestrichelten Linien sind innere Wechselwirkungen, die die Form halten."),
        L("Часть взаимодействий нарушена: участок цепочки развернулся. Сама цепочка не порвана.", "Ein Teil der Wechselwirkungen ist gestört: Ein Abschnitt hat sich entfaltet. Die Kette selbst ist nicht zerrissen."),
        L("Цепочка развернулась почти полностью. Звенья соединены в прежнем порядке.", "Die Kette ist fast vollständig entfaltet. Die Bausteine bleiben in derselben Reihenfolge verbunden.")
      ][level];
    },
    why: [
      L("Белок — это цепочка аминокислот, свёрнутая в определённую форму. Денатурация — потеря этой формы, а с ней часто и работы белка.", "Ein Protein ist eine Kette aus Aminosäuren, die zu einer bestimmten Form gefaltet ist. Bei der Denaturierung geht diese Form verloren und damit oft auch die Funktion."),
      L("Её могут вызывать нагрев, изменение кислотности (pH) и некоторые химические вещества.", "Auslöser können Hitze, Änderungen des pH-Werts oder bestimmte Chemikalien sein."),
      L("Последовательность аминокислот при этом не меняется: денатурация не разрушает сами аминокислоты.", "Die Reihenfolge der Aminosäuren ändert sich dabei nicht: Die Denaturierung zerstört nicht die Aminosäuren selbst."),
      L("Когда это происходит, зависит от белка и среды. Например, пепсин работает только при очень низком pH, а при более высоком его форма начинает меняться.", "Wann das passiert, hängt vom Protein und seiner Umgebung ab. Pepsin etwa arbeitet nur bei sehr niedrigem pH-Wert; bei höherem beginnt sich seine Form zu verändern."),
      L("Иногда белок может свернуться обратно, но не всегда: жареное яйцо снова не станет сырым.", "Manchmal kann sich ein Protein zurückfalten, aber nicht immer: Ein Spiegelei wird nicht wieder roh.")
    ],
    limits: [
      L("Форма цепочки нарисована для наглядности и не является структурой конкретного белка; «чувствительный» и «устойчивый» — условные примеры.", "Die Form der Kette ist frei gezeichnet und keine Struktur eines bestimmten Proteins; „empfindlich“ und „robust“ sind Beispieltypen."),
      L("Денатурация — не стерилизация: по ней нельзя судить о безопасности продукта.", "Denaturierung ist keine Sterilisation: Sie sagt nichts über die Sicherheit eines Lebensmittels aus.")
    ],
    sources: [S.denaturation]
  };

  var fermentation = {
    id: "fermentation",
    article: "fermentation",
    title: L("Ферментация: кто что производит", "Fermentation: Wer bildet was?"),
    goal: L("Сравнить, что из сахара получают дрожжи и молочнокислые бактерии.", "Vergleichen, was Hefen und Milchsäurebakterien aus Zucker machen."),
    controls: [
      { id: "culture", label: L("Микроорганизмы", "Mikroorganismen"), initial: "yeast", options: [["yeast", L("Дрожжи (тесто)", "Hefen (Teig)")], ["lactic", L("Молочнокислые бактерии (йогурт)", "Milchsäurebakterien (Joghurt)")]] }
    ],
    step: { label: L("Этап", "Stadium"), options: [L("Начало", "Start"), L("Идёт брожение", "Gärung läuft"), L("Результат", "Ergebnis")] },
    legend: [
      ["hex", "demo-sugar", L("сахар", "Zucker"), "yeast"],
      ["oval", "demo-yeast", L("дрожжи", "Hefen"), "yeast"],
      ["circle", "demo-gas", L("углекислый газ", "Kohlendioxid"), "yeast"],
      ["dia", "demo-ethanol", L("этанол", "Ethanol"), "yeast"],
      ["hex", "demo-sugar", L("молочный сахар (лактоза)", "Milchzucker (Laktose)"), "lactic"],
      ["oval", "demo-bacteria", L("молочнокислые бактерии", "Milchsäurebakterien"), "lactic"],
      ["tri", "demo-acid", L("молочная кислота", "Milchsäure"), "lactic"],
      ["circle", "demo-casein", L("белки казеина", "Kaseinproteine"), "lactic"]
    ],
    describe: function (s) {
      return (s.culture === "yeast" ? [
        L("В тесте есть дрожжи и сахара; газа пока нет.", "Im Teig sind Hefen und Zucker; noch ist kein Gas entstanden."),
        L("Дрожжи расходуют сахара: появляются пузырьки углекислого газа и этанол.", "Die Hefen verbrauchen Zucker: Es entstehen Kohlendioxidbläschen und Ethanol."),
        L("Пузырьки газа подняли тесто. Сахаров стало меньше.", "Die Gasbläschen haben den Teig angehoben. Es ist weniger Zucker übrig.")
      ] : [
        L("В молоке есть молочнокислые бактерии, молочный сахар и белки казеина.", "In der Milch sind Milchsäurebakterien, Milchzucker und Kaseinproteine."),
        L("Бактерии превращают молочный сахар в молочную кислоту: молоко становится кислее.", "Die Bakterien wandeln Milchzucker in Milchsäure um: Die Milch wird saurer."),
        L("Белки казеина объединились в сеть: молоко загустело в йогурт.", "Die Kaseinproteine haben sich zu einem Netz verbunden: Aus der Milch ist Joghurt geworden.")
      ])[s.step];
    },
    why: [
      L("Ферментированные продукты получают благодаря желательному росту микроорганизмов и ферментативным превращениям компонентов пищи.", "Fermentierte Lebensmittel entstehen durch erwünschtes Wachstum von Mikroorganismen und enzymatische Umwandlungen von Lebensmittelbestandteilen."),
      L("Дрожжи превращают сахара в этанол и углекислый газ. Газ поднимает хлебное тесто.", "Hefen wandeln Zucker in Ethanol und Kohlendioxid um. Das Gas lässt Brotteig aufgehen."),
      L("Молочнокислые бактерии превращают молочный сахар в молочную кислоту. Молоко закисает, белки казеина образуют сгусток, и получается йогурт.", "Milchsäurebakterien wandeln Milchzucker in Milchsäure um. Die Milch wird sauer, die Kaseinproteine bilden ein Gel, und so entsteht Joghurt."),
      L("Не в каждом ферментированном продукте остаются живые микроорганизмы: при выпечке хлеба дрожжи погибают.", "Nicht jedes fermentierte Lebensmittel enthält noch lebende Mikroorganismen: Beim Brotbacken sterben die Hefen ab.")
    ],
    limits: [
      L("Количество фигурок условное: схема не показывает число микроорганизмов, pH, объём газа или время.", "Die Anzahl der Symbole ist schematisch: Das Modell zeigt weder Keimzahlen noch pH-Wert, Gasvolumen oder Zeiten."),
      L("Это не рецепт: для брожения дома нужны проверенные инструкции с правилами безопасности.", "Das ist kein Rezept: Für das Fermentieren zu Hause braucht es geprüfte Anleitungen mit Sicherheitsregeln.")
    ],
    sources: [S.fermented, S.fermentation, S.yogurt]
  };

  var data = { checkedAt: "2026-12-29", demos: [emulsion, maillard, denaturation, fermentation] };
  if (typeof window !== "undefined") window.MeloraDemoData = data;
  if (typeof module !== "undefined" && module.exports) module.exports = data;
})();

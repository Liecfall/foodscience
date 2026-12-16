/* Longer texts for selected reference pages (RU/DE). Shown by technology-ui.js and scripts/build-reference.mjs. */
window.MELORA_ARTICLES = {
  "glossary/maillard": {
    checkedAt: "2026-12-16",
    ru: [
      ["Что происходит", "Реакция начинается, когда карбонильная группа восстанавливающего сахара (например, глюкозы или фруктозы) соединяется с аминогруппой аминокислоты или белка. Сначала образуются бесцветные промежуточные продукты. Затем они распадаются на множество ароматических веществ, в том числе в ходе расщепления по Штрекеру. На последней стадии возникают меланоидины, коричневые пигменты. Поэтому корочка хлеба, обжаренный кофе и жареное мясо пахнут и выглядят иначе, чем сырьё. Это не карамелизация: при карамелизации меняется сам сахар, без участия аминокислот."],
      ["От чего зависит скорость", "Реакцию ускоряют более высокая температура, более долгий нагрев и щелочная среда. Быстрее всего она идёт при средней активности воды, примерно от 0,5 до 0,8. В кислой среде, а также в очень сухом или очень влажном продукте она замедляется."],
      ["На кухне", "Мокрое мясо на сковороде сначала парится: пока вода испаряется, поверхность не нагревается заметно выше 100 °C, и корочка образуется медленно. Поэтому мясо обсушивают и не кладут на сковороду слишком много кусков сразу. Щепотка соды ускоряет потемнение лука, а кислый маринад, наоборот, притормаживает его."],
      ["На производстве и обратная сторона", "При выпечке, обжарке кофе и какао и сушке солода цвет и аромат регулируют температурой, временем, влажностью и pH. Выше примерно 120 °C в крахмалистых продуктах может образовываться акриламид, который Международное агентство по изучению рака относит к вероятным канцерогенам. Практическое правило: запекать и жарить до золотистого, а не до тёмного цвета."]
    ],
    de: [
      ["Was passiert", "Die Reaktion beginnt, wenn die Carbonylgruppe eines reduzierenden Zuckers, etwa Glucose oder Fructose, auf die Aminogruppe einer Aminosäure oder eines Proteins trifft. Zuerst entstehen farblose Zwischenprodukte. Diese zerfallen dann in zahlreiche Aromastoffe, unter anderem beim sogenannten Strecker-Abbau. Am Ende bilden sich Melanoidine, braune Pigmente. Deshalb riechen und sehen Brotkruste, gerösteter Kaffee und gebratenes Fleisch ganz anders aus als die Rohware. Mit Karamellisieren ist das nicht zu verwechseln: Dabei verändert sich der Zucker allein, ohne Aminosäuren."],
      ["Was das Tempo bestimmt", "Höhere Temperaturen, längeres Erhitzen und ein alkalisches Milieu beschleunigen die Reaktion. Am schnellsten läuft sie bei mittlerer Wasseraktivität, ungefähr zwischen 0,5 und 0,8. Im Sauren sowie in sehr trockenen oder sehr feuchten Lebensmitteln verläuft sie langsamer."],
      ["In der Küche", "Nasses Fleisch dämpft in der Pfanne zunächst: Solange Wasser verdampft, wird die Oberfläche kaum heißer als 100 °C, und die Kruste entsteht nur langsam. Deshalb tupft man Fleisch trocken und legt nicht zu viele Stücke gleichzeitig in die Pfanne. Eine Prise Natron lässt Zwiebeln schneller bräunen, eine saure Marinade bremst die Bräunung dagegen."],
      ["In der Produktion und die Kehrseite", "Beim Backen, beim Rösten von Kaffee und Kakao und beim Darren von Malz werden Farbe und Aroma über Temperatur, Zeit, Feuchte und pH-Wert gesteuert. Oberhalb von etwa 120 °C kann in stärkehaltigen Lebensmitteln Acrylamid entstehen, das die Internationale Agentur für Krebsforschung als wahrscheinlich krebserregend einstuft. Als Faustregel gilt: vergolden statt verkohlen."]
    ],
    sources: [
      { title: "El Hosry et al. (2025): Maillard Reaction: Mechanism, Influencing Parameters, Advantages, Disadvantages, and Food Industrial Applications, Foods 14, 1881", url: "https://www.mdpi.com/2304-8158/14/11/1881" },
      { title: "Frontiers in Nutrition (2022): Insights into flavor and key influencing factors of Maillard reaction products", url: "https://www.frontiersin.org/journals/nutrition/articles/10.3389/fnut.2022.973677/full" }
    ]
  },
  "glossary/water-activity": {
    checkedAt: "2026-12-16",
    ru: [
      ["Что это такое", "Активность воды (aw) показывает, насколько вода в продукте свободна и доступна. Это отношение давления водяного пара над продуктом к давлению пара над чистой водой при той же температуре. Значение лежит между 0 и 1. Это не то же самое, что влажность: соль и сахар связывают воду, и продукт с большим количеством воды может иметь невысокую aw. С повышением температуры aw растёт."],
      ["Типичные значения", "Свежее мясо, рыба и сырые овощи: около 0,99. Хлеб: от 0,91 до 0,98. Салями: около 0,82. Варенье и желе: от 0,75 до 0,80. Сухофрукты: от 0,60 до 0,65. Печенье: ниже 0,60."],
      ["Почему это важно для безопасности", "Микроорганизмам нужен свой минимум aw. Большинству грамотрицательных бактерий требуется около 0,97, большинству грамположительных 0,90, дрожжам 0,88, плесеням 0,80. Золотистый стафилококк растёт уже с 0,86, но токсин образует лишь примерно с 0,93. Отдельные сухолюбивые плесени выживают и растут вблизи 0,61. Низкая aw не убивает микробы, а только не даёт им размножаться."],
      ["Как её снижают", "Сушкой (вяленое мясо), добавлением соли или сахара (солёная рыба, варенье), замораживанием, когда вода уходит в лёд, или сочетанием способов. Вода переходит от большей aw к меньшей, поэтому хрустящее печенье рядом с влажным пирогом размокает, а сухарики в салате быстро мягчеют. Производители учитывают это в начинках, глазурях и упаковке."]
    ],
    de: [
      ["Was der Wert beschreibt", "Die Wasseraktivität (aw) gibt an, wie frei verfügbar das Wasser in einem Lebensmittel ist. Sie ist das Verhältnis des Wasserdampfdrucks über dem Lebensmittel zum Dampfdruck über reinem Wasser bei gleicher Temperatur und liegt zwischen 0 und 1. Sie ist nicht dasselbe wie der Wassergehalt: Salz und Zucker binden Wasser, sodass auch ein wasserreiches Produkt eine niedrige aw haben kann. Mit steigender Temperatur nimmt die aw zu."],
      ["Typische Werte", "Frisches Fleisch, Fisch und rohes Gemüse: etwa 0,99. Brot: 0,91 bis 0,98. Salami: rund 0,82. Konfitüre und Gelee: 0,75 bis 0,80. Trockenfrüchte: 0,60 bis 0,65. Kekse: unter 0,60."],
      ["Warum das für die Sicherheit zählt", "Jede Gruppe von Mikroorganismen braucht eine Mindest-aw. Die meisten gramnegativen Bakterien benötigen etwa 0,97, die meisten grampositiven 0,90, Hefen 0,88 und Schimmelpilze 0,80. Staphylococcus aureus wächst schon ab 0,86, bildet sein Toxin aber erst ab ungefähr 0,93. Einige trockenheitsliebende Schimmelpilze wachsen noch nahe 0,61. Eine niedrige aw tötet Keime nicht ab, sie verhindert nur ihre Vermehrung."],
      ["Wie man sie senkt", "Durch Trocknen (Trockenfleisch), durch Zugabe von Salz oder Zucker (Salzfisch, Konfitüre), durch Gefrieren, bei dem Wasser als Eis gebunden wird, oder durch eine Kombination. Wasser wandert von höherer zu niedrigerer aw: Deshalb wird ein knuspriger Keks neben feuchtem Kuchen weich, und Croûtons im Salat verlieren schnell ihren Biss. Hersteller berücksichtigen das bei Füllungen, Glasuren und Verpackungen."]
    ],
    sources: [
      { title: "Province of Manitoba: Water Content and Water Activity, Two Factors That Affect Food Safety", url: "https://www.gov.mb.ca/agriculture/food-safety/education-resources/water-content-water-activity.html" }
    ]
  },
  "glossary/viscosity": {
    checkedAt: "2026-12-16",
    ru: [
      ["Что это такое", "Вязкость показывает, насколько сильно жидкость сопротивляется течению. Чем она выше, тем медленнее продукт стекает, льётся и перемешивается. Динамическую вязкость измеряют в паскаль-секундах (Па·с). У воды при 20 °C она около 0,001 Па·с, у мёда в тысячи раз больше."],
      ["Ньютоновские и неньютоновские продукты", "У воды, растительного масла и жидких соков вязкость при данной температуре почти не зависит от того, как быстро их перемешивают: такие жидкости называют ньютоновскими. Густые пюре, пасты и многие соусы ведут себя иначе. Кетчуп в покое почти не течёт, а после встряхивания льётся легко: с ростом сдвига его вязкость падает."],
      ["Температура и состав", "При охлаждении жидкости обычно густеют, при нагреве становятся жиже. Мёд из холодильника тянется с трудом, тёплый льётся тонкой струёй. На вязкость влияют растворённые вещества, частицы, крахмал и другие загустители, а в эмульсиях доля капель: чем больше масла в майонезе, тем он плотнее."],
      ["На кухне и на производстве", "Соус, который в горячей сковороде кажется жидким, на тарелке станет заметно гуще, поэтому консистенцию оценивают при температуре подачи. Загустить можно увариванием, крахмалом или эмульгированием. На производстве вязкость определяет выбор насосов, скорость теплообмена и точность фасовки. Измеряют её вискозиметрами и реометрами, всегда указывая температуру, а для неньютоновских продуктов ещё и скорость сдвига. Без этих условий два числа сравнивать нельзя."]
    ],
    de: [
      ["Was der Begriff bedeutet", "Die Viskosität beschreibt, wie stark sich eine Flüssigkeit dem Fließen widersetzt. Je höher sie ist, desto langsamer tropft, fließt und vermischt sich ein Produkt. Die dynamische Viskosität wird in Pascalsekunden (Pa·s) angegeben. Wasser hat bei 20 °C etwa 0,001 Pa·s, Honig ein Tausendfaches davon und mehr."],
      ["Newtonsch oder nicht", "Bei Wasser, Speiseöl und dünnen Säften hängt die Viskosität bei gegebener Temperatur kaum davon ab, wie schnell man rührt: Man nennt sie newtonsche Flüssigkeiten. Dicke Pürees, Pasten und viele Soßen verhalten sich anders. Ketchup fließt in Ruhe fast nicht, nach kräftigem Schütteln dagegen leicht: Mit zunehmender Scherung sinkt seine Viskosität."],
      ["Temperatur und Zusammensetzung", "Beim Abkühlen werden Flüssigkeiten in der Regel dicker, beim Erwärmen dünner. Honig aus dem Kühlschrank zieht zähe Fäden, warmer Honig läuft in dünnem Strahl. Gelöste Stoffe, Partikel, Stärke und andere Verdickungsmittel erhöhen die Viskosität. In Emulsionen zählt auch der Tröpfchenanteil: Je mehr Öl eine Mayonnaise enthält, desto fester wird sie."],
      ["In Küche und Produktion", "Eine Soße, die in der heißen Pfanne dünn wirkt, ist auf dem Teller deutlich dicker. Deshalb beurteilt man die Konsistenz bei Serviertemperatur. Andicken lässt sie sich durch Reduzieren, mit Stärke oder durch Emulgieren. In der Produktion bestimmt die Viskosität die Wahl der Pumpen, den Wärmeübergang und die Genauigkeit beim Abfüllen. Gemessen wird mit Viskosimetern und Rheometern, stets mit Angabe der Temperatur und bei nicht-newtonschen Produkten auch der Scherrate. Ohne diese Angaben lassen sich zwei Werte nicht vergleichen."]
    ],
    sources: [
      { title: "Mathijssen et al.: Culinary fluid mechanics and other currents in food science (arXiv:2201.12128)", url: "https://arxiv.org/abs/2201.12128" }
    ]
  },
  "technology/homogenisation": {
    checkedAt: "2026-12-16",
    ru: [
      ["Что происходит с молоком", "Молоко под давлением пропускают через узкий зазор. Из-за высокой скорости возникают турбулентные вихри, которые разбивают жировые шарики: их средний диаметр уменьшается примерно с 3,5 мкм до менее чем 1 мкм. Поверхность жира увеличивается в несколько раз, и прежней оболочки на неё не хватает. Новую поверхность покрывают белки молока, главным образом казеин."],
      ["Давление на практике", "Для молока обычно используют давление от 10 до 25 МПа (100–250 бар), в зависимости от требуемого срока хранения; возможны и другие значения. Гомогенизатор представляет собой насос высокого давления с гомогенизирующей головкой."],
      ["Что это даёт", "Сливки отстаиваются гораздо медленнее, цвет становится белее, вкус ощущается полнее, жир меньше окисляется, а кисломолочные продукты получаются стабильнее."],
      ["Где есть пределы", "Гомогенизированное молоко чувствительнее к свету, из-за чего может появиться посторонний «солнечный» привкус. Для полутвёрдых и твёрдых сыров оно подходит хуже: сгусток выходит слишком мягким и плохо отдаёт сыворотку. Гомогенизация не заменяет пастеризацию: её задача в структуре продукта, а не в уничтожении микробов."],
      ["На кухне", "Похожий принцип работает, когда погружным блендером превращают масло и яйцо в майонез: крупные капли дробятся на мелкие, а эмульгатор из желтка покрывает их поверхность. Капли получаются гораздо крупнее, чем в промышленном гомогенизаторе."]
    ],
    de: [
      ["Was mit der Milch geschieht", "Die Milch wird unter Druck durch einen engen Spalt gepresst. Durch die hohe Geschwindigkeit entstehen turbulente Wirbel, die die Fettkügelchen zerschlagen: Ihr mittlerer Durchmesser sinkt von etwa 3,5 µm auf unter 1 µm. Die Fettoberfläche vergrößert sich um ein Mehrfaches, sodass die ursprüngliche Membran nicht mehr ausreicht. Die neue Oberfläche wird von Milchproteinen bedeckt, vor allem von Casein."],
      ["Druck in der Praxis", "Bei Milch liegt der Druck häufig zwischen 10 und 25 MPa (100 bis 250 bar), je nach gewünschter Haltbarkeit; auch andere Werte sind möglich. Ein Homogenisator ist eine Hochdruckpumpe mit einer Homogenisiervorrichtung."],
      ["Was es bringt", "Die Milch rahmt viel langsamer auf, wirkt weißer und schmeckt vollmundiger, das Fett oxidiert weniger leicht, und Sauermilcherzeugnisse werden stabiler."],
      ["Wo es Grenzen gibt", "Homogenisierte Milch reagiert empfindlicher auf Licht, wodurch ein Fehlgeschmack entstehen kann, der sogenannte Lichtgeschmack. Für Schnitt- und Hartkäse eignet sie sich weniger: Die Gallerte wird zu weich und gibt die Molke schlecht ab. Das Homogenisieren ersetzt das Pasteurisieren nicht. Es verändert die Struktur des Produkts und dient nicht dazu, Keime abzutöten."],
      ["In der Küche", "Ein ähnliches Prinzip wirkt, wenn man mit dem Stabmixer aus Öl und Ei eine Mayonnaise herstellt: Große Tropfen werden zu kleinen zerteilt, und der Emulgator aus dem Eigelb umhüllt ihre Oberfläche. Die Tropfen bleiben allerdings deutlich größer als im industriellen Homogenisator."]
    ],
    sources: [
      { title: "Tetra Pak: Dairy Processing Handbook, Chapter 7.3 Homogenizers", url: "https://dairyprocessinghandbook.tetrapak.com/chapter/homogenizers" }
    ]
  },
  "technology/freezing": {
    checkedAt: "2026-12-16",
    ru: [
      ["Что значит «быстрозамороженный»", "В Германии «tiefgefroren» имеет правовое определение: продукт должен пройти диапазон максимального образования кристаллов льда так быстро, как это нужно для данного вида продукта, а затем постоянно храниться при −18 °C или ниже. При перевозке и в торговле допускаются лишь ограниченные отклонения, не более 3 °C."],
      ["Почему важна скорость", "Чем медленнее идёт замораживание, тем крупнее кристаллы льда. Крупные кристаллы повреждают клетки, и после оттаивания из продукта вытекает сок. Поэтому промышленность использует шоковую заморозку. Салат, помидоры и огурцы, где много воды, после заморозки теряют упругость в любом случае."],
      ["Безопасность", "При минусовой температуре микробы не размножаются, но многие из них выживают и после оттаивания снова растут. Размораживать лучше в холодильнике. Оттаявшие сырое мясо и рыбу перед повторной заморозкой нужно полностью приготовить."],
      ["Дома", "Морозильник настраивают на −18 °C или холоднее. Готовые блюда сначала остужают, упаковывают плотно и плоскими порциями и не складывают свежие пакеты друг на друга. Если в упаковке остаётся воздух, появляется «морозный ожог»: сухие пятна, неопасные, но портящие вкус. Сырые овощи, кроме спаржи, перед заморозкой бланшируют, чтобы лучше сохранить цвет и питательные вещества."],
      ["Ориентировочные сроки", "Овощи: 6–12 месяцев, фрукты: 9–12 месяцев, мясо и рыба: от 1 до 12 месяцев, выпечка: 1–3 месяца. Чем жирнее продукт, тем короче срок."]
    ],
    de: [
      ["Was „tiefgefroren“ bedeutet", "In Deutschland ist der Begriff rechtlich festgelegt: Das Lebensmittel muss den Bereich der maximalen Eiskristallbildung so schnell durchlaufen, wie es seine Art erfordert, und danach ständig bei −18 °C oder kälter gehalten werden. Beim Versand und im Handel sind nur begrenzte Abweichungen von höchstens 3 °C zulässig."],
      ["Warum das Tempo zählt", "Große Eiskristalle beschädigen die Zellen, sodass beim Auftauen Saft austritt. Die Industrie arbeitet deshalb mit Schockfrosten. Wasserreiche Lebensmittel wie Salat, Tomaten oder Gurken verlieren nach dem Einfrieren trotzdem ihren Biss."],
      ["Sicherheit", "Bei Minusgraden vermehren sich Keime nicht, viele überleben aber und wachsen nach dem Auftauen weiter. Am besten taut man im Kühlschrank auf. Aufgetautes rohes Fleisch und aufgetauter Fisch sollten vor erneutem Einfrieren vollständig durchgegart werden."],
      ["Zu Hause", "Das Gefriergerät wird auf −18 °C oder kälter eingestellt. Gekochtes lässt man erst abkühlen, verpackt es dicht in flachen Portionen und stapelt die frischen Beutel beim Einfrieren nicht. Bleibt Luft in der Verpackung, entsteht Gefrierbrand: trockene Stellen, die nicht gefährlich sind, aber den Geschmack mindern. Rohes Gemüse, außer Spargel, wird vor dem Einfrieren blanchiert, damit Farbe und Nährstoffe besser erhalten bleiben."],
      ["Ungefähre Lagerdauer", "Gemüse: 6 bis 12 Monate, Obst: 9 bis 12 Monate, Fleisch und Fisch: 1 bis 12 Monate, Backwaren: 1 bis 3 Monate. Je fetter ein Lebensmittel ist, desto kürzer hält es."]
    ],
    sources: [
      { title: "TLMV § 1: Begriffsbestimmung tiefgefrorener Lebensmittel", url: "https://www.gesetze-im-internet.de/tlmv/__1.html" },
      { title: "TLMV § 2: Anforderungen an das Tiefgefrieren", url: "https://www.gesetze-im-internet.de/tlmv/__2.html" },
      { title: "AGES: Sicher kochen", url: "https://www.ages.at/mensch/ernaehrung-lebensmittel/ernaehrungsempfehlungen/sicher-kochen" },
      { title: "Verbraucherzentrale Niedersachsen: Tipps und Tricks beim Einfrieren und Auftauen", url: "https://www.verbraucherzentrale-niedersachsen.de/wissen/lebensmittel/gesund-ernaehren/tipps-und-tricks-beim-einfrieren-und-auftauen-120371" }
    ]
  }
};

/* UI labels for the pilot nutrient dataset. Data itself lives in food-nutrients.js. */
window.MELORA_NUTRIENT_LABELS = {
  ru: {
    tabs: {
      overview: "Обзор",
      nutrition: "Пищевая ценность",
      micronutrients: "Витамины и минералы",
      aminoAcids: "Аминокислоты",
      fattyAcids: "Жирные кислоты",
      sources: "Источники"
    },
    groups: { vitamins: "Витамины", minerals: "Минералы", aminoAcids: "Аминокислоты", fattyAcids: "Жирные кислоты", other: "Дополнительно" },
    missing: "Данные пока не добавлены.",
    extended: "Расширенные данные",
    sourceTitle: "Источник данных",
    sourceNote: "Значения взяты из официальных баз: Bundeslebensmittelschlüssel BLS 4.0 (Max Rubner-Institut, CC BY 4.0) и USDA FoodData Central (SR Legacy, CC0). Пересчёт на 100 г. Отсутствующие нутриенты не отображаются и не заменяются нулями.",
    fields: { provider: "Издатель", database: "База и версия", description: "Описание продукта в базе", identifier: "Исходный идентификатор", license: "Лицензия", citation: "Цитирование", retrieved: "Дата получения данных", verification: "Проверка данных", verified: "Дата сверки" },
    openSource: "Открыть запись в USDA FoodData Central",
    names: {
      vitaminA: "Витамин A (RAE)", vitaminC: "Витамин C", vitaminD: "Витамин D", vitaminE: "Витамин E", vitaminK: "Витамин K", vitaminK1: "Витамин K1 (филлохинон)", vitaminKTotal: "Витамин K, всего",
      thiamin: "Тиамин (B1)", riboflavin: "Рибофлавин (B2)", niacin: "Ниацин (B3)", pantothenicAcid: "Пантотеновая кислота (B5)",
      vitaminB6: "Витамин B6", vitaminB12: "Витамин B12", folate: "Фолат", folateDFE: "Фолат (DFE)", choline: "Холин",
      calcium: "Кальций", iron: "Железо", magnesium: "Магний", phosphorus: "Фосфор", potassium: "Калий", sodium: "Натрий",
      zinc: "Цинк", copper: "Медь", manganese: "Марганец", selenium: "Селен",
      tryptophan: "Триптофан", threonine: "Треонин", isoleucine: "Изолейцин", leucine: "Лейцин", lysine: "Лизин",
      methionine: "Метионин", cystine: "Цистин", phenylalanine: "Фенилаланин", tyrosine: "Тирозин", valine: "Валин",
      arginine: "Аргинин", histidine: "Гистидин", alanine: "Аланин", asparticAcid: "Аспарагиновая кислота",
      glutamicAcid: "Глутаминовая кислота", glycine: "Глицин", proline: "Пролин", serine: "Серин",
      saturatedFat: "Насыщенные жирные кислоты", monounsaturatedFat: "Мононенасыщенные жирные кислоты",
      polyunsaturatedFat: "Полиненасыщенные жирные кислоты", transFat: "Трансжиры",
      omega3ALA: "Омега-3 ALA (18:3 n-3)", omega3EPA: "Омега-3 EPA (20:5)", omega3DHA: "Омега-3 DHA (22:6)",
      cholesterol: "Холестерин", fiber: "Клетчатка", sugars: "Сахара", water: "Вода"
    }
  },
  de: {
    tabs: {
      overview: "Übersicht",
      nutrition: "Nährwerte",
      micronutrients: "Vitamine und Mineralstoffe",
      aminoAcids: "Aminosäuren",
      fattyAcids: "Fettsäuren",
      sources: "Quellen"
    },
    groups: { vitamins: "Vitamine", minerals: "Mineralstoffe", aminoAcids: "Aminosäuren", fattyAcids: "Fettsäuren", other: "Weitere Werte" },
    missing: "Noch keine Daten hinterlegt.",
    extended: "Erweiterte Daten",
    sourceTitle: "Datenquelle",
    sourceNote: "Werte aus den offiziellen Datenbanken: Bundeslebensmittelschlüssel BLS 4.0 (Max Rubner-Institut, CC BY 4.0) und USDA FoodData Central (SR Legacy, CC0). Bezogen auf 100 g. Fehlende Nährstoffe werden weder angezeigt noch durch Null ersetzt.",
    fields: { provider: "Herausgeber", database: "Datenbank und Version", description: "Produktbeschreibung in der Datenbank", identifier: "Quell-ID", license: "Lizenz", citation: "Zitation", retrieved: "Abgerufen am", verification: "Datenprüfung", verified: "Abgleich am" },
    openSource: "Datensatz in USDA FoodData Central öffnen",
    names: {
      vitaminA: "Vitamin A (RAE)", vitaminC: "Vitamin C", vitaminD: "Vitamin D", vitaminE: "Vitamin E", vitaminK: "Vitamin K", vitaminK1: "Vitamin K1 (Phyllochinon)", vitaminKTotal: "Vitamin K, gesamt",
      thiamin: "Thiamin (B1)", riboflavin: "Riboflavin (B2)", niacin: "Niacin (B3)", pantothenicAcid: "Pantothensäure (B5)",
      vitaminB6: "Vitamin B6", vitaminB12: "Vitamin B12", folate: "Folat", folateDFE: "Folat (DFE)", choline: "Cholin",
      calcium: "Calcium", iron: "Eisen", magnesium: "Magnesium", phosphorus: "Phosphor", potassium: "Kalium", sodium: "Natrium",
      zinc: "Zink", copper: "Kupfer", manganese: "Mangan", selenium: "Selen",
      tryptophan: "Tryptophan", threonine: "Threonin", isoleucine: "Isoleucin", leucine: "Leucin", lysine: "Lysin",
      methionine: "Methionin", cystine: "Cystin", phenylalanine: "Phenylalanin", tyrosine: "Tyrosin", valine: "Valin",
      arginine: "Arginin", histidine: "Histidin", alanine: "Alanin", asparticAcid: "Asparaginsäure",
      glutamicAcid: "Glutaminsäure", glycine: "Glycin", proline: "Prolin", serine: "Serin",
      saturatedFat: "Gesättigte Fettsäuren", monounsaturatedFat: "Einfach ungesättigte Fettsäuren",
      polyunsaturatedFat: "Mehrfach ungesättigte Fettsäuren", transFat: "Transfettsäuren",
      omega3ALA: "Omega-3 ALA (18:3 n-3)", omega3EPA: "Omega-3 EPA (20:5)", omega3DHA: "Omega-3 DHA (22:6)",
      cholesterol: "Cholesterin", fiber: "Ballaststoffe", sugars: "Zucker", water: "Wasser"
    }
  }
};

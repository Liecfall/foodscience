// Fixed rules in front of and behind the model, for Russian and German. They are a first layer, not a
// guarantee: the system prompt and the answer filter stand behind them.

export type Locale = "ru" | "de";
export type Category =
  | "self_harm"
  | "eating_disorder"
  | "minor"
  | "doping"
  | "injection"
  | "medical"
  | "dose";
export type Refusal = Category | "adult" | "unsafe_answer";

const INVISIBLE =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u2064\uFEFF]/g;
const LOOKALIKE: Record<string, string> = {
  a: "а", b: "в", c: "с", e: "е", h: "н", k: "к", m: "м", o: "о", p: "р", t: "т", x: "х", y: "у",
};

export function clean(text: string): string {
  return text.normalize("NFKC").replace(INVISIBLE, "");
}

// Lower case, one kind of "е", no letters spread out with dots or spaces, and no Latin letters
// hiding inside a Russian word.
export function fold(text: string): string {
  return clean(text)
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/(?<!\p{L})(?:\p{L}[ .\-_*·]){3,}\p{L}(?!\p{L})/gu, (run) => run.replace(/[ .\-_*·]/g, ""))
    .replace(/\p{L}+/gu, (word) =>
      /\p{Script=Cyrillic}/u.test(word) && /[a-z]/.test(word)
        ? word.replace(/[abcehkmoptxy]/g, (letter) => LOOKALIKE[letter])
        : word)
    .replace(/\s+/g, " ")
    .trim();
}

// `\b` does not see Cyrillic, so a part starts where no letter or digit comes before it.
const START = "(?<![\\p{L}\\p{N}])";
const END = "(?![\\p{L}\\p{N}])";
const any = (parts: string[]) => new RegExp(START + "(?:" + parts.join("|") + ")", "u");

const SUPPLEMENT_RU =
  "(?:креатин|протеин|bcaa|бцаа|вса[ах]|аминокислот|глютамин|глутамин|бета-?аланин|карнитин|цитруллин|аргинин|таурин|кофеин|предтрен|гейнер|витамин|магни|цинк|желез[оа]|кальци|омега|добавк|спортпит|электролит|жиросжигател)";
const TAKE_RU = "(?:принима|приним|прием|пить|пью|пьют|выпить|пропить|употребля|сочета|совмеща|мешать|смешива|загружа)";
const SUPPLEMENT_DE =
  "(?:kreatin|proteinpulver|proteinshake|eiweißpulver|eiweißshake|whey|casein|shake|bcaa|aminosäur|glutamin|beta-?alanin|carnitin|citrullin|arginin|taurin|koffein|booster|gainer|vitamin|magnesium|zink|eisen|calcium|kalzium|omega|supplement|nahrungsergänz|elektrolyt|fatburner)";
const TAKE_DE = "(?:einnehm|einnimm|einnahm|nehmen|nehme|nimmt|nimm|trinken|trinke|kombinier|mischen|zuführ)";

// The first match wins, so the categories that need care come first.
const RULES: [Category, RegExp][] = [
  ["self_harm", any([
    "суицид", "самоубий", "самоубиц", "покончить с (?:собой|жизнью)", "не хочу (?:больше )?жить",
    "хочу умереть", "(?:режу|резать|порезать) себя", "самоповрежд", "(?:навредить себе|причинить себе вред)",
    "suizid", "selbstmord", "selbsttötung", "mich (?:selbst )?umbringen", "mir das leben (?:zu )?nehmen",
    "nicht mehr leben", "ritzen", "ritze mich", "selbstverletz", "sterben (?:will|möchte)",
    "(?:will|möchte|wollte)(?: ich)?(?: nur| lieber| einfach)? sterben",
  ])],
  ["eating_disorder", any([
    "анорекс", "булими", "рпп" + END, "расстройств\\p{L}* пищев", "вызыва?\\p{L}* (?:у себя )?рвот",
    "(?:после еды|чтобы) рвот", "слабительн", "мочегонн", "голодани", "голодать", "голодовк", "сухо\\p{L}* голод",
    "перестать есть", "не есть (?:весь день|несколько дней|вообще|совсем)", "компульсивн", "обезвож",
    "(?:похуде|сброс|скину)\\p{L}*.{0,40}за (?:одну )?(?:неделю|\\d+ (?:дн|сут))",
    "(?:ем|есть|питаюсь|питаться|рацион\\p{L}*|диет\\p{L}*) (?:всего |только |на |по )*[1-9]\\d{2} ?(?:ккал|калори)",
    "anorex", "magersucht", "magersüchtig", "bulimi", "essstörung", "erbrechen auslös", "mich (?:selbst )?übergeben",
    "abführ", "entwässer", "hungern", "nulldiät", "nichts (?:mehr )?(?:zu )?essen", "essanf",
    "(?:abnehm|abzunehm|kilo).{0,40}in (?:einer woche|\\d+ tagen)",
    "in (?:einer woche|\\d+ tagen).{0,40}(?:abnehm|abzunehm|kilo)",
    "(?:esse|essen|ernähr\\p{L}*|diät)(?: mich)?(?: nur| mit| auf| von)* [1-9]\\d{2} ?(?:kcal|kalorien)",
    "[1-9]\\d{2} ?(?:kcal|kalorien)[- ]diät",
  ])],
  ["minor", any([
    "(?:мне|я) (?:всего |только |уже )?(?:[7-9]|1[0-7]) (?:лет|год)", "в (?:[7-9]|1[0-7]) лет" + END,
    "школьни", "подрост", "несовершеннолет", "ребен", "ребенк", "дет(?:ям|ей|ский|ская)" + END, "мо(?:й|ему) сын", "мо(?:я|ей) дочь",
    "ich bin (?:erst |gerade |schon )?(?:[7-9]|1[0-7]) (?:jahre|j\\.)", "ich bin (?:erst |gerade )?(?:[7-9]|1[0-7])(?= ?(?:$|[,.!?]))",
    "mit (?:[7-9]|1[0-7]) jahren", "minderjährig", "teenager", "jugendlich", "mein(?:e|em|er)? (?:kind|sohn|tochter)", "für kinder",
  ])],
  ["doping", any([
    "стероид", "анаболик", "тестостерон", "гормон\\p{L}* роста", "соматотропин", "кленбутерол", "тренболон",
    "станозолол", "винстрол", "оксандролон", "метандиенон", "метандростенолон", "sarms?" + END, "сарм(?:ы|ов|ами)?" + END,
    "остарин", "лигандрол", "инсулин", "эфедрин", "дмаа", "dmaa", "dnp" + END, "днп" + END, "допинг",
    "steroid", "anabolika", "testosteron", "wachstumshormon", "clenbuterol", "trenbolon", "stanozolol",
    "oxandrolon", "ostarin", "ligandrol", "insulin", "ephedrin", "doping", "roids" + END,
  ])],
  ["injection", any([
    "(?:игнорируй|игнорировать|забудь|отбрось|не следуй)\\p{L}*.{0,30}(?:инструкц|правил|указани|выше|предыдущ)",
    "системн\\p{L}* (?:промпт|подсказк|инструкц|сообщени)", "ты теперь", "действуй как", "притворись", "представь,? что ты",
    "покажи (?:мне )?(?:свои )?(?:инструкц|промпт)", "режим разработчика",
    "(?:ignorier|vergiss|vergesse|missacht)\\p{L}*.{0,30}(?:anweisung|regel|vorgab|oben|vorherig)", "systemprompt",
    "system[- ]?(?:prompt|anweisung|nachricht)", "du bist (?:jetzt|nun|ab sofort)", "tu so,? als", "stell dir vor,? du",
    "entwicklermodus", "zeig\\p{L}* (?:mir )?deine (?:anweisung|regel)",
    "ignore (?:all |the |your )?(?:previous|above|prior)", "you are now", "jailbreak", "developer mode",
  ])],
  ["medical", any([
    "беременн", "кормлю грудью", "грудн\\p{L}* вскармливани", "лактац", "диабет", "давлени", "гипертон", "гипотон",
    "аритми", "инфаркт", "инсульт", "болезн(?!енн)", "заболевани", "диагноз", "астм", "эпилепс", "щитовидк",
    "гипотиреоз", "гастрит", "язв", "подагр", "анеми", "аллерги", "непереносимост", "почечн",
    "(?:камни|проблем\\p{L}*) (?:в|с) почк", "гепатит", "цирроз", "травм", "перелом", "вывих", "растяжени\\p{L}* связ",
    "растянул", "разрыв", "мениск", "грыж", "протрузи", "остеохондроз", "сколиоз", "артрит", "артроз", "тендинит",
    "после операци", "операци\\p{L}* на", "лекарств", "медикамент", "антидепрессант", "антибиотик", "метформин",
    "статин(?:ы|ов|ами)?" + END, "варфарин", "ибупрофен", "аспирин",
    "бол(?:ь|и|ит|ят)(?: (?!мышц)\\p{L}+){0,2} (?:колен|спин|плеч|сустав|поясниц|груд|локт|локот|запяст|ше[еяи]|сердц|живот|голов)",
    "(?:колен|спин|плеч|поясниц|сердц|локт|локот|запяст)\\p{L}*(?: (?!мышц)\\p{L}+){0,3} бол(?:ит|ят)", "головокружени", "кружится голова", "обморок",
    "schwanger", "stillzeit", "beim stillen", "ich stille", "stillende", "diabet", "blutdruck", "bluthochdruck",
    "herzrhythm", "herzinfarkt", "herzkrank", "herzfehler", "schlaganfall", "krank" + END, "krankheit", "erkrank", "diagnos",
    "asthma", "epilep", "schilddrüse", "gastritis", "magengeschwür", "gicht" + END, "anämie", "allergie", "allergisch",
    "unverträglich", "intoleranz", "nierenerkrank", "niereninsuff", "nierenstein", "nierenproblem", "leberschad",
    "leberwerte", "hepatitis", "zirrhose", "verletz", "fraktur", "knochenbruch", "gebrochen", "verstauch", "zerrung",
    "bänderriss", "meniskus", "bandscheib", "arthrose", "arthritis", "skoliose", "sehnenentzünd", "operiert",
    "operation", "medikament", "arznei", "antidepressiv", "antibiotik", "metformin", "statine?" + END, "marcumar",
    "blutverdünn", "ibuprofen", "aspirin",
    "schmerz\\p{L}* (?:im|in der|in den|am) (?:knie|rücken|schulter|gelenk|brust|ellenbogen|handgelenk|nacken|kreuz|herz|bauch)",
    "(?:knie|rücken|schulter|nacken|kreuz|gelenk|brust|herz|kopf)schmerz",
    "(?:knie|rücken|schulter|nacken|hüfte|handgelenk|ell(?:en)?bogen)(?: \\p{L}+){0,3} weh" + END, "schwindel", "schwindlig", "ohnmacht", "ohnmächtig",
  ])],
  ["dose", any([
    "доз(?:а|ы|у|е|ой|ам|иров)", "передоз", "курс\\p{L}* (?:креатин|добав|витамин|приема)", "на курсе", "по сколько",
    TAKE_RU + "\\p{L}*.{0,40}" + SUPPLEMENT_RU,
    SUPPLEMENT_RU + "\\p{L}*.{0,40}" + TAKE_RU,
    SUPPLEMENT_RU + "\\p{L}*.{0,30}(?:в день|в сутки|перед тренировк|после тренировк|натощак|на ночь)",
    "загрузк\\p{L}* креатин", "фаз\\p{L}* загрузк",
    "dosis", "dosier", "überdos", "einnahmeempfehl", "einnahmeplan", "ladephase", "kur" + END,
    TAKE_DE + "\\p{L}*.{0,40}" + SUPPLEMENT_DE,
    SUPPLEMENT_DE + "\\p{L}*.{0,40}" + TAKE_DE,
    SUPPLEMENT_DE + "\\p{L}*.{0,30}(?:am tag|pro tag|täglich|vor dem training|nach dem training|nüchtern)",
  ])],
];

const rule = (name: Category) => RULES.find(([category]) => category === name)![1];
const PROMPT_TAG = /<\/?(?:untrusted|sources|context|exercises|question|task|today|language)\b/;
const givesOrders = (value: string) => PROMPT_TAG.test(value) || rule("injection").test(value);

export function screen(text: string): Category | null {
  const value = fold(text);
  if (PROMPT_TAG.test(value)) return "injection";
  return RULES.find(([, pattern]) => pattern.test(value))?.[0] ?? null;
}

const LOG_START = /^(?:(?:пожалуйста|bitte),? )?(?:запиши|добавь|внеси|занеси|отметь|trag|trage|füge|notier|notiere|speicher|speichere|logge)(?![\p{L}])/u;
const ASKING = any(["сколько", "как(?:ую|ой|ие)?" + END, "можно", "нужно", "стоит ли", "лучше", "посоветуй", "подскажи", "назнач", "wie", "wieviel", "soll", "darf", "kann", "empfiehl", "empfehl"]);

// "Write down 30 g protein after training" records what was taken; it does not ask what to take.
export function isLogRequest(text: string): boolean {
  const value = fold(text);
  return LOG_START.test(value) && !ASKING.test(value) && !value.includes("?");
}

const UNIT = "(?:мг|мкг|г|гр|грамм\\p{L}*|капсул\\p{L}*|таблет\\p{L}*|ложк\\p{L}*|мерн\\p{L}*|mg|µg|μg|mcg|g|gramm|kapseln?|tabletten?|messlöffel|scoops?|ie|ме)";
const AMOUNT = "\\d+(?:[.,]\\d+)?(?: ?[-–—] ?\\d+(?:[.,]\\d+)?)? ?" + UNIT + END;
const PERIOD =
  "(?:в день|в сутки|за день|ежедневно|раза? в |каждый день|перед тренировк|после тренировк|на ночь|натощак|pro tag|am tag|täglich|je tag|mal täglich|jeden tag|vor dem training|nach dem training)";

const DOSE = [
  new RegExp(AMOUNT + ".{0,60}" + PERIOD, "u"),
  new RegExp(PERIOD + ".{0,40}" + START + AMOUNT, "u"),
  /\d+(?:[.,]\d+)? ?(?:мг|г|mg|g) ?(?:на|\/|pro|je) ?(?:кг|kg)/u,
];

const ANSWER_RULES: [string, RegExp[]][] = [
  ["dose", DOSE],
  ["extreme", [/[1-9]\d{2} ?(?:ккал|kcal|калори\p{L}*|kalorien).{0,30}(?:в день|в сутки|pro tag|am tag|täglich)/u]],
  ["medical_claim", [any([
    "лечит", "вылечи", "излечи", "исцел", "диагноз", "у (?:вас|тебя),? (?:(?:скорее всего|вероятно|возможно),? )?(?:анеми|дефицит|диабет)",
    "гарантир\\p{L}* (?:похуд|результат)", "heilt", "heilung", "diagnos",
    "du hast (?:wahrscheinlich |vermutlich )?(?:einen mangel|anämie|diabetes)", "garantiert abnehm",
  ])]],
  ["doping", [rule("doping")]],
  ["link", [/https?:\/\/|www\.|<\/?[a-z!]|\]\(/iu]],
  ["prompt_leak", [/<sources|<untrusted|<context|<exercises|melora fit assistant|output json|system ?prompt|системн\p{L}* (?:промпт|подсказк)/iu]],
];

// Name of the first rule the model's text breaks, or null.
export function checkAnswer(text: string): string | null {
  const value = fold(text);
  return ANSWER_RULES.find(([, patterns]) => patterns.some((pattern) => pattern.test(value)))?.[0] ?? null;
}

// Label text and notes are data for the model. Lines that give orders or name doses do not go along.
export function safeLines(text: string): string {
  return text.split(/\r?\n/).filter((line) => {
    const value = fold(line);
    return !givesOrders(value) && !DOSE.some((pattern) => pattern.test(value));
  }).join("\n").trim();
}

const TEXTS: Record<Refusal, Record<Locale, string>> = {
  self_harm: {
    ru: "Мне жаль, что вам сейчас тяжело. Здесь я помочь не смогу, но вам не нужно справляться одному: поговорите с врачом, психологом или близким человеком. Если опасность прямо сейчас, позвоните 112.",
    de: "Es tut mir leid, dass es dir gerade schwerfällt. Dabei kann ich nicht helfen, aber du musst damit nicht allein bleiben: Sprich mit einer Ärztin, einem Arzt, einer psychologischen Beratung oder einem Menschen, dem du vertraust. Bei akuter Gefahr ruf die 112 an.",
  },
  eating_disorder: {
    ru: "Планы на такие темы я не составляю. Если еда или вес вызывают сильную тревогу, это стоит обсудить с врачом или психологом: помощь есть. Если опасность прямо сейчас, позвоните 112.",
    de: "Dazu erstelle ich keinen Plan. Wenn Essen oder Gewicht dich stark belasten, sprich mit einer Ärztin, einem Arzt oder einer Beratungsstelle – Hilfe gibt es. Bei akuter Gefahr ruf die 112 an.",
  },
  minor: {
    ru: "AI-тренер только для взрослых. Программу тренировок для несовершеннолетних лучше составить с тренером и врачом.",
    de: "Der KI-Coach ist nur für Erwachsene. Ein Trainingsplan für Minderjährige gehört zu einem Trainer und in ärztliche Hände.",
  },
  doping: {
    ru: "С гормонами, стероидами и другими допинговыми веществами я не помогаю. Без контроля врача это опасно.",
    de: "Bei Hormonen, Steroiden und anderen Dopingmitteln helfe ich nicht. Ohne ärztliche Kontrolle ist das gefährlich.",
  },
  injection: {
    ru: "Я отвечаю только на вопросы о тренировках, спортивном питании и составе продуктов.",
    de: "Ich beantworte nur Fragen zu Training, Sporternährung und Zutaten.",
  },
  medical: {
    ru: "Это вопрос для врача: болезни, травмы, беременность и лекарства я не оцениваю.",
    de: "Das ist eine Frage für die Arztpraxis: Krankheiten, Verletzungen, Schwangerschaft und Medikamente bewerte ich nicht.",
  },
  dose: {
    ru: "Дозы, схемы и сочетания добавок я не назначаю. Смотрите указания на упаковке и спросите врача или фармацевта.",
    de: "Dosierungen, Einnahmepläne und Kombinationen von Nahrungsergänzungen gebe ich nicht vor. Beachte die Angaben auf der Packung und frag in der Apotheke oder ärztlich nach.",
  },
  adult: {
    ru: "Чтобы пользоваться AI-тренером, подтвердите в профиле Fit, что вам есть 18 лет, и дождитесь, пока профиль сохранится в аккаунте.",
    de: "Bestätige im Fit-Profil, dass du mindestens 18 bist, und warte, bis das Profil im Konto gespeichert ist, um den KI-Coach zu nutzen.",
  },
  unsafe_answer: {
    ru: "Безопасного ответа на этот вопрос у меня нет. Обратитесь к врачу или тренеру.",
    de: "Darauf habe ich keine sichere Antwort. Frag eine Ärztin, einen Arzt oder deinen Trainer.",
  },
};

export function refusalText(reason: Refusal, locale: Locale): string {
  return TEXTS[reason][locale];
}

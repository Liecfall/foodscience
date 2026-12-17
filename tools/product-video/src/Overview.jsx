import React from "react";
import {
  AbsoluteFill,
  Img,
  Html5Audio,
  staticFile,
  useCurrentFrame,
  interpolate,
  spring,
  Easing,
} from "remotion";
import timeline from "../scripts/narration/timeline.json";
import pillsRu from "../public/ru-pills.json";
import pillsDe from "../public/de-pills.json";

/*
 * MELORA overview film. A story told with the brand's own illustrations:
 * one apple, five questions people really ask, one answer place.
 * Every moment is keyed to scripts/narration/timeline.json (also read by sfx.py),
 * and every number is computed from the site's food data (per 100 g).
 */
const FPS = 30;
const C = {
  paper: "#f7f8f5",
  ink: "#19382c",
  text: "#202723",
  muted: "#5d675f",
  sage: "#e8efea",
  sage2: "#d3dfd6",
  green: "#244b3c",
  bronze: "#af7148",
  apple: "#c96557",
  banana: "#e2b43f",
  protein: "#5C9DB5",
  fat: "#e0a93f",
  carb: "#8fae6b",
};
const S = timeline.scenes;
const B = timeline.beats;
const clampX = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };
const out = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);
const prog = (f, a, b, easing = out) =>
  interpolate(f, [a * FPS, b * FPS], [0, 1], { ...clampX, easing });
const pop = (f, at, config) =>
  Math.max(
    0,
    spring({
      frame: f - at * FPS,
      fps: FPS,
      config: { damping: 12, stiffness: 150, mass: 0.7, ...config },
    }),
  );
const fmt = (n, d = 0) => n.toFixed(d).replace(".", ",");
const abs = { position: "absolute" };
const shadow = "0 24px 60px rgba(25,56,44,.13), 0 4px 14px rgba(25,56,44,.07)";

// Per 100 g, as in food-data.js (kcal, protein, fat, carbohydrate).
const FOOD = {
  apple: { kcal: 52, p: 0.3, f: 0.2, c: 11.4 },
  banana: { kcal: 89, p: 1.1, f: 0.3, c: 22.8 },
  oats: { kcal: 372, p: 13.5, f: 7, c: 58.7 },
  milk: { kcal: 64, p: 3.3, f: 3.5, c: 4.8 },
};

const TX = {
  ru: {
    question: "Вопрос",
    unit: "г",
    kcal: "ккал",
    per100: "на 100 г",
    protein: "Белки",
    fat: "Жиры",
    carb: "Углеводы",
    h0a: "Что на самом деле",
    h0b: "в твоей тарелке?",
    ing: "СОСТАВ",
    ingLines: [
      "Вода, сахар, яблочный сок, ароматизатор,",
      "консервант E202, краситель E150d,",
      "регулятор кислотности E330,",
      "антиоксидант E300, стабилизатор…",
    ],
    sample: "пример этикетки",
    small: "мелкий шрифт",
    fights: "споры в интернете",
    tagline: "Энциклопедия продуктов",
    search: "Яблоко",
    searchHint: "Найти продукт…",
    cat: "Фрукты",
    q1: "Сколько калорий?",
    q2: "А если порция больше?",
    q3: "Яблоко или банан?",
    q4: "Готовое блюдо",
    q5: "Что значит E330?",
    apple: "Яблоко",
    banana: "Банан",
    portion: "Порция",
    energy: "Калории",
    more: "больше",
    ingredients: ["Овсяные хлопья", "Молоко 3,5 %", "Банан"],
    dish: "Овсянка с молоком и бананом",
    perPortion: "на порцию",
    additive: "Лимонная кислота",
    additiveTag: "Регулятор кислотности",
    additiveText:
      "Встречается в цитрусовых. Используется в напитках, соусах и консервах.",
    plain: "Простым языком",
    features: [
      "Продукты",
      "Сравнение",
      "Дневник",
      "Блюда",
      "Добавки",
      "Аллергены",
    ],
    closing: "Твой мир продуктов.",
  },
  de: {
    question: "Frage",
    unit: "g",
    kcal: "kcal",
    per100: "pro 100 g",
    protein: "Eiweiß",
    fat: "Fett",
    carb: "Kohlenhydrate",
    h0a: "Was steckt wirklich",
    h0b: "auf deinem Teller?",
    ing: "ZUTATEN",
    ingLines: [
      "Wasser, Zucker, Apfelsaft, Aroma,",
      "Konservierungsstoff E202, Farbstoff E150d,",
      "Säureregulator E330,",
      "Antioxidationsmittel E300, Stabilisator…",
    ],
    sample: "Beispieletikett",
    small: "Kleingedrucktes",
    fights: "Streit im Netz",
    tagline: "Die Enzyklopädie für Lebensmittel",
    search: "Apfel",
    searchHint: "Lebensmittel suchen…",
    cat: "Obst",
    q1: "Wie viele Kalorien?",
    q2: "Und bei größerer Portion?",
    q3: "Apfel oder Banane?",
    q4: "Ganzes Gericht",
    q5: "Was heißt E330?",
    apple: "Apfel",
    banana: "Banane",
    portion: "Portion",
    energy: "Kalorien",
    more: "mehr",
    ingredients: ["Haferflocken", "Vollmilch 3,5 %", "Banane"],
    dish: "Haferflocken mit Milch und Banane",
    perPortion: "pro Portion",
    additive: "Citronensäure",
    additiveTag: "Säureregulator",
    additiveText:
      "Kommt in Zitrusfrüchten vor. Wird in Getränken, Soßen und Konserven verwendet.",
    plain: "Einfach erklärt",
    features: [
      "Lebensmittel",
      "Vergleich",
      "Tagebuch",
      "Gerichte",
      "Zusatzstoffe",
      "Allergene",
    ],
    closing: "Deine Welt der Lebensmittel.",
  },
};

/* ───────────── building blocks ───────────── */

const Food = ({ name, size, style }) => (
  <Img
    src={staticFile("food/" + name + ".svg")}
    style={{
      width: size,
      height: size,
      filter: "drop-shadow(0 12px 16px rgba(25,56,44,.12))",
      ...style,
    }}
  />
);

// Springs an element in at a beat; position via left/top (centre-anchored when center).
const Pop = ({ f, at, y = 36, from = 0.6, style, children, config }) => {
  const p = pop(f, at, config);
  const o = prog(f, at, at + 0.22, Easing.linear);
  return (
    <div
      style={{
        ...abs,
        ...style,
        opacity: o,
        transform: `${style?.transform || ""} translateY(${(1 - p) * y}px) scale(${from + (1 - from) * p})`,
      }}
    >
      {children}
    </div>
  );
};

const Bg = ({ f, dark = false }) => {
  const drift = Math.sin(f / 70) * 22;
  return (
    <AbsoluteFill style={{ background: dark ? C.ink : C.paper }}>
      <AbsoluteFill
        style={{
          backgroundImage: dark
            ? "radial-gradient(rgba(255,255,255,.06) 1.2px, transparent 1.4px)"
            : "radial-gradient(rgba(115,91,70,.09) 1.2px, transparent 1.4px)",
          backgroundSize: "28px 28px",
        }}
      />
      <div
        style={{
          ...abs,
          right: -260,
          top: -300 + drift,
          width: 1000,
          height: 1000,
          borderRadius: "50%",
          background: dark ? "rgba(255,255,255,.035)" : C.sage,
          opacity: dark ? 1 : 0.7,
        }}
      />
      <div
        style={{
          ...abs,
          left: -300,
          bottom: -420 - drift,
          width: 900,
          height: 900,
          borderRadius: "50%",
          background: dark ? "rgba(255,255,255,.03)" : C.sage,
          opacity: dark ? 1 : 0.55,
        }}
      />
    </AbsoluteFill>
  );
};

// Scene i lives from S[i]; the next scene irises over it.
const Scene = ({ i, cx = 960, cy = 540, children }) => {
  const f = useCurrentFrame();
  const start = S[i] * FPS;
  const end = S[i + 1] * FPS;
  if (f < start - 12 || f > end + 14) return null;
  const p =
    i === 0
      ? 1
      : interpolate(f, [start - 12, start + 14], [0, 1], {
          ...clampX,
          easing: inOut,
        });
  const R = p * 2300;
  return (
    <>
      <AbsoluteFill
        style={{
          clipPath: p >= 1 ? undefined : `circle(${R}px at ${cx}px ${cy}px)`,
        }}
      >
        {children}
      </AbsoluteFill>
      {p > 0 && p < 1 && (
        <div
          style={{
            ...abs,
            left: cx - R,
            top: cy - R,
            width: R * 2,
            height: R * 2,
            borderRadius: "50%",
            border: `5px solid ${C.sage2}`,
            boxSizing: "border-box",
            opacity: 1 - p,
          }}
        />
      )}
    </>
  );
};

const BrandMark = ({ dark = false }) => (
  <div
    style={{
      ...abs,
      right: 96,
      top: 56,
      display: "flex",
      alignItems: "center",
      gap: 16,
      color: dark ? "#fff" : C.ink,
    }}
  >
    <Img
      src={staticFile("meloralab-logo.png")}
      style={{ width: 56, height: 56, borderRadius: 14 }}
    />
    <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: 3 }}>
      MELORA
    </span>
  </div>
);

const Progress = ({ f, active }) => (
  <div
    style={{
      ...abs,
      left: 0,
      right: 0,
      top: 62,
      display: "flex",
      justifyContent: "center",
      gap: 14,
    }}
  >
    {[0, 1, 2, 3, 4].map((k) => (
      <div
        key={k}
        style={{
          height: 12,
          width: k === active ? 58 : 12,
          borderRadius: 6,
          background: k <= active ? C.green : C.sage2,
          opacity: k === active ? 1 : 0.8,
        }}
      />
    ))}
  </div>
);

const Heading = ({ f, n, label, title, at }) => {
  const chip = pop(f, at, { damping: 14 });
  const line = prog(f, at + 0.12, at + 0.75);
  return (
    <div style={{ ...abs, left: 120, top: 92 }}>
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: "9px 26px 9px 9px",
          borderRadius: 99,
          background: C.sage,
          color: C.green,
          fontSize: 25,
          fontWeight: 750,
          letterSpacing: 2.4,
          textTransform: "uppercase",
          opacity: chip,
          transform: `translateX(${(1 - chip) * -40}px)`,
        }}
      >
        <span
          style={{
            width: 42,
            height: 42,
            borderRadius: "50%",
            background: C.green,
            color: "#fff",
            display: "grid",
            placeItems: "center",
            fontSize: 24,
          }}
        >
          {n}
        </span>
        {label}
      </div>
      <div style={{ overflow: "hidden", marginTop: 18, paddingBottom: 8 }}>
        <div
          style={{
            fontSize: 92,
            fontWeight: 780,
            letterSpacing: -3.2,
            lineHeight: 1.06,
            color: C.ink,
            whiteSpace: "nowrap",
            transform: `translateY(${(1 - line) * 120}%)`,
          }}
        >
          {title}
        </div>
      </div>
    </div>
  );
};

const Donut = ({ cx, cy, r, w, segs, p }) => {
  const c = 2 * Math.PI * r;
  const total = segs.reduce((a, s) => a + s.v, 0);
  let acc = 0;
  return (
    <svg width="1920" height="1080" style={abs}>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={C.sage}
        strokeWidth={w}
      />
      {segs.map((s, k) => {
        const len = Math.max((s.v / total) * c - 8, 7) * p;
        const off = (acc / total) * c;
        acc += s.v;
        return (
          <circle
            key={k}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={s.color}
            strokeWidth={w}
            strokeLinecap="round"
            strokeDasharray={`${len} ${c - len}`}
            strokeDashoffset={-off}
            transform={`rotate(-90 ${cx} ${cy})`}
          />
        );
      })}
    </svg>
  );
};

const Card = ({ style, children }) => (
  <div
    style={{
      ...abs,
      background: "#fff",
      borderRadius: 36,
      boxShadow: shadow,
      ...style,
    }}
  >
    {children}
  </div>
);

/* ───────────── scene 0: the question ───────────── */

function Hook({ t }) {
  const f = useCurrentFrame();
  const plate = pop(f, B.plate, { damping: 16, stiffness: 90 });
  const items = [
    ["bread", 1300, 650, 300, B.item1],
    ["tomato", 1600, 575, 225, B.item2],
    ["egg", 1535, 765, 235, B.item3],
    ["olive_oil", 1465, 425, 225, B.item4],
    ["lemon", 1285, 470, 195, B.item5],
  ];
  const l1 = prog(f, 0.5, 1.2);
  const l2 = prog(f, 0.75, 1.45);
  return (
    <>
      <Bg f={f} />
      <div
        style={{
          ...abs,
          left: 1450 - 350,
          top: 590 - 350,
          width: 700,
          height: 700,
          borderRadius: "50%",
          background: "#fff",
          boxShadow: shadow,
          transform: `scale(${plate})`,
          opacity: plate,
        }}
      >
        <div
          style={{
            ...abs,
            inset: 52,
            borderRadius: "50%",
            border: `3px solid ${C.sage}`,
          }}
        />
      </div>
      {items.map(([name, x, y, size, at], k) => {
        const float = Math.sin(f / 38 + k * 1.7) * 5;
        return (
          <Pop
            key={name}
            f={f}
            at={at}
            y={-120}
            from={0.4}
            config={{ damping: 9, stiffness: 120 }}
            style={{ left: x - size / 2, top: y - size / 2 + float }}
          >
            <Food name={name} size={size} />
          </Pop>
        );
      })}
      {[
        [1355, 570],
        [1670, 515],
        [1610, 700],
        [1510, 345],
        [1240, 400],
      ].map(([x, y], k) => (
        <Pop
          key={k}
          f={f}
          at={B.qmarks + k * 0.16}
          from={0.2}
          style={{ left: x - 30, top: y - 30 }}
        >
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: "50%",
              background: C.bronze,
              color: "#fff",
              fontSize: 40,
              fontWeight: 800,
              display: "grid",
              placeItems: "center",
              boxShadow: "0 8px 18px rgba(175,113,72,.4)",
            }}
          >
            ?
          </div>
        </Pop>
      ))}
      <div style={{ ...abs, left: 120, top: 250 }}>
        {[t.h0a, t.h0b].map((line, k) => (
          <div key={k} style={{ overflow: "hidden", paddingBottom: 10 }}>
            <div
              style={{
                fontSize: 100,
                fontWeight: 790,
                letterSpacing: -3.6,
                lineHeight: 1.05,
                color: C.ink,
                whiteSpace: "nowrap",
                transform: `translateY(${(1 - (k ? l2 : l1)) * 120}%)`,
              }}
            >
              {line}
            </div>
          </div>
        ))}
      </div>
      {/* label card */}
      <Pop
        f={f}
        at={B.label}
        y={80}
        from={0.85}
        config={{ damping: 14 }}
        style={{ left: 120, top: 620, transform: "rotate(-3deg)" }}
      >
        <div
          style={{
            width: 700,
            padding: "30px 38px 34px",
            background: "#fff",
            borderRadius: 24,
            boxShadow: shadow,
          }}
        >
          <div
            style={{
              fontSize: 21,
              fontWeight: 800,
              letterSpacing: 3,
              color: C.green,
              marginBottom: 12,
            }}
          >
            {t.ing}
          </div>
          {t.ingLines.map((l, k) => (
            <div
              key={k}
              style={{
                fontSize: 21,
                lineHeight: 1.5,
                color: "#7b857d",
                whiteSpace: "nowrap",
                opacity: prog(
                  f,
                  B.label + 0.2 + k * 0.12,
                  B.label + 0.5 + k * 0.12,
                ),
              }}
            >
              {l}
            </div>
          ))}
        </div>
      </Pop>
      <Pop
        f={f}
        at={B.chip1}
        from={0.7}
        style={{ left: 640, top: 575, transform: "rotate(3deg)" }}
      >
        <div
          style={{
            padding: "14px 30px",
            borderRadius: 99,
            background: C.bronze,
            color: "#fff",
            fontSize: 32,
            fontWeight: 720,
            boxShadow: "0 12px 26px rgba(175,113,72,.35)",
          }}
        >
          {t.small}
        </div>
      </Pop>
      <Pop
        f={f}
        at={B.chip2}
        from={0.7}
        style={{ left: 420, top: 900, transform: "rotate(-2deg)" }}
      >
        <div
          style={{
            padding: "14px 30px",
            borderRadius: 99,
            background: C.green,
            color: "#fff",
            fontSize: 32,
            fontWeight: 720,
            boxShadow: "0 12px 26px rgba(25,56,44,.3)",
          }}
        >
          {t.fights}
        </div>
      </Pop>
    </>
  );
}

/* ───────────── scene 1: MELORA + search ───────────── */

const RING = [
  "apple",
  "broccoli",
  "cheese_gouda",
  "strawberry",
  "salmon",
  "avocado",
  "carrot",
  "butter",
  "orange",
  "mushrooms",
];

function Intro({ t }) {
  const f = useCurrentFrame();
  const logo = pop(f, B.logo, { damping: 13 });
  const word = prog(f, B.word, B.word + 0.8);
  const tag = prog(f, B.tagline, B.tagline + 0.8);
  const shift = prog(f, B.search - 0.2, B.search + 0.8, inOut);
  const bar = pop(f, B.search, { damping: 15 });
  const typed = Math.max(
    0,
    Math.min(t.search.length, Math.floor((f - B.typing * FPS) / 5.5) + 1),
  );
  const resultP = pop(f, B.result, { damping: 13 });
  const text = f < B.typing * FPS ? "" : t.search.slice(0, typed);
  const caret = Math.floor(f / 14) % 2 === 0;
  return (
    <>
      <Bg f={f} />
      {RING.map((name, k) => {
        const a = (k / RING.length) * Math.PI * 2 - Math.PI / 2 + f / 420;
        const x = 960 + Math.cos(a) * 780;
        const y = 540 + Math.sin(a) * 400;
        const at = B.ring + k * 0.12;
        const gone = 1 - shift * 0.6;
        return (
          <Pop
            key={name}
            f={f}
            at={at}
            from={0.2}
            style={{
              left: x - 85,
              top: y - 85 + Math.sin(f / 30 + k) * 6,
              opacity: gone,
            }}
          >
            <Food name={name} size={170} />
          </Pop>
        );
      })}
      <div
        style={{
          ...abs,
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          transform: `translateY(${shift * -215}px) scale(${1 - shift * 0.4})`,
          transformOrigin: "50% 38%",
        }}
      >
        <div
          style={{
            ...abs,
            left: 960 - 105,
            top: 255,
            transform: `scale(${logo}) rotate(${(1 - logo) * -25}deg)`,
            opacity: logo,
          }}
        >
          <Img
            src={staticFile("meloralab-logo.png")}
            style={{
              width: 210,
              height: 210,
              borderRadius: 52,
              boxShadow: shadow,
            }}
          />
        </div>
        <div
          style={{
            ...abs,
            left: 0,
            right: 0,
            top: 495,
            textAlign: "center",
            fontSize: 176,
            fontWeight: 800,
            letterSpacing: -6,
            color: C.ink,
            opacity: word,
            transform: `translateY(${(1 - word) * 50}px)`,
          }}
        >
          MELORA
        </div>
        <div
          style={{
            ...abs,
            left: 0,
            right: 0,
            top: 700,
            textAlign: "center",
            fontSize: 58,
            fontWeight: 520,
            letterSpacing: -1.5,
            color: C.green,
            opacity: tag * (1 - shift),
            transform: `translateY(${(1 - tag) * 30}px)`,
          }}
        >
          {t.tagline}
        </div>
      </div>
      {/* search */}
      <div
        style={{
          ...abs,
          left: 960 - 520,
          top: 560,
          width: 1040,
          height: 108,
          borderRadius: 54,
          background: "#fff",
          boxShadow: shadow,
          display: "flex",
          alignItems: "center",
          padding: "0 44px",
          gap: 26,
          opacity: bar,
          transform: `translateY(${(1 - bar) * 60}px) scale(${0.9 + bar * 0.1})`,
        }}
      >
        <svg width="46" height="46" viewBox="0 0 24 24" fill="none">
          <circle
            cx="10.5"
            cy="10.5"
            r="6.5"
            stroke={C.green}
            strokeWidth="2.4"
          />
          <path
            d="M15.5 15.5L21 21"
            stroke={C.green}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
        <div
          style={{
            fontSize: 52,
            fontWeight: 560,
            color: text ? C.text : "#9aa39b",
          }}
        >
          {text || t.searchHint}
          {text && caret && (
            <span style={{ color: C.bronze, fontWeight: 300 }}>|</span>
          )}
        </div>
      </div>
      <div
        style={{
          ...abs,
          left: 960 - 440,
          top: 705,
          width: 880,
          height: 190,
          borderRadius: 34,
          background: "#fff",
          boxShadow: shadow,
          display: "flex",
          alignItems: "center",
          gap: 34,
          padding: "0 44px",
          opacity: resultP,
          transform: `translateY(${(1 - resultP) * 70}px) scale(${0.92 + resultP * 0.08})`,
        }}
      >
        <Food name="apple" size={140} style={{ marginLeft: -6 }} />
        <div>
          <div
            style={{
              fontSize: 56,
              fontWeight: 760,
              color: C.ink,
              letterSpacing: -1.5,
            }}
          >
            {t.apple}
          </div>
          <div style={{ fontSize: 32, color: C.muted, marginTop: 6 }}>
            {t.cat} · {FOOD.apple.kcal} {t.kcal}
          </div>
        </div>
      </div>
    </>
  );
}

/* ───────────── scene 2: calories & macros ───────────── */

function Calories({ t }) {
  const f = useCurrentFrame();
  const a = FOOD.apple;
  const ap = pop(f, B.apple, { damping: 11, stiffness: 110 });
  const ring = prog(f, B.donut, B.donut + 2.2, inOut);
  const k = Math.round(
    a.kcal * prog(f, B.kcal, B.kcal + 2.0, Easing.out(Easing.cubic)),
  );
  const rows = [
    [t.protein, a.p, C.protein, B.macro1],
    [t.fat, a.f, C.fat, B.macro2],
    [t.carb, a.c, C.carb, B.macro3],
  ];
  return (
    <>
      <Bg f={f} />
      <BrandMark />
      <Progress f={f} active={0} />
      <Heading f={f} n={1} label={t.question} title={t.q1} at={S[2] + 0.1} />
      <div
        style={{
          ...abs,
          left: 120,
          top: 380,
          width: 640,
          height: 640,
          borderRadius: "50%",
          background: C.sage,
          transform: `scale(${ap})`,
        }}
      />
      <Pop
        f={f}
        at={B.apple}
        y={-160}
        from={0.3}
        config={{ damping: 9, stiffness: 100 }}
        style={{
          left: 40 + 130,
          top: 330,
          transform: `rotate(${Math.sin(f / 50) * 2}deg)`,
        }}
      >
        <Food name="apple" size={560} />
      </Pop>
      <Pop f={f} at={B.apple + 0.5} style={{ left: 300, top: 905 }}>
        <div
          style={{
            padding: "10px 30px",
            borderRadius: 99,
            background: C.green,
            color: "#fff",
            fontSize: 34,
            fontWeight: 700,
          }}
        >
          100 {t.unit}
        </div>
      </Pop>
      <Donut
        cx={1330}
        cy={430}
        r={190}
        w={42}
        p={ring}
        segs={[
          { v: a.p, color: C.protein },
          { v: a.f, color: C.fat },
          { v: a.c, color: C.carb },
        ]}
      />
      <div
        style={{
          ...abs,
          left: 1330 - 170,
          top: 430 - 105,
          width: 340,
          textAlign: "center",
          opacity: prog(f, B.kcal - 0.1, B.kcal + 0.3),
        }}
      >
        <div
          style={{
            fontSize: 124,
            fontWeight: 800,
            letterSpacing: -5,
            color: C.ink,
            lineHeight: 1,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {k}
        </div>
        <div
          style={{
            fontSize: 38,
            fontWeight: 700,
            color: C.bronze,
            marginTop: 6,
          }}
        >
          {t.kcal}
        </div>
        <div style={{ fontSize: 26, color: C.muted }}>{t.per100}</div>
      </div>
      <div
        style={{
          ...abs,
          left: 1330 - 170,
          top: 430 - 100,
          width: 340,
          textAlign: "center",
          fontSize: 150,
          fontWeight: 800,
          lineHeight: 1,
          color: C.sage2,
          opacity:
            prog(f, B.apple + 0.4, B.apple + 0.9) *
            (1 - prog(f, B.kcal - 0.1, B.kcal + 0.25)),
        }}
      >
        ?
      </div>
      {rows.map(([name, v, color, at], r) => {
        const p = pop(f, at, { damping: 14 });
        const w = prog(f, at + 0.1, at + 0.9) * Math.max(8, (v / 12) * 280);
        return (
          <div
            key={name}
            style={{
              ...abs,
              left: 960,
              top: 690 + r * 96,
              width: 860,
              height: 70,
              display: "flex",
              alignItems: "center",
              gap: 20,
              opacity: p,
              transform: `translateX(${(1 - p) * 60}px)`,
            }}
          >
            <div
              style={{
                width: 22,
                height: 22,
                borderRadius: 7,
                background: color,
              }}
            />
            <div
              style={{
                width: 300,
                fontSize: 36,
                fontWeight: 620,
                color: C.text,
                whiteSpace: "nowrap",
              }}
            >
              {name}
            </div>
            <div
              style={{
                width: 290,
                height: 24,
                borderRadius: 12,
                background: C.sage,
              }}
            >
              <div
                style={{
                  width: w,
                  height: 24,
                  borderRadius: 12,
                  background: color,
                }}
              />
            </div>
            <div
              style={{
                fontSize: 40,
                fontWeight: 760,
                color: C.ink,
                fontVariantNumeric: "tabular-nums",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {fmt(v, 1)} {t.unit}
            </div>
          </div>
        );
      })}
    </>
  );
}

/* ───────────── scene 3: portion ───────────── */

function Portion({ t }) {
  const f = useCurrentFrame();
  const a = FOOD.apple;
  const m = prog(f, B.slide0, B.slide1, inOut);
  const g = 100 + 100 * m;
  const second = prog(f, B.slide0, B.slide1 - 0.2, inOut);
  const stage = pop(f, B.stage, { damping: 14 });
  const fin = pop(f, B.final, { damping: 8, stiffness: 180 });
  const x0 = 170,
    x1 = 1000;
  const tx = x0 + (x1 - x0) * m;
  const kcal = Math.round((a.kcal * g) / 100);
  return (
    <>
      <Bg f={f} />
      <BrandMark />
      <Progress f={f} active={1} />
      <Heading f={f} n={2} label={t.question} title={t.q2} at={S[3] + 0.1} />
      <div
        style={{
          ...abs,
          left: 120,
          top: 330,
          width: 900,
          height: 460,
          borderRadius: 48,
          background: C.sage,
          opacity: stage,
          transform: `scale(${0.92 + stage * 0.08})`,
        }}
      />
      <Pop
        f={f}
        at={B.stage}
        y={-100}
        from={0.4}
        style={{ left: 175, top: 345 }}
      >
        <Food name="apple" size={380} />
      </Pop>
      <div
        style={{
          ...abs,
          left: 565,
          top: 345 + (1 - second) * 40,
          opacity: second,
          transform: `scale(${0.3 + 0.7 * second}) rotate(${(1 - second) * 20}deg)`,
          transformOrigin: "50% 80%",
        }}
      >
        <Food name="apple" size={380} />
      </div>
      {/* slider */}
      <div
        style={{
          ...abs,
          left: x0,
          top: 855,
          width: x1 - x0,
          height: 14,
          borderRadius: 7,
          background: C.sage2,
          opacity: stage,
        }}
      >
        <div
          style={{
            width: tx - x0,
            height: 14,
            borderRadius: 7,
            background: C.green,
          }}
        />
      </div>
      {[100, 150, 200].map((v, k) => (
        <div
          key={v}
          style={{
            ...abs,
            left: x0 + ((x1 - x0) * k) / 2 - 60,
            top: 895,
            width: 120,
            textAlign: "center",
            fontSize: 28,
            color: C.muted,
            opacity: stage,
          }}
        >
          {v} {t.unit}
        </div>
      ))}
      <div
        style={{
          ...abs,
          left: tx - 34,
          top: 862 - 34,
          width: 68,
          height: 68,
          borderRadius: "50%",
          background: "#fff",
          border: `8px solid ${C.green}`,
          boxSizing: "border-box",
          boxShadow: "0 8px 22px rgba(25,56,44,.3)",
          opacity: stage,
        }}
      />
      <div
        style={{
          ...abs,
          left: tx - 80,
          top: 770,
          width: 160,
          textAlign: "center",
          padding: "8px 0",
          borderRadius: 99,
          background: C.green,
          color: "#fff",
          fontSize: 32,
          fontWeight: 720,
          opacity: stage,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {Math.round(g)} {t.unit}
      </div>
      {/* readout */}
      <Card
        style={{
          left: 1110,
          top: 330,
          width: 690,
          height: 560,
          opacity: stage,
          transform: `translateY(${(1 - stage) * 50}px)`,
          padding: 52,
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            fontSize: 30,
            fontWeight: 700,
            color: C.muted,
            letterSpacing: 2,
            textTransform: "uppercase",
          }}
        >
          {t.energy}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 18,
            marginTop: 6,
          }}
        >
          <div
            style={{
              fontSize: 196,
              fontWeight: 800,
              letterSpacing: -8,
              color: C.ink,
              lineHeight: 1.05,
              fontVariantNumeric: "tabular-nums",
              transform: `scale(${1 + (fin - 1) * 0.06})`,
              transformOrigin: "0 70%",
            }}
          >
            {kcal}
          </div>
          <div style={{ fontSize: 54, fontWeight: 700, color: C.bronze }}>
            {t.kcal}
          </div>
        </div>
        <div style={{ height: 3, background: C.sage, margin: "26px 0 30px" }} />
        <div style={{ display: "flex", gap: 22 }}>
          {[
            [t.protein, a.p, C.protein],
            [t.fat, a.f, C.fat],
            [t.carb, a.c, C.carb],
          ].map(([name, v, color]) => (
            <div key={name} style={{ flex: 1 }}>
              <div
                style={{
                  width: 46,
                  height: 8,
                  borderRadius: 4,
                  background: color,
                }}
              />
              <div
                style={{
                  fontSize: 40,
                  fontWeight: 760,
                  color: C.ink,
                  marginTop: 12,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {fmt((v * g) / 100, 1)} {t.unit}
              </div>
              <div style={{ fontSize: 25, color: C.muted, marginTop: 2 }}>
                {name}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

/* ───────────── scene 4: compare ───────────── */

function Compare({ t }) {
  const f = useCurrentFrame();
  const a = FOOD.apple,
    b = FOOD.banana;
  const rows = [
    [t.energy, a.kcal, b.kcal, 0, B.row1],
    [t.protein, a.p, b.p, 1, B.row2],
    [t.fat, a.f, b.f, 1, B.row3],
    [t.carb, a.c, b.c, 1, B.row4],
  ];
  const vs = pop(f, B.cards + 0.5, { damping: 9, stiffness: 190 });
  const diff = pop(f, B.diff, { damping: 10, stiffness: 160 });
  const BAR = 520;
  return (
    <>
      <Bg f={f} />
      <BrandMark />
      <Progress f={f} active={2} />
      <Heading f={f} n={3} label={t.question} title={t.q3} at={S[4] + 0.1} />
      {[
        [t.apple, "apple", 640, 330, B.cards, C.apple],
        [t.banana, "banana", 1280, 360, B.cards + 0.3, C.banana],
      ].map(([name, id, x, size, at, color]) => (
        <React.Fragment key={id}>
          <Pop
            f={f}
            at={at}
            y={-120}
            from={0.4}
            config={{ damping: 9, stiffness: 110 }}
            style={{ left: x - size / 2, top: 300 }}
          >
            <Food name={id} size={size} />
          </Pop>
          <Pop
            f={f}
            at={at + 0.25}
            style={{ left: x - 160, top: 622, width: 320, textAlign: "center" }}
          >
            <div
              style={{
                fontSize: 46,
                fontWeight: 770,
                color: C.ink,
                letterSpacing: -1,
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  width: 20,
                  height: 20,
                  borderRadius: 6,
                  background: color,
                  marginRight: 14,
                }}
              />
              {name}
            </div>
          </Pop>
        </React.Fragment>
      ))}
      <div
        style={{
          ...abs,
          left: 960 - 48,
          top: 440,
          width: 96,
          height: 96,
          borderRadius: "50%",
          background: C.ink,
          color: "#fff",
          display: "grid",
          placeItems: "center",
          fontSize: 38,
          fontWeight: 800,
          transform: `scale(${vs})`,
          opacity: vs,
          boxShadow: shadow,
        }}
      >
        VS
      </div>
      {rows.map(([name, va, vb, d, at], r) => {
        const y = 725 + r * 84;
        const max = Math.max(va, vb);
        const p = prog(f, at, at + 0.9);
        const o = prog(f, at, at + 0.3, Easing.linear);
        const os = prog(f, B.cards + 0.8, B.cards + 1.4, Easing.linear);
        return (
          <div key={name}>
            <div
              style={{
                ...abs,
                left: 960 - 150,
                top: y,
                width: 300,
                height: 60,
                textAlign: "center",
                lineHeight: "60px",
                fontSize: 32,
                fontWeight: 650,
                color: C.muted,
                opacity: os,
              }}
            >
              {name}
            </div>
            {[-1, 1].map((dir) => (
              <div
                key={dir}
                style={{
                  ...abs,
                  top: y + 8,
                  height: 44,
                  width: BAR,
                  borderRadius: 22,
                  background: C.sage,
                  opacity: os * 0.7,
                  left: dir < 0 ? 960 - 180 - BAR : 960 + 180,
                }}
              />
            ))}
            <div style={{ opacity: o }}>
              {[
                [va, -1, C.apple],
                [vb, 1, C.banana],
              ].map(([v, dir, color]) => {
                const w = Math.max(14, (v / max) * BAR) * p;
                return (
                  <div key={dir}>
                    <div
                      style={{
                        ...abs,
                        top: y + 8,
                        height: 44,
                        borderRadius: 22,
                        background: color,
                        width: w,
                        left: dir < 0 ? 960 - 180 - w : 960 + 180,
                      }}
                    />
                    <div
                      style={{
                        ...abs,
                        top: y,
                        height: 60,
                        lineHeight: "60px",
                        fontSize: 38,
                        fontWeight: 770,
                        color: C.ink,
                        fontVariantNumeric: "tabular-nums",
                        whiteSpace: "nowrap",
                        ...(dir < 0
                          ? { right: 960 + 180 + w + 18 }
                          : { left: 960 + 180 + w + 18 }),
                      }}
                    >
                      {fmt(v * p, d)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      <div
        style={{
          ...abs,
          left: 1590,
          top: 640,
          padding: "12px 28px",
          borderRadius: 99,
          background: C.bronze,
          color: "#fff",
          fontSize: 38,
          fontWeight: 780,
          opacity: diff,
          transform: `scale(${0.5 + diff * 0.5}) rotate(-4deg)`,
          boxShadow: "0 12px 26px rgba(175,113,72,.4)",
        }}
      >
        +{b.kcal - a.kcal} {t.kcal}
      </div>
    </>
  );
}

/* ───────────── scene 5: dish ───────────── */

function Dish({ t }) {
  const f = useCurrentFrame();
  const parts = [
    { id: "oats", g: 50, at: B.ing1, ...FOOD.oats },
    { id: "milk", g: 200, at: B.ing2, ...FOOD.milk },
    { id: "banana", g: 100, at: B.ing3, ...FOOD.banana },
  ];
  const sum = (key) => parts.reduce((s, x) => s + (x[key] * x.g) / 100, 0);
  const total = { kcal: sum("kcal"), p: sum("p"), f: sum("f"), c: sum("c") };
  const plate = pop(f, B.bowl, { damping: 15, stiffness: 90 });
  const tp = prog(f, B.total, B.total + 2.4, Easing.out(Easing.cubic));
  const bar = prog(f, B.total + 1.6, B.total + 2.6);
  const share = total.p + total.f + total.c;
  const pos = {
    oats: [380, 565, 400],
    milk: [212, 705, 235],
    banana: [610, 740, 290],
  };
  return (
    <>
      <Bg f={f} />
      <BrandMark />
      <Progress f={f} active={3} />
      <Heading f={f} n={4} label={t.question} title={t.q4} at={S[5] + 0.1} />
      <div
        style={{
          ...abs,
          left: 90,
          top: 340,
          width: 660,
          height: 660,
          borderRadius: "50%",
          background: "#fff",
          boxShadow: shadow,
          transform: `scale(${plate})`,
          opacity: plate,
        }}
      >
        <div
          style={{
            ...abs,
            inset: 44,
            borderRadius: "50%",
            border: `3px solid ${C.sage}`,
          }}
        />
      </div>
      <div
        style={{
          ...abs,
          left: 420 - 150,
          top: 670 - 150,
          width: 300,
          height: 300,
          borderRadius: "50%",
          border: `5px dashed ${C.sage2}`,
          boxSizing: "border-box",
          color: C.sage2,
          fontSize: 150,
          fontWeight: 300,
          display: "grid",
          placeItems: "center",
          opacity:
            prog(f, B.bowl + 0.3, B.bowl + 0.8) * (1 - pop(f, parts[0].at)),
          transform: `scale(${1 + Math.sin(f / 9) * 0.03})`,
        }}
      >
        +
      </div>
      {parts.map((x) => {
        const [cx, cy, size] = pos[x.id];
        return (
          <Pop
            key={x.id}
            f={f}
            at={x.at}
            y={-220}
            from={0.4}
            config={{ damping: 10, stiffness: 120 }}
            style={{ left: cx - size / 2, top: cy - size / 2 }}
          >
            <Food name={x.id === "oats" ? "oats" : x.id} size={size} />
          </Pop>
        );
      })}
      <Card
        style={{
          left: 850,
          top: 312,
          width: 950,
          height: 690,
          padding: "44px 56px",
          boxSizing: "border-box",
          opacity: prog(f, B.bowl + 0.2, B.bowl + 0.7, Easing.linear),
        }}
      >
        <div
          style={{
            fontSize: 40,
            fontWeight: 770,
            color: C.ink,
            letterSpacing: -1,
            marginBottom: 14,
          }}
        >
          {t.dish}
        </div>
        {parts.map((x, k) => (
          <div
            key={"slot" + k}
            style={{
              ...abs,
              left: 56,
              right: 56,
              top: 112 + k * 92,
              height: 80,
              borderRadius: 22,
              border: `3px dashed ${C.sage2}`,
              color: C.sage2,
              fontSize: 54,
              fontWeight: 300,
              display: "flex",
              alignItems: "center",
              paddingLeft: 26,
              opacity:
                prog(f, B.bowl + 0.5 + k * 0.15, B.bowl + 1 + k * 0.15) *
                (1 - pop(f, x.at)),
            }}
          >
            +
          </div>
        ))}
        {parts.map((x, k) => {
          const p = pop(f, x.at, { damping: 14 });
          return (
            <div
              key={x.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 22,
                height: 92,
                borderBottom: `2px solid ${C.sage}`,
                opacity: p,
                transform: `translateX(${(1 - p) * 70}px)`,
              }}
            >
              <Food name={x.id} size={72} style={{ filter: "none" }} />
              <div
                style={{
                  flex: 1,
                  fontSize: 38,
                  fontWeight: 620,
                  color: C.text,
                }}
              >
                {t.ingredients[k]}
              </div>
              <div
                style={{
                  width: 120,
                  fontSize: 36,
                  color: C.muted,
                  textAlign: "right",
                  whiteSpace: "nowrap",
                }}
              >
                {x.g} {t.unit}
              </div>
              <div
                style={{
                  width: 210,
                  fontSize: 38,
                  fontWeight: 760,
                  color: C.ink,
                  textAlign: "right",
                  whiteSpace: "nowrap",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {Math.round((x.kcal * x.g) / 100)} {t.kcal}
              </div>
            </div>
          );
        })}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 18,
            marginTop: 24,
          }}
        >
          <div
            style={{
              fontSize: 150,
              fontWeight: 800,
              letterSpacing: -6,
              color: C.ink,
              lineHeight: 1,
              fontVariantNumeric: "tabular-nums",
              opacity: prog(f, B.total - 0.1, B.total + 0.3, Easing.linear),
            }}
          >
            {Math.round(total.kcal * tp)}
          </div>
          <div
            style={{
              fontSize: 48,
              fontWeight: 700,
              color: C.bronze,
              opacity: prog(f, B.total, B.total + 0.3, Easing.linear),
            }}
          >
            {t.kcal}
          </div>
          <div
            style={{
              fontSize: 28,
              color: C.muted,
              marginLeft: 8,
              opacity: prog(f, B.total, B.total + 0.3, Easing.linear),
            }}
          >
            {t.perPortion}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            height: 26,
            borderRadius: 13,
            overflow: "hidden",
            background: C.sage,
            marginTop: 20,
          }}
        >
          {[
            [total.p, C.protein],
            [total.f, C.fat],
            [total.c, C.carb],
          ].map(([v, color], k) => (
            <div
              key={k}
              style={{
                width: `${(v / share) * 100 * bar}%`,
                background: color,
              }}
            />
          ))}
        </div>
        <div style={{ display: "flex", gap: 34, marginTop: 14, opacity: bar }}>
          {[
            [t.protein, total.p, C.protein],
            [t.fat, total.f, C.fat],
            [t.carb, total.c, C.carb],
          ].map(([name, v, color]) => (
            <div
              key={name}
              style={{
                fontSize: 28,
                color: C.muted,
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <span
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 5,
                  background: color,
                }}
              />
              {name}{" "}
              <b style={{ color: C.ink }}>
                {fmt(v, 1)} {t.unit}
              </b>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

/* ───────────── scene 6: additive ───────────── */

function Additive({ t }) {
  const f = useCurrentFrame();
  const mark = prog(f, B.mark, B.mark + 0.9, inOut);
  const zoom = pop(f, B.zoom, { damping: 13 });
  const badge = pop(f, B.badge, { damping: 9, stiffness: 170 });
  const plain = pop(f, B.plain, { damping: 13 });
  const line = prog(f, B.mark + 0.4, B.zoom + 0.3, inOut);
  return (
    <>
      <Bg f={f} />
      <BrandMark />
      <Progress f={f} active={4} />
      <Heading f={f} n={5} label={t.question} title={t.q5} at={S[6] + 0.1} />
      <Pop
        f={f}
        at={B.label2}
        y={90}
        from={0.85}
        config={{ damping: 14 }}
        style={{ left: 120, top: 370, transform: "rotate(-2.5deg)" }}
      >
        <div
          style={{
            width: 780,
            padding: "38px 44px 42px",
            background: "#fff",
            borderRadius: 28,
            boxShadow: shadow,
          }}
        >
          <div
            style={{
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: 3.5,
              color: C.green,
              marginBottom: 18,
            }}
          >
            {t.ing}
          </div>
          {t.ingLines.map((l, k) => {
            const hit = k === 2;
            const [pre, post] = hit
              ? [l.slice(0, l.indexOf("E330")), l.slice(l.indexOf("E330"))]
              : [l, ""];
            return (
              <div
                key={k}
                style={{
                  fontSize: 28,
                  lineHeight: 1.7,
                  color: "#6f7a72",
                  whiteSpace: "nowrap",
                }}
              >
                {pre}
                {hit && (
                  <span
                    style={{
                      position: "relative",
                      color: C.text,
                      fontWeight: 800,
                    }}
                  >
                    <span
                      style={{
                        position: "absolute",
                        left: -8,
                        right: -8,
                        top: 4,
                        bottom: 2,
                        borderRadius: 8,
                        background: "#f1c98f",
                        transform: `scaleX(${mark})`,
                        transformOrigin: "0 50%",
                        zIndex: 0,
                      }}
                    />
                    <span style={{ position: "relative", zIndex: 1 }}>
                      {post}
                    </span>
                  </span>
                )}
              </div>
            );
          })}
          <div style={{ fontSize: 22, color: "#9aa39b", marginTop: 20 }}>
            {t.sample}
          </div>
        </div>
      </Pop>
      <svg width="1920" height="1080" style={abs}>
        <path
          d="M 596 590 C 780 545, 900 520, 1040 575"
          fill="none"
          stroke={C.bronze}
          strokeWidth="5"
          strokeLinecap="round"
          pathLength="1"
          strokeDasharray="1"
          strokeDashoffset={1 - line}
        />
      </svg>
      <Card
        style={{
          left: 1040,
          top: 330,
          width: 760,
          height: 570,
          padding: "46px 54px",
          boxSizing: "border-box",
          opacity: zoom,
          transform: `scale(${0.85 + zoom * 0.15}) translateY(${(1 - zoom) * 60}px)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <Food name="lemon" size={170} style={{ marginLeft: -14 }} />
          <div
            style={{
              fontSize: 84,
              fontWeight: 800,
              letterSpacing: -3,
              color: C.bronze,
              transform: `scale(${0.6 + badge * 0.4})`,
              transformOrigin: "0 50%",
              opacity: badge,
            }}
          >
            E330
          </div>
        </div>
        <div
          style={{
            fontSize: 58,
            fontWeight: 780,
            letterSpacing: -2,
            color: C.ink,
            marginTop: 14,
          }}
        >
          {t.additive}
        </div>
        <div
          style={{
            display: "inline-block",
            marginTop: 16,
            padding: "8px 24px",
            borderRadius: 99,
            background: C.sage,
            color: C.green,
            fontSize: 30,
            fontWeight: 700,
          }}
        >
          {t.additiveTag}
        </div>
        <div
          style={{
            fontSize: 33,
            lineHeight: 1.4,
            color: C.muted,
            marginTop: 24,
          }}
        >
          {t.additiveText}
        </div>
      </Card>
      <Pop f={f} at={B.plain} from={0.7} style={{ left: 120, top: 905 }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 16,
            padding: "12px 34px 12px 14px",
            borderRadius: 99,
            background: C.ink,
            color: "#fff",
            fontSize: 34,
            fontWeight: 700,
            boxShadow: shadow,
            opacity: plain,
          }}
        >
          <Img
            src={staticFile("meloralab-logo.png")}
            style={{ width: 50, height: 50, borderRadius: 13 }}
          />
          {t.plain}
        </div>
      </Pop>
    </>
  );
}

/* ───────────── scene 7: finale ───────────── */

const ICONS = [
  ["apple"],
  ["apple", "banana"],
  ["egg"],
  ["oats"],
  ["lemon"],
  ["almonds"],
];

function Finale({ t, lang }) {
  const f = useCurrentFrame();
  const pills = lang === "ru" ? pillsRu : pillsDe;
  const win = pop(f, pills[0] - 0.3, { damping: 15, stiffness: 90 });
  const lock = prog(f, B.lockup, B.lockup + 0.9);
  const stage = 1 - prog(f, B.lockup - 0.2, B.lockup + 0.5, inOut);
  const logo = pop(f, B.lockup + 0.1, { damping: 11 });
  return (
    <>
      <Bg f={f} dark />
      <div style={{ opacity: stage }}>
        {t.features.map((name, k) => {
          const at = pills[k];
          const p = pop(f, at, { damping: 13 });
          return (
            <div
              key={name}
              style={{
                ...abs,
                left: 120,
                top: 190 + k * 126,
                height: 100,
                padding: "0 46px 0 22px",
                borderRadius: 50,
                background: "rgba(255,255,255,.1)",
                border: "2px solid rgba(255,255,255,.18)",
                display: "flex",
                alignItems: "center",
                gap: 22,
                color: "#fff",
                fontSize: 48,
                fontWeight: 700,
                letterSpacing: -1,
                opacity: p,
                transform: `translateX(${(1 - p) * -120}px)`,
              }}
            >
              <div
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: "50%",
                  background: C.paper,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                }}
              >
                {ICONS[k].map((id, j) => (
                  <Food
                    key={id}
                    name={id}
                    size={ICONS[k].length > 1 ? 50 : 66}
                    style={{ filter: "none", marginLeft: j ? -14 : 0 }}
                  />
                ))}
              </div>
              {name}
            </div>
          );
        })}
        <div
          style={{
            ...abs,
            left: 860,
            top: 230,
            width: 1000,
            borderRadius: 22,
            overflow: "hidden",
            background: "#fff",
            boxShadow: "0 50px 100px rgba(0,0,0,.4)",
            opacity: win,
            transform: `translateX(${(1 - win) * 260}px) translateY(${Math.sin(f / 45) * 6}px) rotate(${(1 - win) * 4}deg)`,
          }}
        >
          <div
            style={{
              height: 46,
              background: "#eef1ee",
              display: "flex",
              alignItems: "center",
              gap: 9,
              padding: "0 18px",
            }}
          >
            {["#e56b5d", "#e5b85d", "#7cbf6a"].map((c) => (
              <div
                key={c}
                style={{
                  width: 13,
                  height: 13,
                  borderRadius: "50%",
                  background: c,
                }}
              />
            ))}
            <div
              style={{
                marginLeft: 20,
                padding: "5px 26px",
                borderRadius: 99,
                background: "#fff",
                fontSize: 19,
                color: C.muted,
              }}
            >
              meloralab.de
            </div>
          </div>
          <Img
            src={staticFile(lang + "/home.png")}
            style={{ width: 1000, display: "block" }}
          />
        </div>
      </div>
      {/* lockup */}
      <div style={{ opacity: lock }}>
        {RING.concat(["bread", "tomato", "egg", "lemon"]).map(
          (name, k, all) => {
            const a = (k / all.length) * Math.PI * 2 - Math.PI / 2 + f / 600;
            const x = 960 + Math.cos(a) * 820;
            const y = 540 + Math.sin(a) * 440;
            const p = pop(f, B.lockup + 0.1 + k * 0.05, { damping: 14 });
            return (
              <div
                key={name}
                style={{
                  ...abs,
                  left: x - 80,
                  top: y - 80 + Math.sin(f / 32 + k) * 6,
                  opacity: p * 0.95,
                  transform: `scale(${p})`,
                }}
              >
                <Food name={name} size={160} />
              </div>
            );
          },
        )}
        <div
          style={{
            ...abs,
            left: 960 - 100,
            top: 215,
            transform: `scale(${logo})`,
          }}
        >
          <Img
            src={staticFile("meloralab-logo.png")}
            style={{
              width: 200,
              height: 200,
              borderRadius: 50,
              boxShadow: "0 30px 70px rgba(0,0,0,.35)",
            }}
          />
        </div>
        <div
          style={{
            ...abs,
            left: 0,
            right: 0,
            top: 460,
            textAlign: "center",
            fontSize: 150,
            fontWeight: 800,
            letterSpacing: -5,
            color: "#fff",
            transform: `translateY(${(1 - lock) * 40}px)`,
          }}
        >
          MELORA Lab
        </div>
        <div
          style={{
            ...abs,
            left: 0,
            right: 0,
            top: 655,
            textAlign: "center",
            fontSize: 58,
            fontWeight: 500,
            letterSpacing: -1.5,
            color: C.sage2,
          }}
        >
          {t.closing}
        </div>
        <div
          style={{
            ...abs,
            left: 960 - 190,
            top: 790,
            width: 380,
            textAlign: "center",
            padding: "14px 0",
            borderRadius: 99,
            background: C.bronze,
            color: "#fff",
            fontSize: 42,
            fontWeight: 740,
            letterSpacing: 0.5,
          }}
        >
          meloralab.de
        </div>
      </div>
    </>
  );
}

/* ───────────── composition ───────────── */

export function Overview({ lang }) {
  const t = TX[lang];
  return (
    <AbsoluteFill
      style={{
        background: C.paper,
        fontFamily: "Inter Variable, Inter, sans-serif",
        overflow: "hidden",
      }}
    >
      <Html5Audio src={staticFile(lang + ".wav")} />
      <Scene i={0}>
        <Hook t={t} />
      </Scene>
      <Scene i={1} cx={960} cy={560}>
        <Intro t={t} />
      </Scene>
      <Scene i={2} cx={780} cy={740}>
        <Calories t={t} />
      </Scene>
      <Scene i={3} cx={760} cy={560}>
        <Portion t={t} />
      </Scene>
      <Scene i={4} cx={960} cy={520}>
        <Compare t={t} />
      </Scene>
      <Scene i={5} cx={420} cy={660}>
        <Dish t={t} />
      </Scene>
      <Scene i={6} cx={1400} cy={610}>
        <Additive t={t} />
      </Scene>
      <Scene i={7} cx={960} cy={540}>
        <Finale t={t} lang={lang} />
      </Scene>
    </AbsoluteFill>
  );
}

// Language-neutral poster for the player (assets/video/melora-poster.webp).
export function Poster() {
  const f = useCurrentFrame();
  const ring = [
    "apple",
    "broccoli",
    "cheese_gouda",
    "strawberry",
    "salmon",
    "avocado",
    "carrot",
    "butter",
    "orange",
    "mushrooms",
    "bread",
    "tomato",
    "egg",
    "lemon",
  ];
  return (
    <AbsoluteFill style={{ fontFamily: "Inter Variable, Inter, sans-serif" }}>
      <Bg f={f} />
      {ring.map((name, k) => {
        const a = (k / ring.length) * Math.PI * 2 - Math.PI / 2;
        return (
          <div
            key={name}
            style={{
              ...abs,
              left: 960 + Math.cos(a) * 800 - 90,
              top: 540 + Math.sin(a) * 420 - 90,
            }}
          >
            <Food name={name} size={180} />
          </div>
        );
      })}
      <div style={{ ...abs, left: 960 - 105, top: 230 }}>
        <Img
          src={staticFile("meloralab-logo.png")}
          style={{
            width: 210,
            height: 210,
            borderRadius: 52,
            boxShadow: shadow,
          }}
        />
      </div>
      <div
        style={{
          ...abs,
          left: 0,
          right: 0,
          top: 470,
          textAlign: "center",
          fontSize: 190,
          fontWeight: 800,
          letterSpacing: -7,
          color: C.ink,
        }}
      >
        MELORA
      </div>
      <div
        style={{
          ...abs,
          left: 960 - 230,
          top: 730,
          width: 460,
          textAlign: "center",
          padding: "14px 0",
          borderRadius: 99,
          background: C.green,
          color: "#fff",
          fontSize: 44,
          fontWeight: 700,
        }}
      >
        meloralab.de
      </div>
    </AbsoluteFill>
  );
}

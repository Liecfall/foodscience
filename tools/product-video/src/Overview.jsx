import React from "react";
import {
  AbsoluteFill,
  Img,
  Html5Audio,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  Easing,
} from "remotion";
import ruPoints from "../public/ru/points.json";
import dePoints from "../public/de/points.json";

const ink = "#19382c",
  paper = "#f7f8f5",
  sage = "#e8efea",
  bronze = "#af7148";
const abs = { position: "absolute" };
const tween = (f, start, end) =>
  interpolate(f, [start, end], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 0.72, 0.24, 1),
  });
const picture = (name, style) => (
  <Img src={staticFile(name)} style={{ ...abs, ...style }} />
);
export function Brand({ de, end = false, poster = false }) {
  const frame = useCurrentFrame();
  const entry = tween(frame, 0, 38);
  const word = tween(frame, 8, 43);
  const art = tween(frame, 0, 68);
  const title = de ? "Deine Welt der Lebensmittel." : "Твой мир продуктов.";
  return (
    <AbsoluteFill
      style={{
        background: paper,
        color: ink,
        overflow: "hidden",
        fontFamily: "Inter Variable, sans-serif",
      }}
    >
      <div
        style={{
          ...abs,
          right: -200,
          top: -30,
          width: 1150,
          height: 1150,
          borderRadius: "50%",
          background: sage,
          transform: "scale(" + (0.8 + art * 0.2) + ")",
        }}
      />
      <svg width="1920" height="1080" style={abs}>
        <circle
          cx="1530"
          cy="545"
          r="626"
          fill="none"
          stroke="#b6cabc"
          strokeWidth="2"
          strokeDasharray={3940}
          strokeDashoffset={3940 * (1 - tween(frame, 0, 85))}
          transform="rotate(80 1530 545)"
        />
      </svg>
      {picture("hero-produce.png", {
        width: 1300,
        right: -47,
        bottom: 40,
        opacity: art,
        transform: "translateX(" + (1 - art) * 110 + "px)",
      })}
      {picture("meloralab-logo.png", {
        width: 188,
        left: 139,
        top: 251,
        opacity: entry,
        transform: "translateY(" + (1 - entry) * 32 + "px)",
      })}
      <div
        style={{
          ...abs,
          left: 132,
          top: 452,
          opacity: word,
          transform: "translateY(" + (1 - word) * 36 + "px)",
        }}
      >
        <div
          style={{
            fontWeight: 770,
            letterSpacing: -8,
            fontSize: 166,
            lineHeight: 1.04,
          }}
        >
          MELORA
        </div>
        <div
          style={{
            fontSize: 47,
            fontWeight: 485,
            letterSpacing: -1.6,
            marginTop: 27,
          }}
        >
          {poster ? "meloralab.de" : title}
        </div>
      </div>
      <div
        style={{
          ...abs,
          top: 788,
          left: 142,
          display: "flex",
          alignItems: "center",
          gap: 20,
          fontSize: end ? 54 : 32,
          fontWeight: 620,
          letterSpacing: 1,
          opacity: poster ? 0 : tween(frame, end ? 55 : 29, end ? 90 : 54),
        }}
      >
        <span style={{ width: 63, height: 4, background: bronze }} />
        meloralab.de
      </div>
    </AbsoluteFill>
  );
}

// Timings and crop rectangles are in seconds and browser CSS pixels.
// Each crop is moved inside the recorded viewport without stretching the image.
const shots = [
  [
    6,
    "home",
    1,
    "Поиск продукта",
    "Produktsuche",
    [740, 235, 1110],
    [385, 244],
  ],
  [
    10.3,
    "search",
    1,
    "Энциклопедия продуктов",
    "Lebensmittellexikon",
    [750, 565, 1060],
  ],
  [
    14.2,
    "product",
    1,
    "Карточка продукта",
    "Produktdetails",
    [736, 344, 1060],
    [405, 518],
  ],
  [18, "nutrients", 2, "Пищевая ценность", "Nährwerte", [608, 621, 787]],
  [
    22.6,
    "compare",
    2,
    "Яблоко или груша?",
    "Apfel oder Birne?",
    [640, 360, 832],
    [527, 331],
  ],
  [28, "portion", 3, "Размер порции", "Portionsgröße", [1100, 410, 354]],
  [31.65, "calc", 3, "Яблоко", "Apfel", [1100, 390, 354], [1151, 684]],
  [
    36,
    "diary",
    3,
    "Дневник питания",
    "Ernährungstagebuch",
    [752, 422, 1068],
    [396, 399],
  ],
  [
    40,
    "ingredients",
    4,
    "Два ингредиента",
    "Zwei Zutaten",
    [752, 319, 1030],
    [573, 405],
  ],
  [45.1, "recipe", 4, "Фруктовый салат", "Obstsalat", [746, 230, 1080]],
  [
    50,
    "science",
    5,
    "Наука о пище",
    "Lebensmittelwissenschaft",
    [752, 251, 1050],
  ],
  [
    53.5,
    "allergens",
    5,
    "Справочник аллергенов",
    "Allergenverzeichnis",
    [749, 300, 1060],
  ],
  [57, "additives", 5, "Добавки", "Zusatzstoffe", [685, 258, 915], [455, 295]],
  [
    61.1,
    "lab",
    5,
    "Массовая доля",
    "Massenanteil",
    [755, 538, 1006],
    [363, 570],
  ],
];
function Pointer({ time, x, y }) {
  const pct = tween(time, 5, 32),
    ping = tween(time, 33, 51);
  return (
    <div
      style={{
        ...abs,
        left: x + 95 * (1 - pct),
        top: y + 74 * (1 - pct),
        opacity: tween(time, 3, 14) * (1 - tween(time, 55, 72)),
        transform:
          "scale(" + (1 - 0.16 * Math.sin(Math.PI * tween(time, 30, 43))) + ")",
        transformOrigin: "0 0",
      }}
    >
      <div
        style={{
          ...abs,
          left: -48,
          top: -48,
          width: 88,
          height: 88,
          borderRadius: "50%",
          border: "4px solid " + bronze,
          opacity: ping === 0 ? 0 : 1 - ping,
          transform: "scale(" + ping + ")",
        }}
      />
      <svg
        width="52"
        height="63"
        viewBox="0 0 52 63"
        style={{ filter: "drop-shadow(0 3px 4px #19382c44)" }}
      >
        <path
          d="M4 4 L44 33 L26 35 L35 53 L26 58 L17 39 L5 51Z"
          fill={ink}
          stroke="white"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
const clamp = (v, max) => Math.min(Math.max(0, v), max);
function Shot({ shot, lang }) {
  const f = useCurrentFrame(),
    de = lang === "de";
  const [, name, chapter, ru, german, [cx, cy, width], target] = shot;
  const narrow = name === "portion" || name === "calc";
  const [w, h] = narrow ? [514, 944] : [1632, 818];
  const pan = tween(f, 5, 43);
  const scale = (w / width) * (1 + pan * (narrow ? 0 : 0.036));
  const offsetY =
    name === "product"
      ? tween(f, 40, 89) * 218
      : name === "compare"
        ? tween(f, 56, 112) * 156
        : name === "ingredients"
          ? tween(f, 63, 105) * 175
          : 0;
  const x = clamp(cx * scale - w / 2, 1280 * scale - w),
    y = clamp((cy + offsetY) * scale - h / 2, 800 * scale - h);
  const [tx, ty] = target ?? (de ? dePoints : ruPoints)[name];
  const fitted =
    name === "home" ? (f < 46 ? "home" : f < 56 ? "partial" : "typing") : name;
  const badge = (
    <div
      style={{
        ...abs,
        top: narrow ? 152 : 49,
        left: 144,
        display: "flex",
        alignItems: "center",
        gap: 20,
      }}
    >
      <Img
        src={staticFile("meloralab-logo.png")}
        style={{ width: 66, height: 66 }}
      />
      <span style={{ fontSize: 32, fontWeight: 760, letterSpacing: -1 }}>
        MELORA
      </span>
      <span
        style={{
          fontSize: 26,
          fontWeight: 550,
          color: "#536f60",
          marginLeft: 22,
        }}
      >
        0{chapter} / 05
      </span>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: sage, color: ink }}>
      {badge}
      {narrow ? (
        <div style={{ ...abs, left: 143, top: 355 }}>
          <div style={{ fontSize: 49, letterSpacing: -2, fontWeight: 530 }}>
            {de ? german : ru}
          </div>
          <div
            style={{
              fontSize: 176,
              letterSpacing: -10,
              fontWeight: 720,
              marginTop: 12,
            }}
          >
            {name === "portion" ? "100" : "200"}{" "}
            <span style={{ fontSize: 110 }}>{de ? "g" : "г"}</span>
          </div>
          <div
            style={{
              fontSize: 58,
              color: "#476757",
              fontWeight: 540,
              marginTop: 15,
            }}
          >
            {name === "portion" ? "52" : "104"} {de ? "kcal" : "ккал"}
          </div>
          {picture("apple.svg", {
            width: 362,
            top: 48,
            left: 556,
            transform: "translateY(" + (1 - pan) * 25 + "px)",
          })}
        </div>
      ) : (
        <div
          style={{
            ...abs,
            right: 144,
            top: 51,
            fontWeight: 630,
            fontSize: 50,
            letterSpacing: -2,
          }}
        >
          {de ? german : ru}
        </div>
      )}
      <div
        style={{
          ...abs,
          left: narrow ? 1150 : 144,
          top: narrow ? 68 : 159,
          width: w,
          height: h,
          overflow: "hidden",
          borderRadius: 30,
          background: paper,
          boxShadow: "0 24px 54px #19382c20,0 1px 3px #19382c22",
        }}
      >
        {picture(lang + "/" + fitted + ".png", {
          width: 1280,
          height: 800,
          transformOrigin: "0 0",
          transform:
            "translate(" + -x + "px," + -y + "px) scale(" + scale + ")",
        })}
        <Pointer time={f} x={tx * scale - x} y={ty * scale - y} />
        {name === "home" && (
          <Pointer
            time={f - 60}
            x={(de ? dePoints : ruPoints).typing[0] * scale - x - 18}
            y={244 * scale - y}
          />
        )}
      </div>
    </AbsoluteFill>
  );
}
function Fade({ children }) {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: tween(f, 0, 14) }}>{children}</AbsoluteFill>
  );
}
export function Overview({ lang }) {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{ fontFamily: '"Inter Variable", sans-serif', background: paper }}
    >
      <Html5Audio src={staticFile(lang + ".wav")} />
      <Sequence name="MELORA" durationInFrames={6 * fps + 14}>
        <Brand de={lang === "de"} />
      </Sequence>
      {shots.map((shot, i) => (
        <Sequence
          key={shot[1]}
          name={shot[1]}
          from={Math.round(shot[0] * fps)}
          durationInFrames={
            Math.round(((shots[i + 1]?.[0] ?? 65.4) - shot[0]) * fps) + 14
          }
        >
          <Fade>
            <Shot lang={lang} shot={shot} />
          </Fade>
        </Sequence>
      ))}
      <Sequence name="meloralab.de" from={Math.round(65.4 * fps)}>
        <Fade>
          <Brand de={lang === "de"} end />
        </Fade>
      </Sequence>
    </AbsoluteFill>
  );
}

import {
  AbsoluteFill,
  Composition,
  registerRoot,
  useCurrentFrame,
} from "remotion";
const Test = () => (
  <AbsoluteFill
    style={{
      background: "#244b3c",
      color: "#f7f8f5",
      display: "grid",
      placeItems: "center",
      font: "bold 100px Arial",
      opacity: Math.min(1, useCurrentFrame() / 12),
    }}
  >
    MELORA
  </AbsoluteFill>
);
registerRoot(() => (
  <Composition
    id="Test"
    component={Test}
    durationInFrames={30}
    fps={30}
    width={1920}
    height={1080}
  />
));

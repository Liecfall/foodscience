import React from "react";
import { Composition, registerRoot } from "remotion";
import { Overview, Poster } from "./Overview";
import "@fontsource-variable/inter/index.css";

const Root = () => (
  <>
    <Composition
      id="Poster"
      component={Poster}
      durationInFrames={1}
      fps={30}
      width={1920}
      height={1080}
    />
    {["ru", "de"].map((lang) => (
      <Composition
        key={lang}
        id={"Melora-" + lang}
        component={Overview}
        defaultProps={{ lang }}
        durationInFrames={2250}
        fps={30}
        width={1920}
        height={1080}
      />
    ))}
  </>
);
registerRoot(Root);

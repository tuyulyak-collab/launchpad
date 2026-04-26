import { AbsoluteFill, Sequence, useCurrentFrame, interpolate } from "remotion";
import { LayerRenderer } from "./LayerRenderer";
import type { Scene, Theme } from "./schema";

interface Props {
  scene: Scene;
  startFrame: number;
  durationInFrames: number;
  theme?: Theme;
}

/**
 * Renders a single scene inside a Sequence, with an optional fade-in transition
 * from the previous scene (first scene uses `transitionIn="none"` by default).
 */
export const SceneRenderer: React.FC<Props> = ({
  scene,
  startFrame,
  durationInFrames,
  theme,
}) => {
  return (
    <Sequence from={startFrame} durationInFrames={durationInFrames}>
      <SceneInner
        scene={scene}
        durationInFrames={durationInFrames}
        theme={theme}
      />
    </Sequence>
  );
};

const SceneInner: React.FC<{
  scene: Scene;
  durationInFrames: number;
  theme?: Theme;
}> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  let opacity = 1;
  if (scene.transitionIn === "fade" && scene.transitionDurationFrames > 0) {
    opacity = interpolate(
      frame,
      [0, scene.transitionDurationFrames],
      [0, 1],
      { extrapolateRight: "clamp" },
    );
  }

  return (
    <AbsoluteFill
      style={{ backgroundColor: scene.backgroundColor, opacity }}
    >
      {scene.layers.map((layer) => (
        <LayerRenderer key={layer.id} layer={layer} theme={theme} />
      ))}
    </AbsoluteFill>
  );
};

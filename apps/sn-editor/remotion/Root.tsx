import { Composition } from "remotion";
import { SnComposition } from "./SnComposition";
import { DEFAULT_PROPS, FPS, dimensionsFor } from "./schema";

const { width, height } = dimensionsFor(DEFAULT_PROPS.aspect);

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="SnVideo"
      component={SnComposition}
      durationInFrames={Math.max(30, Math.round(DEFAULT_PROPS.durationSeconds * FPS))}
      fps={FPS}
      width={width}
      height={height}
      defaultProps={DEFAULT_PROPS}
    />
  );
};

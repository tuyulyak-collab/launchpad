import { Composition } from "remotion";
import { SnComposition } from "./SnComposition";
import { DEFAULT_PROPS, FPS, dimensionsFor } from "./schema";
import { StudioComposition } from "./studio/StudioComposition";
import {
  DEFAULT_PROJECT,
  dimensionsFor as studioDimensions,
  totalDurationFrames,
} from "./studio/schema";

const { width, height } = dimensionsFor(DEFAULT_PROPS.aspect);

const defaultStudio = DEFAULT_PROJECT();
const studioSize = studioDimensions(defaultStudio.aspect, defaultStudio.resolution);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="SnVideo"
        component={SnComposition}
        durationInFrames={Math.max(30, Math.round(DEFAULT_PROPS.durationSeconds * FPS))}
        fps={FPS}
        width={width}
        height={height}
        defaultProps={DEFAULT_PROPS}
      />
      <Composition
        id="SnStudio"
        component={StudioComposition}
        durationInFrames={totalDurationFrames(defaultStudio)}
        fps={defaultStudio.fps}
        width={studioSize.width}
        height={studioSize.height}
        defaultProps={defaultStudio}
      />
    </>
  );
};

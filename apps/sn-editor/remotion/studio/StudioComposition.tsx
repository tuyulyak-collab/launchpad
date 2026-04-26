import { AbsoluteFill } from "remotion";
import { loadFont as loadUrbanist } from "@remotion/google-fonts/Urbanist";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadPoppins } from "@remotion/google-fonts/Poppins";
import { loadFont as loadPlayfair } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as loadSpaceGrotesk } from "@remotion/google-fonts/SpaceGrotesk";
import { loadFont as loadBebas } from "@remotion/google-fonts/BebasNeue";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadRoboto } from "@remotion/google-fonts/Roboto";
import { SceneRenderer } from "./SceneRenderer";
import type { StudioProject } from "./schema";

// Preload every font the Studio can use so they are ready at render time.
loadUrbanist();
loadInter();
loadPoppins();
loadPlayfair();
loadSpaceGrotesk();
loadBebas();
loadMontserrat();
loadRoboto();

export const StudioComposition: React.FC<StudioProject> = (project) => {
  let cursor = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000000" }}>
      {project.scenes.map((scene) => {
        const d = Math.max(1, Math.round(scene.durationSeconds * project.fps));
        const startFrame = cursor;
        cursor += d;
        return (
          <SceneRenderer
            key={scene.id}
            scene={scene}
            startFrame={startFrame}
            durationInFrames={d}
            theme={project.theme}
          />
        );
      })}
    </AbsoluteFill>
  );
};

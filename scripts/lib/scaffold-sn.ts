/**
 * SN Video Generator scaffolding.
 *
 * Scaffolds a new Remotion video project using the existing `_template/`
 * directory, then customizes it with:
 *
 *   - A single `src/content.config.ts` file containing all editable content
 *     (title, subtitle, features, CTA).
 *   - A richer `IntroScene.tsx` that reads from `content.config.ts` and
 *     uses the shared `FadeIn`, `SlideUp`, and `TextReveal` components.
 */
import * as fs from "fs";
import * as path from "path";
import { VideoConfig, scaffoldVideoProject, toKebabCase, toPascalCase } from "./scaffold";

export type VideoAspect = "16:9" | "9:16" | "1:1";

export interface SnContent {
  title: string;
  subtitle: string;
  features: [string, string, string];
  cta: string;
  /** Total scene duration in seconds. */
  durationSeconds: number;
}

export interface SnVideoInput {
  projectName: string;
  aspect: VideoAspect;
  content: SnContent;
}

export interface SnScaffoldResult {
  name: string;
  pascalName: string;
  displayName: string;
  videoDir: string;
  width: number;
  height: number;
  fps: number;
}

const FPS = 30;

function dimensionsFor(aspect: VideoAspect): { width: number; height: number } {
  switch (aspect) {
    case "16:9":
      return { width: 1920, height: 1080 };
    case "9:16":
      return { width: 1080, height: 1920 };
    case "1:1":
      return { width: 1080, height: 1080 };
  }
}

function humanizeName(raw: string): string {
  return raw
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Escape a string so it can be safely embedded inside a double-quoted
 * TypeScript string literal.
 */
function esc(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, "\\n");
}

function buildContentConfig(content: SnContent, durationInFrames: number): string {
  const [f1, f2, f3] = content.features;
  return `/**
 * Single source of editable content for this video.
 * Tweak these values and re-run \`pnpm remotion\` or \`pnpm render\` to
 * see the changes.
 */
export const CONTENT = {
  title: "${esc(content.title)}",
  subtitle: "${esc(content.subtitle)}",
  features: [
    "${esc(f1)}",
    "${esc(f2)}",
    "${esc(f3)}",
  ] as const,
  cta: "${esc(content.cta)}",
  durationSeconds: ${content.durationSeconds},
  fps: ${FPS},
} as const;

export const CONTENT_DURATION_IN_FRAMES = ${durationInFrames};
`;
}

const INTRO_SCENE_TSX = `import { AbsoluteFill } from "remotion";
import {
  FadeIn,
  SlideUp,
  TextReveal,
} from "@launchpad/shared/components/animations";
import { COLORS } from "@launchpad/assets/brand";
import { loadFont } from "@remotion/google-fonts/Urbanist";
import { CONTENT, CONTENT_DURATION_IN_FRAMES } from "../../content.config";

const { fontFamily } = loadFont();

export const INTRO_SCENE_DURATION = CONTENT_DURATION_IN_FRAMES;

export const IntroScene: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.background.cream,
        fontFamily,
        padding: 80,
      }}
    >
      {/* Center stack: title, subtitle, features */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          gap: 28,
          paddingBottom: 160,
        }}
      >
        <SlideUp durationInFrames={25} delay={0} distance={40}>
          <h1
            style={{
              fontSize: 96,
              fontWeight: 700,
              color: COLORS.text.primary,
              textAlign: "center",
              margin: 0,
            }}
          >
            {CONTENT.title}
          </h1>
        </SlideUp>

        <TextReveal durationInFrames={35} delay={20} direction="left">
          <p
            style={{
              fontSize: 40,
              color: COLORS.text.secondary,
              textAlign: "center",
              margin: 0,
            }}
          >
            {CONTENT.subtitle}
          </p>
        </TextReveal>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 16,
            marginTop: 32,
            alignItems: "center",
          }}
        >
          {CONTENT.features.map((feature, i) => (
            <SlideUp
              key={feature + i}
              durationInFrames={20}
              delay={45 + i * 15}
              distance={30}
            >
              <div
                style={{
                  fontSize: 32,
                  color: COLORS.text.primary,
                  backgroundColor: "rgba(255,255,255,0.7)",
                  padding: "14px 28px",
                  borderRadius: 999,
                  border: \`1px solid \${COLORS.text.muted}\`,
                }}
              >
                {feature}
              </div>
            </SlideUp>
          ))}
        </div>
      </AbsoluteFill>

      {/* CTA pinned to the bottom with a FadeIn */}
      <FadeIn
        durationInFrames={25}
        delay={Math.max(0, INTRO_SCENE_DURATION - 45)}
        direction="up"
        distance={20}
        style={{
          justifyContent: "flex-end",
          alignItems: "center",
          paddingBottom: 80,
        }}
      >
        <div
          style={{
            fontSize: 36,
            fontWeight: 600,
            color: COLORS.text.inverse,
            backgroundColor: COLORS.primary,
            padding: "20px 48px",
            borderRadius: 12,
            boxShadow: "0 10px 30px rgba(0,112,243,0.35)",
          }}
        >
          {CONTENT.cta}
        </div>
      </FadeIn>
    </AbsoluteFill>
  );
};
`;

/**
 * Scaffold a new video project with SN Video Generator content.
 *
 * Steps:
 *   1. Copy `_template` to `videos/<name>/` via the shared scaffolder.
 *   2. Write `src/content.config.ts` with the user's content.
 *   3. Overwrite `src/remotion/scenes/IntroScene.tsx` with a richer scene
 *      that reads from the config and uses FadeIn/SlideUp/TextReveal.
 */
export function scaffoldSnVideo(input: SnVideoInput): SnScaffoldResult {
  const name = toKebabCase(input.projectName);
  if (!name) {
    throw new Error("Project name must contain letters or numbers");
  }

  const displayName = humanizeName(input.projectName);
  const { width, height } = dimensionsFor(input.aspect);
  const durationSeconds = Math.max(1, Math.round(input.content.durationSeconds));
  const durationInFrames = durationSeconds * FPS;

  const config: VideoConfig = {
    name,
    displayName,
    description: `${displayName} — SN Video Generator`,
    width,
    height,
    fps: FPS,
  };

  const videoDir = scaffoldVideoProject(config);

  const contentConfigPath = path.join(videoDir, "src", "content.config.ts");
  fs.writeFileSync(
    contentConfigPath,
    buildContentConfig({ ...input.content, durationSeconds }, durationInFrames)
  );

  const introPath = path.join(videoDir, "src", "remotion", "scenes", "IntroScene.tsx");
  fs.writeFileSync(introPath, INTRO_SCENE_TSX);

  return {
    name,
    pascalName: toPascalCase(name),
    displayName,
    videoDir,
    width,
    height,
    fps: FPS,
  };
}

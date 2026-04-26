import { ReactNode } from "react";
import { useCurrentFrame, interpolate, Easing, spring, useVideoConfig } from "remotion";
import type { Animation } from "./schema";

interface Props {
  children: ReactNode;
  animation: Animation;
  delayFrames: number;
  durationFrames: number;
  baseOpacity: number;
}

const EASE = Easing.out(Easing.cubic);

export const LayerAnimation: React.FC<Props> = ({
  children,
  animation,
  delayFrames,
  durationFrames,
  baseOpacity,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = Math.max(0, frame - delayFrames);
  const d = Math.max(1, durationFrames);

  let opacity = baseOpacity;
  let transform = "none";
  let filter: string | undefined;

  const dist = 80; // px

  switch (animation) {
    case "none":
      break;
    case "fadeIn": {
      const p = interpolate(f, [0, d], [0, 1], {
        extrapolateRight: "clamp",
        easing: EASE,
      });
      opacity = baseOpacity * p;
      break;
    }
    case "slideUp":
    case "slideDown":
    case "slideLeft":
    case "slideRight": {
      const p = interpolate(f, [0, d], [0, 1], {
        extrapolateRight: "clamp",
        easing: EASE,
      });
      const travel = (1 - p) * dist;
      const tx =
        animation === "slideLeft" ? travel : animation === "slideRight" ? -travel : 0;
      const ty =
        animation === "slideUp" ? travel : animation === "slideDown" ? -travel : 0;
      transform = `translate(${tx}px, ${ty}px)`;
      opacity = baseOpacity * interpolate(f, [0, d * 0.5], [0, 1], {
        extrapolateRight: "clamp",
      });
      break;
    }
    case "scaleIn": {
      const p = interpolate(f, [0, d], [0.85, 1], {
        extrapolateRight: "clamp",
        easing: EASE,
      });
      transform = `scale(${p})`;
      opacity = baseOpacity * interpolate(f, [0, d * 0.5], [0, 1], {
        extrapolateRight: "clamp",
      });
      break;
    }
    case "blurIn": {
      const p = interpolate(f, [0, d], [1, 0], {
        extrapolateRight: "clamp",
        easing: EASE,
      });
      filter = `blur(${p * 18}px)`;
      opacity = baseOpacity * interpolate(f, [0, d], [0, 1], {
        extrapolateRight: "clamp",
      });
      break;
    }
    case "textReveal": {
      const p = interpolate(f, [0, d], [0, 1], {
        extrapolateRight: "clamp",
        easing: EASE,
      });
      // clip path left->right reveal wrapper; children should be inline text
      return (
        <div
          style={{
            clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`,
            WebkitClipPath: `inset(0 ${(1 - p) * 100}% 0 0)`,
            opacity: baseOpacity,
            width: "100%",
            height: "100%",
          }}
        >
          {children}
        </div>
      );
    }
    case "springBounce": {
      const s = spring({
        frame: f,
        fps,
        config: { damping: 8, mass: 0.7, stiffness: 90 },
      });
      transform = `scale(${s})`;
      opacity = baseOpacity * interpolate(f, [0, Math.min(d * 0.3, 6)], [0, 1], {
        extrapolateRight: "clamp",
      });
      break;
    }
  }

  return (
    <div
      style={{
        opacity,
        transform,
        filter,
        width: "100%",
        height: "100%",
      }}
    >
      {children}
    </div>
  );
};

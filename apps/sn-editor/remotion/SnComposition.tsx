import { AbsoluteFill, useVideoConfig } from "remotion";
import {
  FadeIn,
  SlideUp,
  TextReveal,
} from "@launchpad/shared/components/animations";
import { loadFont } from "@remotion/google-fonts/Urbanist";
import type { SnProps } from "./schema";

const { fontFamily } = loadFont();

export const SnComposition: React.FC<SnProps> = ({
  title,
  subtitle,
  features,
  cta,
  backgroundColor,
  accentColor,
}) => {
  const { durationInFrames, width } = useVideoConfig();
  const vertical = width < 1200;

  return (
    <AbsoluteFill
      style={{
        backgroundColor,
        fontFamily,
        padding: vertical ? "7%" : "6% 10%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: vertical ? 24 : 36,
      }}
    >
      <SlideUp durationInFrames={25} delay={0} distance={40}>
        <h1
          style={{
            margin: 0,
            color: "#ffffff",
            fontSize: vertical ? 72 : 96,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: -1,
          }}
        >
          {title}
        </h1>
      </SlideUp>

      <TextReveal durationInFrames={30} delay={18} direction="left">
        <p
          style={{
            margin: 0,
            color: "#cbd5e1",
            fontSize: vertical ? 32 : 40,
            fontWeight: 400,
            maxWidth: "90%",
          }}
        >
          {subtitle}
        </p>
      </TextReveal>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: vertical ? 14 : 18,
          marginTop: vertical ? 8 : 20,
        }}
      >
        {features.map((feature, i) => (
          <SlideUp
            key={feature + i}
            durationInFrames={22}
            delay={40 + i * 14}
            distance={30}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                color: "#e2e8f0",
                fontSize: vertical ? 28 : 34,
                fontWeight: 500,
              }}
            >
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 4,
                  backgroundColor: accentColor,
                  flexShrink: 0,
                }}
              />
              <span>{feature}</span>
            </div>
          </SlideUp>
        ))}
      </div>

      <FadeIn
        durationInFrames={25}
        delay={Math.max(0, durationInFrames - 40)}
        direction="up"
        distance={24}
      >
        <div
          style={{
            alignSelf: "flex-start",
            padding: vertical ? "14px 28px" : "18px 36px",
            backgroundColor: accentColor,
            color: "#0f172a",
            fontSize: vertical ? 28 : 32,
            fontWeight: 700,
            borderRadius: 999,
            marginTop: vertical ? 8 : 16,
          }}
        >
          {cta}
        </div>
      </FadeIn>
    </AbsoluteFill>
  );
};

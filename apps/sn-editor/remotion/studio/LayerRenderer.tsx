import { useVideoConfig } from "remotion";
import { LayerAnimation } from "./LayerAnimation";
import {
  DEFAULT_THEME,
  resolveColor,
  type ImageLayer,
  type Layer,
  type ShapeLayer,
  type TextLayer,
  type Theme,
} from "./schema";

interface Props {
  layer: Layer;
  theme?: Theme;
}

export const LayerRenderer: React.FC<Props> = ({ layer, theme }) => {
  const { width, height } = useVideoConfig();
  const activeTheme = theme ?? DEFAULT_THEME;

  const left = (layer.x / 100) * width;
  const top = (layer.y / 100) * height;
  const w = (layer.width / 100) * width;
  const h = (layer.height / 100) * height;

  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width: w,
        height: h,
        transform: `rotate(${layer.rotation}deg)`,
        transformOrigin: "center",
      }}
    >
      <LayerAnimation
        animation={layer.animationIn}
        delayFrames={layer.animationInDelayFrames}
        durationFrames={layer.animationInDurationFrames}
        baseOpacity={layer.opacity}
      >
        {layer.type === "text" && (
          <TextContent layer={layer} theme={activeTheme} />
        )}
        {layer.type === "shape" && (
          <ShapeContent layer={layer} theme={activeTheme} />
        )}
        {layer.type === "image" && <ImageContent layer={layer} />}
      </LayerAnimation>
    </div>
  );
};

const TextContent: React.FC<{ layer: TextLayer; theme: Theme }> = ({
  layer,
  theme,
}) => (
  <div
    style={{
      width: "100%",
      height: "100%",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      color: resolveColor(theme, layer.colorRole, layer.color),
      fontFamily: `"${layer.fontFamily}", system-ui, sans-serif`,
      fontWeight: layer.fontWeight,
      fontSize: layer.fontSize,
      lineHeight: layer.lineHeight,
      letterSpacing: layer.letterSpacing,
      textAlign: layer.textAlign,
      whiteSpace: "pre-wrap",
      wordBreak: "break-word",
    }}
  >
    {layer.text}
  </div>
);

const ShapeContent: React.FC<{ layer: ShapeLayer; theme: Theme }> = ({
  layer,
  theme,
}) => {
  const fill = resolveColor(theme, layer.fillRole, layer.fill);
  const common: React.CSSProperties = {
    width: "100%",
    height: "100%",
    backgroundColor: fill,
    border:
      layer.borderWidth > 0
        ? `${layer.borderWidth}px solid ${layer.borderColor}`
        : undefined,
  };
  if (layer.shape === "rect") {
    return <div style={{ ...common, borderRadius: layer.borderRadius }} />;
  }
  if (layer.shape === "circle") {
    return <div style={{ ...common, borderRadius: "50%" }} />;
  }
  // line: render as a thin horizontal bar using height as thickness
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
      }}
    >
      <div
        style={{
          width: "100%",
          height: Math.max(2, layer.borderWidth || 4),
          backgroundColor: fill,
          borderRadius: 999,
        }}
      />
    </div>
  );
};

const ImageContent: React.FC<{ layer: ImageLayer }> = ({ layer }) => (
  <div
    style={{
      width: "100%",
      height: "100%",
      overflow: "hidden",
      borderRadius: layer.borderRadius,
    }}
  >
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img
      src={layer.src}
      alt=""
      style={{
        width: "100%",
        height: "100%",
        objectFit: layer.objectFit,
        display: "block",
      }}
    />
  </div>
);

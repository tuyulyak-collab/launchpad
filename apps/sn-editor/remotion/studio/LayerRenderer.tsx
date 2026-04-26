import { useVideoConfig } from "remotion";
import { LayerAnimation } from "./LayerAnimation";
import type { ImageLayer, Layer, ShapeLayer, TextLayer } from "./schema";

interface Props {
  layer: Layer;
}

export const LayerRenderer: React.FC<Props> = ({ layer }) => {
  const { width, height } = useVideoConfig();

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
        {layer.type === "text" && <TextContent layer={layer} />}
        {layer.type === "shape" && <ShapeContent layer={layer} />}
        {layer.type === "image" && <ImageContent layer={layer} />}
      </LayerAnimation>
    </div>
  );
};

const TextContent: React.FC<{ layer: TextLayer }> = ({ layer }) => (
  <div
    style={{
      width: "100%",
      height: "100%",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      color: layer.color,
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

const ShapeContent: React.FC<{ layer: ShapeLayer }> = ({ layer }) => {
  const common: React.CSSProperties = {
    width: "100%",
    height: "100%",
    backgroundColor: layer.fill,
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
          backgroundColor: layer.fill,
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

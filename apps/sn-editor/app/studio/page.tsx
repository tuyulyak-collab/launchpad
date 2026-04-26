"use client";

import { Player } from "@remotion/player";
import { useCallback, useMemo, useRef, useState } from "react";
import { StudioComposition } from "../../remotion/studio/StudioComposition";
import {
  ASPECT_OPTIONS,
  FONT_OPTIONS,
  FPS_OPTIONS,
  RESOLUTION_OPTIONS,
  TEMPLATES,
  animationSchema,
  dimensionsFor,
  totalDurationFrames,
  type Animation,
  type Aspect,
  type FontFamily,
  type ImageLayer,
  type Layer,
  type Resolution,
  type Scene,
  type ShapeLayer,
  type StudioProject,
  type TextLayer,
  type Transition,
} from "../../remotion/studio/schema";
import styles from "./studio.module.css";

type Status = { kind: "idle" | "working" | "success" | "error"; message: string };

const uid = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

function defaultTextLayer(): TextLayer {
  return {
    id: uid("txt"),
    name: "Text",
    type: "text",
    x: 10,
    y: 40,
    width: 80,
    height: 20,
    rotation: 0,
    opacity: 1,
    animationIn: "slideUp",
    animationInDelayFrames: 0,
    animationInDurationFrames: 20,
    text: "New text",
    fontFamily: "Urbanist",
    fontWeight: 800,
    fontSize: 72,
    color: "#ffffff",
    textAlign: "left",
    lineHeight: 1.1,
    letterSpacing: 0,
  };
}

function defaultShapeLayer(): ShapeLayer {
  return {
    id: uid("shp"),
    name: "Shape",
    type: "shape",
    x: 40,
    y: 40,
    width: 20,
    height: 20,
    rotation: 0,
    opacity: 1,
    animationIn: "fadeIn",
    animationInDelayFrames: 0,
    animationInDurationFrames: 20,
    shape: "rect",
    fill: "#38bdf8",
    borderRadius: 12,
    borderWidth: 0,
    borderColor: "#ffffff",
  };
}

function defaultImageLayer(src: string, name = "Image"): ImageLayer {
  return {
    id: uid("img"),
    name,
    type: "image",
    x: 30,
    y: 30,
    width: 40,
    height: 40,
    rotation: 0,
    opacity: 1,
    animationIn: "scaleIn",
    animationInDelayFrames: 0,
    animationInDurationFrames: 20,
    src,
    objectFit: "contain",
    borderRadius: 0,
  };
}

function defaultScene(name: string): Scene {
  return {
    id: uid("sc"),
    name,
    durationSeconds: 3,
    backgroundColor: "#0f172a",
    transitionIn: "fade",
    transitionDurationFrames: 15,
    layers: [],
  };
}

const ANIMATION_OPTIONS: Animation[] = animationSchema.options;
const TRANSITION_OPTIONS: Transition[] = ["none", "fade"];
const SHAPE_OPTIONS = ["rect", "circle", "line"] as const;

function layerIcon(layer: Layer): string {
  if (layer.type === "text") return "T";
  if (layer.type === "shape") {
    if (layer.shape === "circle") return "●";
    if (layer.shape === "line") return "—";
    return "▭";
  }
  return "🖼";
}

export default function StudioPage() {
  const [project, setProject] = useState<StudioProject>(() => TEMPLATES[0].build("16:9"));
  const [activeSceneId, setActiveSceneId] = useState<string>(
    () => project.scenes[0]!.id,
  );
  const [activeLayerId, setActiveLayerId] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle", message: "" });
  const fileRef = useRef<HTMLInputElement>(null);

  const { width, height } = useMemo(
    () => dimensionsFor(project.aspect, project.resolution),
    [project.aspect, project.resolution],
  );
  const durationInFrames = useMemo(() => totalDurationFrames(project), [project]);

  const activeScene = useMemo(
    () => project.scenes.find((s) => s.id === activeSceneId) ?? project.scenes[0]!,
    [project.scenes, activeSceneId],
  );
  const activeLayer = useMemo(
    () =>
      activeLayerId
        ? activeScene.layers.find((l) => l.id === activeLayerId) ?? null
        : null,
    [activeScene, activeLayerId],
  );

  // ---------- Project-level updates ----------
  const setIdea = (idea: string) => setProject((p) => ({ ...p, idea }));

  const applyTemplate = (id: string) => {
    const tpl = TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    const next = tpl.build(project.aspect);
    // preserve the idea text if user already typed something
    next.idea = project.idea;
    next.aspect = project.aspect;
    next.resolution = project.resolution;
    next.fps = project.fps;
    setProject(next);
    setActiveSceneId(next.scenes[0]!.id);
    setActiveLayerId(null);
  };

  const setAspect = (a: Aspect) => setProject((p) => ({ ...p, aspect: a }));
  const setResolution = (r: Resolution) => setProject((p) => ({ ...p, resolution: r }));
  const setFps = (fps: 24 | 30 | 60) => setProject((p) => ({ ...p, fps }));

  // ---------- Scenes ----------
  const addScene = () => {
    const newScene = defaultScene(`Scene ${project.scenes.length + 1}`);
    setProject((p) => ({ ...p, scenes: [...p.scenes, newScene] }));
    setActiveSceneId(newScene.id);
    setActiveLayerId(null);
  };

  const duplicateScene = (id: string) => {
    setProject((p) => {
      const idx = p.scenes.findIndex((s) => s.id === id);
      if (idx < 0) return p;
      const source = p.scenes[idx]!;
      const clone: Scene = {
        ...source,
        id: uid("sc"),
        name: `${source.name} copy`,
        layers: source.layers.map((l) => ({ ...l, id: uid(l.type) })),
      };
      const next = [...p.scenes];
      next.splice(idx + 1, 0, clone);
      return { ...p, scenes: next };
    });
  };

  const removeScene = (id: string) => {
    if (project.scenes.length <= 1) return;
    setProject((p) => ({ ...p, scenes: p.scenes.filter((s) => s.id !== id) }));
    if (activeSceneId === id) {
      const remaining = project.scenes.filter((s) => s.id !== id);
      setActiveSceneId(remaining[0]!.id);
    }
  };

  const moveScene = (id: string, dir: -1 | 1) => {
    setProject((p) => {
      const idx = p.scenes.findIndex((s) => s.id === id);
      const ni = idx + dir;
      if (idx < 0 || ni < 0 || ni >= p.scenes.length) return p;
      const next = [...p.scenes];
      [next[idx], next[ni]] = [next[ni]!, next[idx]!];
      return { ...p, scenes: next };
    });
  };

  const updateScene = <K extends keyof Scene>(id: string, key: K, value: Scene[K]) => {
    setProject((p) => ({
      ...p,
      scenes: p.scenes.map((s) => (s.id === id ? { ...s, [key]: value } : s)),
    }));
  };

  // ---------- Layers ----------
  const addLayer = (type: Layer["type"]) => {
    let newLayer: Layer;
    if (type === "text") newLayer = defaultTextLayer();
    else if (type === "shape") newLayer = defaultShapeLayer();
    else {
      fileRef.current?.click();
      return;
    }
    setProject((p) => ({
      ...p,
      scenes: p.scenes.map((s) =>
        s.id === activeSceneId ? { ...s, layers: [...s.layers, newLayer] } : s,
      ),
    }));
    setActiveLayerId(newLayer.id);
  };

  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const src = typeof reader.result === "string" ? reader.result : "";
      if (!src) return;
      const layer = defaultImageLayer(src, file.name.replace(/\.[^.]+$/, ""));
      setProject((p) => ({
        ...p,
        scenes: p.scenes.map((s) =>
          s.id === activeSceneId ? { ...s, layers: [...s.layers, layer] } : s,
        ),
      }));
      setActiveLayerId(layer.id);
    };
    reader.readAsDataURL(file);
  };

  const removeLayer = (id: string) => {
    setProject((p) => ({
      ...p,
      scenes: p.scenes.map((s) =>
        s.id === activeSceneId
          ? { ...s, layers: s.layers.filter((l) => l.id !== id) }
          : s,
      ),
    }));
    if (activeLayerId === id) setActiveLayerId(null);
  };

  const moveLayer = (id: string, dir: -1 | 1) => {
    setProject((p) => ({
      ...p,
      scenes: p.scenes.map((s) => {
        if (s.id !== activeSceneId) return s;
        const idx = s.layers.findIndex((l) => l.id === id);
        const ni = idx + dir;
        if (idx < 0 || ni < 0 || ni >= s.layers.length) return s;
        const next = [...s.layers];
        [next[idx], next[ni]] = [next[ni]!, next[idx]!];
        return { ...s, layers: next };
      }),
    }));
  };

  const updateLayer = <K extends keyof Layer>(id: string, key: K, value: Layer[K]) => {
    setProject((p) => ({
      ...p,
      scenes: p.scenes.map((s) =>
        s.id === activeSceneId
          ? {
              ...s,
              layers: s.layers.map((l) =>
                l.id === id ? ({ ...l, [key]: value } as Layer) : l,
              ),
            }
          : s,
      ),
    }));
  };

  // ---------- Export MP4 ----------
  const exportMp4 = useCallback(async () => {
    setStatus({ kind: "working", message: "Rendering MP4 on the server…" });
    try {
      const res = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(project),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Render failed (HTTP ${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sn-studio-${Date.now()}.mp4`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatus({
        kind: "success",
        message: `Exported (${Math.round(blob.size / 1024)} KB). Download started.`,
      });
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof Error ? err.message : "Render failed",
      });
    }
  }, [project]);

  // ---------- Save / Load ----------
  const saveProject = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sn-studio-project-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const loadProject = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        setProject(parsed);
        setActiveSceneId(parsed.scenes[0]?.id ?? "");
        setActiveLayerId(null);
      } catch (err) {
        setStatus({ kind: "error", message: "Invalid project JSON" });
      }
    };
    reader.readAsText(file);
  };

  // ---------- Derived ----------
  const aspectStyle = useMemo(
    () => ({ ["--aspect-ratio" as string]: `${width} / ${height}` }),
    [width, height],
  );

  return (
    <main className={styles.shell}>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleImageUpload(f);
          e.currentTarget.value = "";
        }}
      />

      {/* Top bar */}
      <div className={styles.topbar}>
        <div className={styles.ideaWrap}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label className={styles.ideaLabel} htmlFor="idea">
              SN Studio · Idea
            </label>
            <a
              href="/"
              style={{
                fontSize: 11,
                color: "#64748b",
                textDecoration: "none",
                fontWeight: 700,
                letterSpacing: 2,
                textTransform: "uppercase",
              }}
            >
              ← Simple editor
            </a>
          </div>
          <div className={styles.ideaRow}>
            <textarea
              id="idea"
              className={styles.ideaInput}
              placeholder="Tuliskan ide video kamu (mis. 'promo pembukaan cafe santai warna hangat')"
              value={project.idea}
              onChange={(e) => setIdea(e.target.value)}
            />
            <div className={styles.templateChips}>
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`${styles.chip} ${project.templateId === t.id ? styles.chipActive : ""}`}
                  onClick={() => applyTemplate(t.id)}
                  title={t.description}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.exportGroup}>
          <select
            className={styles.selectSm}
            value={project.aspect}
            onChange={(e) => setAspect(e.target.value as Aspect)}
            aria-label="Aspect ratio"
          >
            {ASPECT_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <select
            className={styles.selectSm}
            value={project.resolution}
            onChange={(e) => setResolution(e.target.value as Resolution)}
            aria-label="Resolution"
          >
            {RESOLUTION_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <select
            className={styles.selectSm}
            value={project.fps}
            onChange={(e) => setFps(Number(e.target.value) as 24 | 30 | 60)}
            aria-label="FPS"
          >
            {FPS_OPTIONS.map((f) => <option key={f} value={f}>{f} fps</option>)}
          </select>
          <button className={styles.ioBtn} onClick={saveProject} type="button">Save .json</button>
          <LoadProjectButton onFile={loadProject} />
          <button
            className={styles.exportBtn}
            onClick={exportMp4}
            disabled={status.kind === "working"}
            type="button"
          >
            {status.kind === "working" ? "Rendering…" : "Export MP4"}
          </button>
        </div>
      </div>

      {/* Body: three panels */}
      <div className={styles.body}>
        {/* LEFT: Scenes + Layers */}
        <aside className={styles.panel}>
          <div className={styles.panelSection}>
            <div className={styles.headerBar}>
              <span>Scenes</span>
              <span>{project.scenes.length}</span>
            </div>
            <div className={styles.itemList}>
              {project.scenes.map((s, i) => (
                <div
                  key={s.id}
                  className={`${styles.item} ${s.id === activeSceneId ? styles.itemActive : ""}`}
                  onClick={() => {
                    setActiveSceneId(s.id);
                    setActiveLayerId(null);
                  }}
                >
                  <span className={styles.itemIcon}>{i + 1}</span>
                  <span>{s.name}</span>
                  <span className={styles.itemActions}>
                    <button type="button" className={styles.iconBtn} onClick={(e) => { e.stopPropagation(); moveScene(s.id, -1); }} title="Move up">↑</button>
                    <button type="button" className={styles.iconBtn} onClick={(e) => { e.stopPropagation(); moveScene(s.id, 1); }} title="Move down">↓</button>
                    <button type="button" className={styles.iconBtn} onClick={(e) => { e.stopPropagation(); duplicateScene(s.id); }} title="Duplicate">⎘</button>
                    <button type="button" className={styles.iconBtn} onClick={(e) => { e.stopPropagation(); removeScene(s.id); }} title="Delete">✕</button>
                  </span>
                </div>
              ))}
            </div>
            <button type="button" className={styles.addBtn} onClick={addScene}>+ Add scene</button>
          </div>

          <div className={styles.panelSection}>
            <div className={styles.headerBar}>
              <span>Layers · {activeScene.name}</span>
              <span>{activeScene.layers.length}</span>
            </div>
            <div className={styles.itemList}>
              {activeScene.layers.length === 0 && (
                <div className={styles.muted}>No layers. Add one below.</div>
              )}
              {activeScene.layers.map((l) => (
                <div
                  key={l.id}
                  className={`${styles.item} ${l.id === activeLayerId ? styles.itemActive : ""}`}
                  onClick={() => setActiveLayerId(l.id)}
                >
                  <span className={styles.itemIcon}>{layerIcon(l)}</span>
                  <span>{l.name}</span>
                  <span className={styles.itemActions}>
                    <button type="button" className={styles.iconBtn} onClick={(e) => { e.stopPropagation(); moveLayer(l.id, -1); }} title="Move up">↑</button>
                    <button type="button" className={styles.iconBtn} onClick={(e) => { e.stopPropagation(); moveLayer(l.id, 1); }} title="Move down">↓</button>
                    <button type="button" className={styles.iconBtn} onClick={(e) => { e.stopPropagation(); removeLayer(l.id); }} title="Delete">✕</button>
                  </span>
                </div>
              ))}
            </div>
            <div className={styles.toolbar}>
              <button type="button" className={styles.addBtn} style={{ flex: 1, margin: 0 }} onClick={() => addLayer("text")}>+ Text</button>
              <button type="button" className={styles.addBtn} style={{ flex: 1, margin: 0 }} onClick={() => addLayer("shape")}>+ Shape</button>
              <button type="button" className={styles.addBtn} style={{ flex: 1, margin: 0 }} onClick={() => addLayer("image")}>+ Image</button>
            </div>
          </div>
        </aside>

        {/* CENTER: Preview */}
        <section className={styles.stage}>
          <div className={styles.playerWrap} style={aspectStyle}>
            <Player
              component={StudioComposition}
              inputProps={project}
              durationInFrames={durationInFrames}
              fps={project.fps}
              compositionWidth={width}
              compositionHeight={height}
              style={{ width: "100%", height: "100%" }}
              controls
              autoPlay
              loop
            />
          </div>
          <div className={styles.meta}>
            {width}×{height} · {project.fps}fps · {project.scenes.length} scene(s) ·{" "}
            {Math.round((durationInFrames / project.fps) * 10) / 10}s ({durationInFrames} frames)
          </div>
          <div className={`${styles.status} ${
            status.kind === "success" ? styles.statusSuccess
              : status.kind === "error" ? styles.statusError
              : status.kind === "working" ? styles.statusWorking
              : ""
          }`}>
            {status.message}
          </div>
        </section>

        {/* RIGHT: Properties */}
        <aside className={styles.panel}>
          {activeLayer ? (
            <LayerProps
              key={activeLayer.id}
              layer={activeLayer}
              onChange={(key, value) => updateLayer(activeLayer.id, key, value)}
            />
          ) : (
            <SceneProps
              key={activeScene.id}
              scene={activeScene}
              onChange={(key, value) => updateScene(activeScene.id, key, value)}
            />
          )}
        </aside>
      </div>
    </main>
  );
}

function LoadProjectButton({ onFile }: { onFile: (f: File) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="application/json"
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.currentTarget.value = "";
        }}
      />
      <button
        className={styles.ioBtn}
        type="button"
        onClick={() => ref.current?.click()}
      >
        Load .json
      </button>
    </>
  );
}

// =============== Scene properties panel ===============
function SceneProps({
  scene,
  onChange,
}: {
  scene: Scene;
  onChange: <K extends keyof Scene>(key: K, value: Scene[K]) => void;
}) {
  return (
    <div className={styles.propsPanel}>
      <h4>Scene properties</h4>
      <div className={styles.row}>
        <label>Name</label>
        <input
          type="text"
          value={scene.name}
          onChange={(e) => onChange("name", e.target.value)}
        />
      </div>
      <div className={styles.row}>
        <label>Duration (s)</label>
        <input
          type="number"
          step="0.1"
          min="0.5"
          max="60"
          value={scene.durationSeconds}
          onChange={(e) => onChange("durationSeconds", Math.max(0.5, Number(e.target.value) || 0.5))}
        />
      </div>
      <div className={styles.row}>
        <label>Background</label>
        <input
          type="color"
          value={scene.backgroundColor}
          onChange={(e) => onChange("backgroundColor", e.target.value)}
        />
      </div>
      <div className={styles.row}>
        <label>Transition in</label>
        <select
          value={scene.transitionIn}
          onChange={(e) => onChange("transitionIn", e.target.value as Transition)}
        >
          {TRANSITION_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      {scene.transitionIn !== "none" && (
        <SliderRow
          label="Transition (f)"
          min={1}
          max={60}
          step={1}
          value={scene.transitionDurationFrames}
          onChange={(v) => onChange("transitionDurationFrames", v)}
        />
      )}
      <div className={styles.divider} />
      <p className={styles.muted}>
        Tip: click a layer in the left panel to edit its properties.
      </p>
    </div>
  );
}

// =============== Layer properties panel ===============
function LayerProps({
  layer,
  onChange,
}: {
  layer: Layer;
  onChange: <K extends keyof Layer>(key: K, value: Layer[K]) => void;
}) {
  return (
    <div className={styles.propsPanel}>
      <h4>{layer.type === "text" ? "Text" : layer.type === "shape" ? "Shape" : "Image"} layer</h4>
      <div className={styles.row}>
        <label>Name</label>
        <input type="text" value={layer.name}
          onChange={(e) => onChange("name", e.target.value)} />
      </div>

      {layer.type === "text" && (
        <TextLayerFields layer={layer} onChange={onChange as any} />
      )}
      {layer.type === "shape" && (
        <ShapeLayerFields layer={layer} onChange={onChange as any} />
      )}
      {layer.type === "image" && (
        <ImageLayerFields layer={layer} onChange={onChange as any} />
      )}

      <div className={styles.divider} />
      <h4>Position & size</h4>
      <div className={styles.row2}>
        <label>
          <span className={styles.rowLabel}>X (%)</span>
          <input type="number" step="0.5" value={layer.x}
            onChange={(e) => onChange("x", Number(e.target.value))} className={styles.input} />
        </label>
        <label>
          <span className={styles.rowLabel}>Y (%)</span>
          <input type="number" step="0.5" value={layer.y}
            onChange={(e) => onChange("y", Number(e.target.value))} className={styles.input} />
        </label>
        <label>
          <span className={styles.rowLabel}>W (%)</span>
          <input type="number" step="0.5" value={layer.width}
            onChange={(e) => onChange("width", Number(e.target.value))} className={styles.input} />
        </label>
        <label>
          <span className={styles.rowLabel}>H (%)</span>
          <input type="number" step="0.5" value={layer.height}
            onChange={(e) => onChange("height", Number(e.target.value))} className={styles.input} />
        </label>
      </div>
      <SliderRow label="Rotation" min={-180} max={180} step={1} value={layer.rotation}
        onChange={(v) => onChange("rotation", v)} />
      <SliderRow label="Opacity" min={0} max={1} step={0.01} value={layer.opacity}
        onChange={(v) => onChange("opacity", v)} />

      <div className={styles.divider} />
      <h4>Animation in</h4>
      <div className={styles.row}>
        <label>Preset</label>
        <select value={layer.animationIn}
          onChange={(e) => onChange("animationIn", e.target.value as Animation)}>
          {ANIMATION_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>
      <SliderRow label="Delay (f)" min={0} max={300} step={1}
        value={layer.animationInDelayFrames}
        onChange={(v) => onChange("animationInDelayFrames", v)} />
      <SliderRow label="Duration (f)" min={1} max={120} step={1}
        value={layer.animationInDurationFrames}
        onChange={(v) => onChange("animationInDurationFrames", v)} />
    </div>
  );
}

function TextLayerFields({
  layer,
  onChange,
}: {
  layer: TextLayer;
  onChange: <K extends keyof TextLayer>(key: K, value: TextLayer[K]) => void;
}) {
  return (
    <>
      <div className={styles.row}>
        <label>Text</label>
        <textarea rows={2} value={layer.text}
          onChange={(e) => onChange("text", e.target.value)} />
      </div>
      <div className={styles.row}>
        <label>Font</label>
        <select value={layer.fontFamily}
          onChange={(e) => onChange("fontFamily", e.target.value as FontFamily)}>
          {FONT_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
        </select>
      </div>
      <div className={styles.row}>
        <label>Weight</label>
        <select value={String(layer.fontWeight)}
          onChange={(e) => onChange("fontWeight", Number(e.target.value))}>
          {[300, 400, 500, 600, 700, 800, 900].map((w) => <option key={w} value={w}>{w}</option>)}
        </select>
      </div>
      <SliderRow label="Size (px)" min={12} max={400} step={2}
        value={layer.fontSize} onChange={(v) => onChange("fontSize", v)} />
      <div className={styles.row}>
        <label>Color</label>
        <input type="color" value={layer.color}
          onChange={(e) => onChange("color", e.target.value)} />
      </div>
      <div className={styles.row}>
        <label>Align</label>
        <div className={styles.btnGroup}>
          {(["left", "center", "right"] as const).map((a) => (
            <button key={a} type="button" aria-pressed={layer.textAlign === a}
              onClick={() => onChange("textAlign", a)}>{a}</button>
          ))}
        </div>
      </div>
      <SliderRow label="Line height" min={0.7} max={3} step={0.05}
        value={layer.lineHeight} onChange={(v) => onChange("lineHeight", v)} />
      <SliderRow label="Tracking" min={-5} max={20} step={0.5}
        value={layer.letterSpacing} onChange={(v) => onChange("letterSpacing", v)} />
    </>
  );
}

function ShapeLayerFields({
  layer,
  onChange,
}: {
  layer: ShapeLayer;
  onChange: <K extends keyof ShapeLayer>(key: K, value: ShapeLayer[K]) => void;
}) {
  return (
    <>
      <div className={styles.row}>
        <label>Shape</label>
        <div className={styles.btnGroup}>
          {SHAPE_OPTIONS.map((s) => (
            <button key={s} type="button" aria-pressed={layer.shape === s}
              onClick={() => onChange("shape", s)}>{s}</button>
          ))}
        </div>
      </div>
      <div className={styles.row}>
        <label>Fill</label>
        <input type="color" value={layer.fill}
          onChange={(e) => onChange("fill", e.target.value)} />
      </div>
      {layer.shape === "rect" && (
        <SliderRow label="Radius" min={0} max={100} step={1}
          value={layer.borderRadius} onChange={(v) => onChange("borderRadius", v)} />
      )}
      <SliderRow label="Border W" min={0} max={40} step={1}
        value={layer.borderWidth} onChange={(v) => onChange("borderWidth", v)} />
      {layer.borderWidth > 0 && (
        <div className={styles.row}>
          <label>Border col</label>
          <input type="color" value={layer.borderColor}
            onChange={(e) => onChange("borderColor", e.target.value)} />
        </div>
      )}
    </>
  );
}

function ImageLayerFields({
  layer,
  onChange,
}: {
  layer: ImageLayer;
  onChange: <K extends keyof ImageLayer>(key: K, value: ImageLayer[K]) => void;
}) {
  return (
    <>
      <div className={styles.row}>
        <label>Fit</label>
        <div className={styles.btnGroup}>
          {(["contain", "cover"] as const).map((f) => (
            <button key={f} type="button" aria-pressed={layer.objectFit === f}
              onClick={() => onChange("objectFit", f)}>{f}</button>
          ))}
        </div>
      </div>
      <SliderRow label="Radius" min={0} max={100} step={1}
        value={layer.borderRadius} onChange={(v) => onChange("borderRadius", v)} />
      <p className={styles.muted}>
        Tip: to replace the image, delete this layer and click “+ Image” in the left panel.
      </p>
    </>
  );
}

function SliderRow({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className={styles.sliderRow}>
      <label className={styles.rowLabel}>{label}</label>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className={styles.sliderValue}>
        {Number.isInteger(step) ? value : Math.round(value * 100) / 100}
      </span>
    </div>
  );
}

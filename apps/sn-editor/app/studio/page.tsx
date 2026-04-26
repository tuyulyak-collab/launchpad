"use client";

import { Player } from "@remotion/player";
import { useCallback, useMemo, useRef, useState } from "react";
import { StudioComposition } from "../../remotion/studio/StudioComposition";
import {
  ASPECT_OPTIONS,
  DEFAULT_THEME,
  FONT_OPTIONS,
  FPS_OPTIONS,
  RESOLUTION_OPTIONS,
  TEMPLATES,
  THEME_PRESETS,
  animationSchema,
  colorRoleSchema,
  dimensionsFor,
  totalDurationFrames,
  type Animation,
  type Aspect,
  type ColorRole,
  type FontFamily,
  type ImageLayer,
  type Layer,
  type Resolution,
  type Scene,
  type ShapeLayer,
  type StudioProject,
  type TextLayer,
  type Theme,
  type Transition,
} from "../../remotion/studio/schema";
import styles from "./studio.module.css";

type Status = {
  kind: "idle" | "working" | "success" | "error";
  message: string;
  progress?: number; // 0-1 while working
};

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

  const setThemeSlot = (slot: keyof Theme, value: string) =>
    setProject((p) => ({
      ...p,
      theme: { ...(p.theme ?? DEFAULT_THEME), [slot]: value },
    }));

  const applyThemePreset = (id: string) => {
    const preset = THEME_PRESETS.find((t) => t.id === id);
    if (!preset) return;
    setProject((p) => ({ ...p, theme: { ...preset.theme } }));
  };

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
    setStatus({
      kind: "working",
      message: "Queueing render…",
      progress: 0,
    });
    try {
      const createRes = await fetch("/api/render-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(project),
      });
      if (!createRes.ok) {
        const text = await createRes.text();
        throw new Error(text || `Render failed (HTTP ${createRes.status})`);
      }
      const { jobId } = (await createRes.json()) as { jobId: string };

      // poll status
      while (true) {
        await new Promise((r) => setTimeout(r, 500));
        const stRes = await fetch(`/api/render-jobs/${jobId}`, {
          cache: "no-store",
        });
        if (!stRes.ok) {
          throw new Error(`Lost job ${jobId} (HTTP ${stRes.status})`);
        }
        const st = (await stRes.json()) as {
          status: "queued" | "rendering" | "done" | "error";
          progress: number;
          error?: string;
        };
        if (st.status === "error") {
          throw new Error(st.error || "Render failed on server");
        }
        setStatus({
          kind: "working",
          message:
            st.status === "queued"
              ? "Queued…"
              : `Rendering frames… ${Math.round(st.progress * 100)}%`,
          progress: st.progress,
        });
        if (st.status === "done") break;
      }

      // download file
      const fileRes = await fetch(`/api/render-jobs/${jobId}/file`);
      if (!fileRes.ok) {
        throw new Error(`Download failed (HTTP ${fileRes.status})`);
      }
      const blob = await fileRes.blob();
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
          <ThemeRow
            theme={project.theme ?? DEFAULT_THEME}
            onSlotChange={setThemeSlot}
            onPreset={applyThemePreset}
          />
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
            {status.kind === "working"
              ? `Rendering ${Math.round((status.progress ?? 0) * 100)}%`
              : "Export MP4"}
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
            {status.kind === "working" && (
              <div className={styles.progressWrap} aria-label="Render progress">
                <div
                  className={styles.progressFill}
                  style={{
                    width: `${Math.round((status.progress ?? 0) * 100)}%`,
                  }}
                />
              </div>
            )}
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
      <ColorRoleRow
        label="Color"
        role={layer.colorRole}
        custom={layer.color}
        onRoleChange={(r) => onChange("colorRole", r)}
        onCustomChange={(c) => onChange("color", c)}
      />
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
      <ColorRoleRow
        label="Fill"
        role={layer.fillRole}
        custom={layer.fill}
        onRoleChange={(r) => onChange("fillRole", r)}
        onCustomChange={(c) => onChange("fill", c)}
      />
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

// ---------- Theme picker ----------

const THEME_SLOTS: Array<{ key: keyof Theme; label: string }> = [
  { key: "primary", label: "Primary" },
  { key: "secondary", label: "Secondary" },
  { key: "accent", label: "Accent" },
  { key: "text", label: "Text" },
  { key: "background", label: "Background" },
];

function ThemeRow({
  theme,
  onSlotChange,
  onPreset,
}: {
  theme: Theme;
  onSlotChange: (slot: keyof Theme, value: string) => void;
  onPreset: (id: string) => void;
}) {
  return (
    <div className={styles.themeRow}>
      <span className={styles.themeLabel}>Theme</span>
      <div className={styles.themeSwatches}>
        {THEME_SLOTS.map((s) => (
          <label key={s.key} className={styles.themeSwatch} title={s.label}>
            <input
              type="color"
              value={theme[s.key]}
              onChange={(e) => onSlotChange(s.key, e.target.value)}
            />
            <span
              className={styles.themeSwatchDot}
              style={{ backgroundColor: theme[s.key] }}
            />
            <span className={styles.themeSwatchLabel}>{s.label}</span>
          </label>
        ))}
      </div>
      <div className={styles.themePresets}>
        {THEME_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={styles.themePresetChip}
            onClick={() => onPreset(p.id)}
            title={p.label}
          >
            <span
              className={styles.themePresetDots}
              style={{
                background: `linear-gradient(90deg, ${p.theme.primary}, ${p.theme.secondary}, ${p.theme.accent})`,
              }}
            />
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------- Color role picker for layers ----------

const COLOR_ROLE_OPTIONS: ColorRole[] = colorRoleSchema._def.innerType.options;

function ColorRoleRow({
  label,
  role,
  custom,
  onRoleChange,
  onCustomChange,
}: {
  label: string;
  role: ColorRole | undefined;
  custom: string;
  onRoleChange: (r: ColorRole) => void;
  onCustomChange: (c: string) => void;
}) {
  const activeRole: ColorRole = role ?? "custom";
  return (
    <div className={styles.row}>
      <label>{label}</label>
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <select
          value={activeRole}
          onChange={(e) => onRoleChange(e.target.value as ColorRole)}
          style={{ flex: 1 }}
        >
          {COLOR_ROLE_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {r === "custom" ? "Custom" : `Theme · ${r}`}
            </option>
          ))}
        </select>
        <input
          type="color"
          value={custom}
          onChange={(e) => onCustomChange(e.target.value)}
          disabled={activeRole !== "custom"}
          style={{ opacity: activeRole === "custom" ? 1 : 0.4 }}
          title={
            activeRole === "custom"
              ? "Custom color"
              : "Switch to Custom to edit this color"
          }
        />
      </div>
    </div>
  );
}

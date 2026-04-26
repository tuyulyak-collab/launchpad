"use client";

import { Player } from "@remotion/player";
import { useCallback, useMemo, useState } from "react";
import { SnComposition } from "../remotion/SnComposition";
import {
  DEFAULT_PROPS,
  FPS,
  aspectSchema,
  dimensionsFor,
  type Aspect,
  type SnProps,
} from "../remotion/schema";
import styles from "./editor.module.css";

type Status = {
  kind: "idle" | "working" | "success" | "error";
  message: string;
};

export default function EditorPage() {
  const [props, setProps] = useState<SnProps>(DEFAULT_PROPS);
  const [status, setStatus] = useState<Status>({ kind: "idle", message: "" });

  const { width, height } = useMemo(() => dimensionsFor(props.aspect), [props.aspect]);
  const durationInFrames = Math.max(
    30,
    Math.round(props.durationSeconds * FPS),
  );

  const update = useCallback(
    <K extends keyof SnProps>(key: K, value: SnProps[K]) => {
      setProps((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const updateFeature = useCallback((idx: 0 | 1 | 2, value: string) => {
    setProps((prev) => {
      const next = [...prev.features] as [string, string, string];
      next[idx] = value;
      return { ...prev, features: next };
    });
  }, []);

  const exportMp4 = useCallback(async () => {
    setStatus({ kind: "working", message: "Rendering MP4 on the server…" });
    try {
      const res = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(props),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Render failed (HTTP ${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sn-video-${Date.now()}.mp4`;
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
  }, [props]);

  const aspectStyle = useMemo(
    () => ({ ["--aspect-ratio" as string]: `${width} / ${height}` }),
    [width, height],
  );

  return (
    <main className={styles.shell}>
      {/* Left sidebar: content */}
      <aside className={styles.sidebar}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <h2 className={styles.title} style={{ margin: 0 }}>Content</h2>
          <a
            href="/studio"
            style={{
              fontSize: 12,
              color: "#38bdf8",
              textDecoration: "none",
              fontWeight: 700,
              letterSpacing: 1,
            }}
          >
            Open SN Studio →
          </a>
        </div>
        <div className={styles.field}>
          <label htmlFor="title">Title</label>
          <input
            id="title"
            type="text"
            value={props.title}
            onChange={(e) => update("title", e.target.value)}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="subtitle">Subtitle</label>
          <textarea
            id="subtitle"
            rows={2}
            value={props.subtitle}
            onChange={(e) => update("subtitle", e.target.value)}
          />
        </div>
        {([0, 1, 2] as const).map((i) => (
          <div className={styles.field} key={i}>
            <label htmlFor={`feature${i}`}>Feature {i + 1}</label>
            <input
              id={`feature${i}`}
              type="text"
              value={props.features[i]}
              onChange={(e) => updateFeature(i, e.target.value)}
            />
          </div>
        ))}
        <div className={styles.field}>
          <label htmlFor="cta">Call to action</label>
          <input
            id="cta"
            type="text"
            value={props.cta}
            onChange={(e) => update("cta", e.target.value)}
          />
        </div>
      </aside>

      {/* Center: preview */}
      <section className={styles.stage}>
        <div className={styles.playerWrap} style={aspectStyle}>
          <Player
            component={SnComposition}
            inputProps={props}
            durationInFrames={durationInFrames}
            fps={FPS}
            compositionWidth={width}
            compositionHeight={height}
            style={{ width: "100%", height: "100%" }}
            controls
            autoPlay
            loop
          />
        </div>
        <div className={styles.meta}>
          {width}×{height} · {FPS}fps · {props.durationSeconds}s ({durationInFrames} frames)
        </div>
      </section>

      {/* Right sidebar: style + output + export */}
      <aside className={styles.sidebar}>
        <h2 className={styles.title}>Style & output</h2>

        <div className={styles.field}>
          <label>Aspect ratio</label>
          <div className={styles.aspectRow}>
            {aspectSchema.options.map((opt) => (
              <button
                key={opt}
                type="button"
                aria-pressed={props.aspect === opt}
                onClick={() => update("aspect", opt as Aspect)}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="duration">Duration (seconds)</label>
          <input
            id="duration"
            type="number"
            min={1}
            max={60}
            value={props.durationSeconds}
            onChange={(e) =>
              update(
                "durationSeconds",
                Math.max(1, Math.min(60, Number(e.target.value) || 1)),
              )
            }
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="bg">Background</label>
          <input
            id="bg"
            type="color"
            value={props.backgroundColor}
            onChange={(e) => update("backgroundColor", e.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="accent">Accent</label>
          <input
            id="accent"
            type="color"
            value={props.accentColor}
            onChange={(e) => update("accentColor", e.target.value)}
          />
        </div>

        <button
          type="button"
          className={styles.exportBtn}
          onClick={exportMp4}
          disabled={status.kind === "working"}
        >
          {status.kind === "working" ? "Rendering…" : "Export MP4"}
        </button>
        <div
          className={[
            styles.status,
            status.kind === "error" ? styles.error : "",
            status.kind === "success" ? styles.success : "",
          ]
            .filter(Boolean)
            .join(" ")}
          role="status"
        >
          {status.message}
        </div>
      </aside>
    </main>
  );
}

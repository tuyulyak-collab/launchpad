import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import {
  snPropsSchema,
  FPS as SIMPLE_FPS,
  dimensionsFor,
} from "../../../remotion/schema";
import {
  studioProjectSchema,
  dimensionsFor as studioDimensions,
  totalDurationFrames,
} from "../../../remotion/studio/schema";

export type JobStatus = "queued" | "rendering" | "done" | "error";

export type JobState = {
  jobId: string;
  status: JobStatus;
  progress: number; // 0-1
  error?: string;
  filePath?: string;
  createdAt: number;
  updatedAt: number;
  durationInFrames?: number;
  width?: number;
  height?: number;
  fps?: number;
};

const g = globalThis as typeof globalThis & {
  __snRenderJobs?: Map<string, JobState>;
  __snRenderBundle?: string | null;
};

if (!g.__snRenderJobs) g.__snRenderJobs = new Map<string, JobState>();
const jobs = g.__snRenderJobs;

async function getBundle(): Promise<string> {
  if (g.__snRenderBundle && fs.existsSync(g.__snRenderBundle)) {
    return g.__snRenderBundle;
  }
  const entry = path.join(process.cwd(), "remotion", "index.ts");
  const out = await bundle({ entryPoint: entry });
  g.__snRenderBundle = out;
  return out;
}

function outDir() {
  const d = path.join(os.tmpdir(), "sn-editor-renders");
  fs.mkdirSync(d, { recursive: true });
  return d;
}

function cleanupOld() {
  const now = Date.now();
  const ttl = 30 * 60 * 1000; // 30 min
  for (const [k, v] of jobs) {
    if (now - v.updatedAt > ttl) {
      if (v.filePath) {
        fs.promises.unlink(v.filePath).catch(() => {});
      }
      jobs.delete(k);
    }
  }
}

export function getJob(jobId: string): JobState | undefined {
  return jobs.get(jobId);
}

export function createJob(rawInput: unknown): { jobId: string } {
  cleanupOld();
  const jobId = crypto.randomUUID();
  const now = Date.now();
  const state: JobState = {
    jobId,
    status: "queued",
    progress: 0,
    createdAt: now,
    updatedAt: now,
  };
  jobs.set(jobId, state);

  // fire-and-forget render; errors are captured into the job state
  runRender(state, rawInput).catch((err) => {
    state.status = "error";
    state.error = err instanceof Error ? err.message : String(err);
    state.updatedAt = Date.now();
  });

  return { jobId };
}

async function runRender(state: JobState, rawInput: unknown) {
  const asObj =
    rawInput && typeof rawInput === "object"
      ? (rawInput as Record<string, unknown>)
      : null;
  const mode: "studio" | "simple" =
    asObj && "scenes" in asObj ? "studio" : "simple";

  let compId: string;
  let width: number;
  let height: number;
  let fps: number;
  let durationInFrames: number;
  let inputProps: unknown;

  if (mode === "studio") {
    const parsed = studioProjectSchema.parse(rawInput);
    const size = studioDimensions(parsed.aspect, parsed.resolution);
    compId = "SnStudio";
    width = size.width;
    height = size.height;
    fps = parsed.fps;
    durationInFrames = totalDurationFrames(parsed);
    inputProps = parsed;
  } else {
    const parsed = snPropsSchema.parse(rawInput);
    const size = dimensionsFor(parsed.aspect);
    compId = "SnVideo";
    width = size.width;
    height = size.height;
    fps = SIMPLE_FPS;
    durationInFrames = Math.max(
      30,
      Math.round(parsed.durationSeconds * SIMPLE_FPS),
    );
    inputProps = parsed;
  }

  state.width = width;
  state.height = height;
  state.fps = fps;
  state.durationInFrames = durationInFrames;
  state.status = "rendering";
  state.updatedAt = Date.now();

  const serveUrl = await getBundle();
  const outPath = path.join(outDir(), `${state.jobId}.mp4`);

  const composition = await selectComposition({
    serveUrl,
    id: compId,
    inputProps: inputProps as Record<string, unknown>,
  });

  await renderMedia({
    composition: {
      ...composition,
      width,
      height,
      fps,
      durationInFrames,
    },
    serveUrl,
    codec: "h264",
    outputLocation: outPath,
    inputProps: inputProps as Record<string, unknown>,
    onProgress: ({ progress }) => {
      state.progress = progress;
      state.updatedAt = Date.now();
    },
  });

  state.progress = 1;
  state.status = "done";
  state.filePath = outPath;
  state.updatedAt = Date.now();
}

export function removeJob(jobId: string) {
  const v = jobs.get(jobId);
  if (v?.filePath) {
    fs.promises.unlink(v.filePath).catch(() => {});
  }
  jobs.delete(jobId);
}

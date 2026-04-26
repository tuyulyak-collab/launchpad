import { NextResponse } from "next/server";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "path";
import fs from "fs";
import os from "os";
import crypto from "crypto";
import { snPropsSchema, FPS as SIMPLE_FPS, dimensionsFor } from "../../../remotion/schema";
import {
  studioProjectSchema,
  dimensionsFor as studioDimensions,
  totalDurationFrames,
} from "../../../remotion/studio/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

let cachedBundle: string | null = null;
let bundlingPromise: Promise<string> | null = null;

async function getBundle(): Promise<string> {
  if (cachedBundle && fs.existsSync(cachedBundle)) return cachedBundle;
  if (bundlingPromise) return bundlingPromise;
  bundlingPromise = (async () => {
    const entry = path.join(process.cwd(), "remotion", "index.ts");
    const out = await bundle({ entryPoint: entry });
    cachedBundle = out;
    return out;
  })();
  try {
    return await bundlingPromise;
  } finally {
    bundlingPromise = null;
  }
}

export async function POST(req: Request) {
  let json: unknown;
  try {
    json = await req.json();
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid JSON" },
      { status: 400 },
    );
  }

  const asObj = (json && typeof json === "object") ? (json as Record<string, unknown>) : null;
  const mode: "studio" | "simple" = asObj && "scenes" in asObj ? "studio" : "simple";

  try {
    const bundleLocation = await getBundle();
    const outDir = path.join(os.tmpdir(), "sn-editor-renders");
    fs.mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, `sn-${crypto.randomUUID()}.mp4`);

    let compId: string;
    let width: number;
    let height: number;
    let fps: number;
    let durationInFrames: number;
    let inputProps: unknown;

    if (mode === "studio") {
      const parsed = studioProjectSchema.parse(json);
      const size = studioDimensions(parsed.aspect, parsed.resolution);
      compId = "SnStudio";
      width = size.width;
      height = size.height;
      fps = parsed.fps;
      durationInFrames = totalDurationFrames(parsed);
      inputProps = parsed;
    } else {
      const parsed = snPropsSchema.parse(json);
      const size = dimensionsFor(parsed.aspect);
      compId = "SnVideo";
      width = size.width;
      height = size.height;
      fps = SIMPLE_FPS;
      durationInFrames = Math.max(30, Math.round(parsed.durationSeconds * SIMPLE_FPS));
      inputProps = parsed;
    }

    const composition = await selectComposition({
      serveUrl: bundleLocation,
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
      serveUrl: bundleLocation,
      codec: "h264",
      outputLocation: outPath,
      inputProps: inputProps as Record<string, unknown>,
    });

    const bytes = await fs.promises.readFile(outPath);
    fs.promises.unlink(outPath).catch(() => {});

    const body = new Uint8Array(bytes);
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": String(bytes.length),
        "Content-Disposition": `attachment; filename="sn-video.mp4"`,
      },
    });
  } catch (err) {
    console.error("sn-editor render error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Render failed" },
      { status: 500 },
    );
  }
}

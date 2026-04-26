import { NextResponse } from "next/server";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "path";
import fs from "fs";
import os from "os";
import crypto from "crypto";
import { snPropsSchema, FPS, dimensionsFor } from "../../../remotion/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
  let parsed;
  try {
    const json = await req.json();
    parsed = snPropsSchema.parse(json);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid props" },
      { status: 400 },
    );
  }

  const { width, height } = dimensionsFor(parsed.aspect);
  const durationInFrames = Math.max(30, Math.round(parsed.durationSeconds * FPS));

  try {
    const bundleLocation = await getBundle();
    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: "SnVideo",
      inputProps: parsed,
    });

    const outDir = path.join(os.tmpdir(), "sn-editor-renders");
    fs.mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, `sn-${crypto.randomUUID()}.mp4`);

    await renderMedia({
      composition: {
        ...composition,
        width,
        height,
        fps: FPS,
        durationInFrames,
      },
      serveUrl: bundleLocation,
      codec: "h264",
      outputLocation: outPath,
      inputProps: parsed,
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

#!/usr/bin/env tsx
/**
 * SN Video Generator — tiny HTTP server that serves a beginner-friendly
 * web form and scaffolds new Remotion video projects on submit.
 *
 * No extra dependencies: uses plain Node `http`.
 */
import * as fs from "fs";
import * as http from "http";
import * as path from "path";
import {
  SnContent,
  SnVideoInput,
  VideoAspect,
  scaffoldSnVideo,
} from "../../scripts/lib/scaffold-sn";
import { toKebabCase } from "../../scripts/lib/scaffold";

const PORT = Number(process.env.PORT) || 4010;
const PUBLIC_DIR = path.join(__dirname, "public");

const ASPECTS: readonly VideoAspect[] = ["16:9", "9:16", "1:1"] as const;

function send(
  res: http.ServerResponse,
  status: number,
  body: string | Buffer,
  contentType = "text/plain; charset=utf-8"
): void {
  res.writeHead(status, { "Content-Type": contentType });
  res.end(body);
}

function sendJson(res: http.ServerResponse, status: number, body: unknown): void {
  send(res, status, JSON.stringify(body), "application/json; charset=utf-8");
}

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = "";
    req.setEncoding("utf-8");
    req.on("data", (chunk: string) => {
      body += chunk;
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

interface RawPayload {
  projectName?: unknown;
  aspect?: unknown;
  title?: unknown;
  subtitle?: unknown;
  feature1?: unknown;
  feature2?: unknown;
  feature3?: unknown;
  cta?: unknown;
  duration?: unknown;
}

function asString(v: unknown, field: string): string {
  if (typeof v !== "string") {
    throw new Error(`"${field}" must be a string`);
  }
  const trimmed = v.trim();
  if (!trimmed) throw new Error(`"${field}" is required`);
  return trimmed;
}

function parsePayload(raw: RawPayload): SnVideoInput {
  const projectName = asString(raw.projectName, "projectName");
  if (!toKebabCase(projectName)) {
    throw new Error("projectName must contain letters or numbers");
  }

  const aspect = asString(raw.aspect, "aspect") as VideoAspect;
  if (!ASPECTS.includes(aspect)) {
    throw new Error(`aspect must be one of ${ASPECTS.join(", ")}`);
  }

  const title = asString(raw.title, "title");
  const subtitle = asString(raw.subtitle, "subtitle");
  const feature1 = asString(raw.feature1, "feature1");
  const feature2 = asString(raw.feature2, "feature2");
  const feature3 = asString(raw.feature3, "feature3");
  const cta = asString(raw.cta, "cta");

  const durationNum = Number(raw.duration);
  if (!Number.isFinite(durationNum) || durationNum < 1 || durationNum > 60) {
    throw new Error("duration must be a number between 1 and 60 seconds");
  }

  const content: SnContent = {
    title,
    subtitle,
    features: [feature1, feature2, feature3],
    cta,
    durationSeconds: durationNum,
  };

  return { projectName, aspect, content };
}

function serveStatic(res: http.ServerResponse, relativePath: string): boolean {
  const safeRel = relativePath.replace(/^\/+/, "");
  const filePath = path.resolve(PUBLIC_DIR, safeRel);
  if (!filePath.startsWith(PUBLIC_DIR)) return false;
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return false;

  const ext = path.extname(filePath).toLowerCase();
  const mime =
    ext === ".html"
      ? "text/html; charset=utf-8"
      : ext === ".css"
        ? "text/css; charset=utf-8"
        : ext === ".js"
          ? "application/javascript; charset=utf-8"
          : ext === ".svg"
            ? "image/svg+xml"
            : "application/octet-stream";
  send(res, 200, fs.readFileSync(filePath), mime);
  return true;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host}`);
    const method = req.method || "GET";

    if (method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
      serveStatic(res, "index.html");
      return;
    }
    if (method === "GET" && url.pathname.startsWith("/static/")) {
      if (serveStatic(res, url.pathname.replace(/^\/static\//, ""))) return;
      send(res, 404, "Not found");
      return;
    }

    if (method === "POST" && url.pathname === "/api/create-video") {
      const bodyText = await readBody(req);
      let raw: RawPayload;
      try {
        raw = JSON.parse(bodyText) as RawPayload;
      } catch {
        sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
        return;
      }

      let input: SnVideoInput;
      try {
        input = parsePayload(raw);
      } catch (err) {
        sendJson(res, 400, { ok: false, error: (err as Error).message });
        return;
      }

      try {
        const result = scaffoldSnVideo(input);
        sendJson(res, 200, {
          ok: true,
          project: {
            name: result.name,
            pascalName: result.pascalName,
            displayName: result.displayName,
            videoDir: path.relative(path.join(__dirname, "..", ".."), result.videoDir),
            width: result.width,
            height: result.height,
            fps: result.fps,
          },
          commands: {
            install: "pnpm install",
            preview: `pnpm remotion --filter=@launchpad/${result.pascalName}`,
            devServer: `pnpm dev --filter=@launchpad/${result.pascalName}`,
            render: `pnpm render --filter=@launchpad/${result.pascalName}`,
          },
        });
      } catch (err) {
        sendJson(res, 409, { ok: false, error: (err as Error).message });
      }
      return;
    }

    send(res, 404, "Not found");
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[sn-video-generator] unhandled error:", err);
    sendJson(res, 500, { ok: false, error: "Internal server error" });
  }
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(
    `\n🎬 SN Video Generator running at http://localhost:${PORT}\n` +
      `   Open that URL in your browser to create a new video project.\n`
  );
});

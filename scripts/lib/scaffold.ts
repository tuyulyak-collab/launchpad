/**
 * Shared scaffolding utilities for creating new video projects.
 *
 * Used by:
 *   - scripts/create-video.ts       (interactive CLI)
 *   - apps/sn-video-generator       (web UI)
 */
import * as fs from "fs";
import * as path from "path";

export interface VideoConfig {
  /** kebab-case identifier, e.g. "feature-launch" */
  name: string;
  /** Human-readable display name, e.g. "Feature Launch" */
  displayName: string;
  description: string;
  width: number;
  height: number;
  fps: number;
}

export function toKebabCase(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function toPascalCase(str: string): string {
  return str
    .split(/[-_\s]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join("");
}

export function copyDirectory(src: string, dest: string): void {
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * Walk `dir` recursively, processing any `*.template` files by replacing
 * template variables and renaming to drop the `.template` suffix.
 */
export function processTemplateFiles(dir: string, config: VideoConfig): void {
  const files = fs.readdirSync(dir, { withFileTypes: true });
  for (const file of files) {
    const fullPath = path.join(dir, file.name);
    if (file.isDirectory()) {
      processTemplateFiles(fullPath, config);
    } else if (file.name.endsWith(".template")) {
      const newPath = fullPath.replace(".template", "");
      let content = fs.readFileSync(fullPath, "utf-8");
      content = content
        .replace(/\{\{VIDEO_NAME\}\}/g, toPascalCase(config.name))
        .replace(/\{\{DISPLAY_NAME\}\}/g, config.displayName)
        .replace(/\{\{DESCRIPTION\}\}/g, config.description)
        .replace(/\{\{VIDEO_WIDTH\}\}/g, String(config.width))
        .replace(/\{\{VIDEO_HEIGHT\}\}/g, String(config.height))
        .replace(/\{\{VIDEO_FPS\}\}/g, String(config.fps));
      fs.writeFileSync(newPath, content);
      fs.unlinkSync(fullPath);
    }
  }
}

export const TEMPLATE_DIR = path.join(__dirname, "../../videos/_template");
export const VIDEOS_DIR = path.join(__dirname, "../../videos");

/**
 * Scaffold a new video project by copying the `_template` directory and
 * processing template variables. Returns the absolute path of the new project.
 * Throws if the target directory already exists.
 */
export function scaffoldVideoProject(config: VideoConfig): string {
  const videoDir = path.join(VIDEOS_DIR, config.name);
  if (fs.existsSync(videoDir)) {
    throw new Error(`Video "${config.name}" already exists at videos/${config.name}`);
  }
  copyDirectory(TEMPLATE_DIR, videoDir);
  processTemplateFiles(videoDir, config);
  return videoDir;
}

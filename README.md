<div align="center">
  <a href="https://cua.ai" target="_blank" rel="noopener noreferrer">
    <picture>
      <source media="(prefers-color-scheme: dark)" alt="Cua logo" width="150" srcset="img/logo_white.svg">
      <source media="(prefers-color-scheme: light)" alt="Cua logo" width="150" srcset="img/logo_black.svg">
      <img alt="Cua logo" width="500" src="img/logo_black.svg">
    </picture>
  </a>

  <br/>

  <a href="https://remotion.dev">
    <img src="https://img.shields.io/badge/Built%20with-Remotion-5851DB" alt="Built with Remotion">
  </a>
  <a href="https://github.com/trycua/launchpad/blob/main/LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-green.svg" alt="MIT License">
  </a>
</div>

<br/>

<div align="center">
  <video src="https://github.com/user-attachments/assets/78347b08-e36a-43ce-a781-31c114c333fd" width="600" autoplay loop muted playsinline>
    Your browser does not support the video tag.
  </video>
</div>

<br/>

A monorepo for creating product launch videos using **Remotion**, **Next.js**, and **TailwindCSS**. Built for teams who want to make videos with React instead of traditional video editors.

Works great with **Claude Code** + [Remotion Skills](https://github.com/remotion-dev/skills).

> [!NOTE]
> If you find this project useful, consider giving [Cua](https://github.com/trycua/cua) a star!

---

## Quick Start

```bash
# Install dependencies
pnpm install

# Create a new video project
pnpm create-video

# Open Remotion Studio
pnpm remotion

# Render video
pnpm render
```

---

## SN Video Generator (beginner-friendly web UI)

A simple web form that scaffolds a new Remotion video project for you — no
CLI prompts, no TypeScript. Point, click, render.

```bash
# 1. Install dependencies (once)
pnpm install

# 2. Start the SN Video Generator web UI
pnpm sn
```

Open <http://localhost:4010> in your browser. Fill in:

- **Project name** — folder name under `videos/` (e.g. `product-launch`)
- **Video size** — `16:9`, `9:16`, or `1:1`
- **Title**, **Subtitle**, **3 feature texts**, **CTA**
- **Duration** — total seconds (1–60, 30fps)

Click **Create Video**. The app copies `videos/_template/` to
`videos/<your-name>/`, wires your text into a single
`src/content.config.ts`, and generates an `IntroScene` that uses the shared
`FadeIn`, `SlideUp`, and `TextReveal` components.

After creation, the UI prints the exact commands to run. You can also run
them manually:

```bash
# Preview in Remotion Studio (interactive timeline)
pnpm remotion --filter=@launchpad/<YourProjectName>

# Preview with the Next.js player
pnpm dev --filter=@launchpad/<YourProjectName>

# Render to MP4 (outputs to videos/<your-name>/out/<YourProjectName>Full.mp4)
pnpm render --filter=@launchpad/<YourProjectName>
```

To change the video content later, edit
`videos/<your-name>/src/content.config.ts` — that single file controls the
title, subtitle, features, CTA, and duration.

> The web UI is the MVP called **SN Video Generator**. It does **not** add a
> database, login, or AI — it just translates a form into a Remotion project
> using the existing Launchpad template and shared components.

---

## SN Video Editor (visual editor with live preview)

A second, more powerful UI: sidebar settings on the left and right, a live
Remotion `<Player>` preview in the middle, and a one-click **Export MP4**
button that runs the Remotion renderer on the server.

```bash
# 1. Install dependencies (once)
pnpm install

# 2. Start the SN Video Editor
pnpm editor
```

Open <http://localhost:4020>. Change any input on either sidebar — the preview
updates instantly. Click **Export MP4** to render and download the video.

Unlike the SN Video Generator (which scaffolds a new `videos/<name>/` project
for each video), the editor keeps a single composition parameterized by props
and exports directly to MP4, no disk scaffolding required.

---

## SN Studio (layer editor for customizable videos)

A third UI that goes beyond the simple form/sidebar: a layer-based editor
where you build your video scene by scene, layer by layer. Open it at
<http://localhost:4020/studio> after running `pnpm editor`.

Features:

- **Idea panel** at the top — jot down the concept of the video in plain text,
  then pick a starter template (Promo, Tutorial, Quote, Announcement) to
  auto-fill scenes and animations.
- **Scenes list** — add / duplicate / reorder / delete scenes. Set per-scene
  background color, duration, and scene-in transition (`none`, `fade`).
- **Layers list** per scene — add **Text**, **Shape** (rect / circle / line),
  or **Image** layers. Reorder with ↑ / ↓, delete with ✕.
- **Properties panel** (right side) — for the selected layer, edit:
  - Position (X/Y) and size (W/H) as % of the composition
  - Rotation and opacity
  - Font family (8 Google Fonts), weight, size, color, alignment, line height,
    letter-spacing (text layers)
  - Fill, border radius, border width/color (shape layers)
  - Object fit and border radius (image layers)
  - Animation **in**: `fadeIn`, `slideUp`/`Down`/`Left`/`Right`, `scaleIn`,
    `blurIn`, `textReveal`, `springBounce`, plus per-layer delay & duration
    in frames
- **Export controls** in the top bar — pick **aspect** (`16:9` / `9:16` /
  `1:1`), **resolution** (`720p` / `1080p` / `4K`), and **FPS** (`24` / `30` /
  `60`). Click **Export MP4** to render and download via the same
  `/api/render` server route used by the simple editor.
- **Save .json / Load .json** — persist your entire project (idea + scenes +
  layers + settings) to a local file and reload it later.

SN Studio is intended as a code-free approximation of an After Effects-style
layered motion graphics editor. It does **not** implement a true keyframe
timeline, masks, or expressions — for those, drop back into Remotion
components directly.

---

## Project Structure

```
launchpad/
├── apps/
│   ├── sn-video-generator/ # Beginner-friendly web UI (pnpm sn)
│   └── sn-editor/          # Visual editor with live preview (pnpm editor)
├── packages/
│   ├── shared/             # Reusable components (FadeIn, SlideUp, TextReveal)
│   └── assets/             # Brand assets (colors, fonts, sounds)
├── videos/
│   ├── _template/          # Template for new videos
│   └── cuabench/           # Example video project
├── scripts/
│   ├── create-video.ts     # CLI to scaffold new videos
│   └── lib/scaffold.ts     # Shared scaffolding helpers
└── docs/                   # Documentation
```

---

## Packages

| Package             | Description                            |
| ------------------- | -------------------------------------- |
| `@launchpad/shared` | Reusable Remotion components and hooks |
| `@launchpad/assets` | Brand colors, fonts, and sound effects |

---

## Example Video

The `videos/cuabench/` directory contains a complete example showing:

- Word-by-word text animations
- Terminal and code editor scenes
- Counter animations with easing
- Video transitions
- Sound effects and background music

```bash
pnpm --filter @launchpad/cuabench remotion
```

---

## Using with Claude Code

Install Remotion skills for AI-assisted video development:

```bash
npx skills add remotion-dev/skills
```

Then describe what you want:

> "Create an intro scene with word-by-word text reveal, white text on dark background"

See [Claude Code Workflow](./docs/CLAUDE_CODE_WORKFLOW.md) for details.

---

## Commands

| Command             | Description                                  |
| ------------------- | -------------------------------------------- |
| `pnpm sn`           | Launch the SN Video Generator web UI         |
| `pnpm create-video` | Create a new video project (interactive CLI) |
| `pnpm remotion`     | Open Remotion Studio                         |
| `pnpm dev`          | Start Next.js preview                        |
| `pnpm render`       | Render video locally                         |
| `pnpm build`        | Build all packages                           |

---

## Resources

- [Getting Started](./docs/GETTING_STARTED.md)
- [Creating Videos](./docs/CREATING_VIDEOS.md)
- [Shared Components](./docs/SHARED_COMPONENTS.md)
- [Remotion Documentation](https://remotion.dev/docs)

---

## Contributing

Contributions are welcome! Please see our contributing guidelines.

---

## License

MIT License - see [LICENSE](./LICENSE) for details.

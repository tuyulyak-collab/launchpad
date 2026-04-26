# SN Video Editor

Visual editor for SN Video Generator. Live Remotion `<Player>` preview in the
middle, sidebar controls on both sides, one-click **Export MP4** button.

```bash
pnpm install           # once, at monorepo root
pnpm editor            # open http://localhost:4020
```

- **Left sidebar** — text content (title, subtitle, 3 features, CTA)
- **Center** — live preview updating as you type
- **Right sidebar** — aspect, duration, background + accent colors, Export MP4

The Export button calls `/api/render` which bundles the composition with
`@remotion/bundler` and renders to MP4 with `@remotion/renderer`, then streams
the file back to the browser as a download.

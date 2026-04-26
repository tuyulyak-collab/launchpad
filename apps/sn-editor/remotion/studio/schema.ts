import { z } from "zod";

export const FPS_OPTIONS = [24, 30, 60] as const;
export const RESOLUTION_OPTIONS = ["720p", "1080p", "4K"] as const;
export const ASPECT_OPTIONS = ["16:9", "9:16", "1:1"] as const;

export const fpsSchema = z.union([z.literal(24), z.literal(30), z.literal(60)]);
export const resolutionSchema = z.enum(RESOLUTION_OPTIONS);
export const aspectSchema = z.enum(ASPECT_OPTIONS);

export type Aspect = z.infer<typeof aspectSchema>;
export type Resolution = z.infer<typeof resolutionSchema>;

export const FONT_OPTIONS = [
  "Urbanist",
  "Inter",
  "Poppins",
  "Playfair Display",
  "Space Grotesk",
  "Bebas Neue",
  "Montserrat",
  "Roboto",
] as const;
export type FontFamily = (typeof FONT_OPTIONS)[number];
export const fontSchema = z.enum(FONT_OPTIONS);

export const animationSchema = z.enum([
  "none",
  "fadeIn",
  "slideUp",
  "slideDown",
  "slideLeft",
  "slideRight",
  "scaleIn",
  "blurIn",
  "textReveal",
  "springBounce",
]);
export type Animation = z.infer<typeof animationSchema>;

export const transitionSchema = z.enum(["none", "fade"]);
export type Transition = z.infer<typeof transitionSchema>;

export const shapeKindSchema = z.enum(["rect", "circle", "line"]);
export type ShapeKind = z.infer<typeof shapeKindSchema>;

export const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const themeSchema = z.object({
  primary: hexColor,
  secondary: hexColor,
  accent: hexColor,
  text: hexColor,
  background: hexColor,
});
export type Theme = z.infer<typeof themeSchema>;

export const DEFAULT_THEME: Theme = {
  primary: "#38bdf8",
  secondary: "#a78bfa",
  accent: "#f59e0b",
  text: "#ffffff",
  background: "#0f172a",
};

export const THEME_PRESETS: Array<{ id: string; label: string; theme: Theme }> = [
  {
    id: "midnight",
    label: "Midnight",
    theme: {
      primary: "#38bdf8",
      secondary: "#a78bfa",
      accent: "#f59e0b",
      text: "#ffffff",
      background: "#0f172a",
    },
  },
  {
    id: "sunset",
    label: "Sunset",
    theme: {
      primary: "#f97316",
      secondary: "#ec4899",
      accent: "#facc15",
      text: "#ffffff",
      background: "#1e1b4b",
    },
  },
  {
    id: "mint",
    label: "Mint",
    theme: {
      primary: "#10b981",
      secondary: "#06b6d4",
      accent: "#f472b6",
      text: "#f8fafc",
      background: "#042f2e",
    },
  },
  {
    id: "paper",
    label: "Paper",
    theme: {
      primary: "#1d4ed8",
      secondary: "#b91c1c",
      accent: "#f59e0b",
      text: "#0f172a",
      background: "#f8fafc",
    },
  },
];

export const colorRoleSchema = z
  .enum(["custom", "primary", "secondary", "accent", "text", "background"])
  .default("custom");
export type ColorRole = z.infer<typeof colorRoleSchema>;

export function resolveColor(
  theme: Theme,
  role: ColorRole | undefined,
  custom: string,
): string {
  if (!role || role === "custom") return custom;
  return theme[role];
}

const baseLayer = z.object({
  id: z.string(),
  name: z.string().min(1).max(60),
  // all position/size as percentage of composition (0-100)
  x: z.number().min(-50).max(150),
  y: z.number().min(-50).max(150),
  width: z.number().min(1).max(200),
  height: z.number().min(1).max(200),
  rotation: z.number().min(-360).max(360),
  opacity: z.number().min(0).max(1),
  animationIn: animationSchema,
  animationInDelayFrames: z.number().int().min(0).max(600),
  animationInDurationFrames: z.number().int().min(1).max(300),
});

export const textLayerSchema = baseLayer.extend({
  type: z.literal("text"),
  text: z.string().max(500),
  fontFamily: fontSchema,
  fontWeight: z.number().int().min(100).max(900),
  fontSize: z.number().min(8).max(400),
  color: hexColor,
  colorRole: colorRoleSchema.optional(),
  textAlign: z.enum(["left", "center", "right"]),
  lineHeight: z.number().min(0.7).max(3),
  letterSpacing: z.number().min(-10).max(30),
});

export const shapeLayerSchema = baseLayer.extend({
  type: z.literal("shape"),
  shape: shapeKindSchema,
  fill: hexColor,
  fillRole: colorRoleSchema.optional(),
  borderRadius: z.number().min(0).max(100),
  borderWidth: z.number().min(0).max(40),
  borderColor: hexColor,
});

export const imageLayerSchema = baseLayer.extend({
  type: z.literal("image"),
  src: z.string(), // data URL or http URL
  objectFit: z.enum(["contain", "cover"]),
  borderRadius: z.number().min(0).max(100),
});

export const layerSchema = z.discriminatedUnion("type", [
  textLayerSchema,
  shapeLayerSchema,
  imageLayerSchema,
]);

export type TextLayer = z.infer<typeof textLayerSchema>;
export type ShapeLayer = z.infer<typeof shapeLayerSchema>;
export type ImageLayer = z.infer<typeof imageLayerSchema>;
export type Layer = z.infer<typeof layerSchema>;

export const sceneSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(60),
  durationSeconds: z.number().min(0.5).max(60),
  backgroundColor: hexColor,
  transitionIn: transitionSchema,
  transitionDurationFrames: z.number().int().min(0).max(120),
  layers: z.array(layerSchema),
});
export type Scene = z.infer<typeof sceneSchema>;

export const studioProjectSchema = z.object({
  idea: z.string().max(2000),
  templateId: z.string(),
  aspect: aspectSchema,
  resolution: resolutionSchema,
  fps: fpsSchema,
  theme: themeSchema.optional(),
  scenes: z.array(sceneSchema).min(1).max(10),
});
export type StudioProject = z.infer<typeof studioProjectSchema>;

export function dimensionsFor(
  aspect: Aspect,
  resolution: Resolution,
): { width: number; height: number } {
  // short-side sized by resolution tier, then derive long side by aspect
  const shortSide: Record<Resolution, number> = {
    "720p": 720,
    "1080p": 1080,
    "4K": 2160,
  };
  const s = shortSide[resolution];
  switch (aspect) {
    case "16:9":
      return { width: Math.round((s * 16) / 9), height: s };
    case "9:16":
      return { width: s, height: Math.round((s * 16) / 9) };
    case "1:1":
      return { width: s, height: s };
  }
}

export function totalDurationFrames(project: StudioProject): number {
  const total = project.scenes.reduce(
    (sum, s) => sum + s.durationSeconds * project.fps,
    0,
  );
  return Math.max(project.fps, Math.round(total));
}

// ---------------- Templates ----------------

const uid = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

function mkText(partial: Partial<TextLayer> & { text: string; name: string }): TextLayer {
  return {
    id: uid("txt"),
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
    fontFamily: "Urbanist",
    fontWeight: 800,
    fontSize: 96,
    color: "#ffffff",
    textAlign: "left",
    lineHeight: 1.05,
    letterSpacing: -1,
    ...partial,
  };
}

function mkShape(partial: Partial<ShapeLayer> & { name: string }): ShapeLayer {
  return {
    id: uid("shp"),
    type: "shape",
    x: 0,
    y: 0,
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
    ...partial,
  };
}

export const TEMPLATES: Array<{
  id: string;
  label: string;
  description: string;
  build: (aspect: Aspect) => StudioProject;
}> = [
  {
    id: "promo",
    label: "Promo",
    description: "Announcement-style intro + 2 feature scenes + outro CTA.",
    build: (aspect) => ({
      idea: "",
      templateId: "promo",
      aspect,
      resolution: "1080p",
      fps: 30,
      theme: { ...DEFAULT_THEME },
      scenes: [
        {
          id: uid("sc"),
          name: "Intro",
          durationSeconds: 2.5,
          backgroundColor: "#0f172a",
          transitionIn: "none",
          transitionDurationFrames: 15,
          layers: [
            mkShape({
              name: "Accent bar",
              x: 10,
              y: 34,
              width: 8,
              height: 1,
              fill: "#38bdf8",
              fillRole: "primary",
              borderRadius: 2,
              animationIn: "slideLeft",
              animationInDurationFrames: 20,
            }),
            mkText({
              name: "Brand",
              text: "SN STUDIO",
              x: 10,
              y: 36,
              width: 80,
              height: 6,
              fontFamily: "Urbanist",
              fontWeight: 700,
              fontSize: 28,
              color: "#38bdf8",
              colorRole: "primary",
              letterSpacing: 6,
              animationIn: "fadeIn",
              animationInDelayFrames: 8,
            }),
            mkText({
              name: "Headline",
              text: "Introducing something new.",
              colorRole: "text",
              x: 10,
              y: 45,
              width: 80,
              height: 18,
              fontSize: 96,
              animationIn: "slideUp",
              animationInDelayFrames: 15,
            }),
            mkText({
              name: "Sub",
              text: "A 15-second look at what changed.",
              x: 10,
              y: 64,
              width: 70,
              height: 6,
              fontSize: 32,
              fontWeight: 400,
              color: "#cbd5e1",
              animationIn: "fadeIn",
              animationInDelayFrames: 30,
            }),
          ],
        },
        {
          id: uid("sc"),
          name: "Feature 1",
          durationSeconds: 2.5,
          backgroundColor: "#0f172a",
          transitionIn: "fade",
          transitionDurationFrames: 15,
          layers: [
            mkShape({
              name: "Card",
              x: 8,
              y: 30,
              width: 38,
              height: 40,
              fill: "#1e293b",
              borderRadius: 18,
              animationIn: "scaleIn",
              animationInDurationFrames: 22,
            }),
            mkText({
              name: "Feature title",
              text: "Faster renders",
              x: 52,
              y: 34,
              width: 44,
              height: 10,
              fontSize: 72,
              animationIn: "slideRight",
              animationInDelayFrames: 10,
            }),
            mkText({
              name: "Feature body",
              text: "Preview and export without leaving your browser.",
              x: 52,
              y: 50,
              width: 44,
              height: 20,
              fontSize: 30,
              fontWeight: 400,
              color: "#cbd5e1",
              lineHeight: 1.35,
              animationIn: "fadeIn",
              animationInDelayFrames: 25,
            }),
          ],
        },
        {
          id: uid("sc"),
          name: "Outro",
          durationSeconds: 2,
          backgroundColor: "#020617",
          transitionIn: "fade",
          transitionDurationFrames: 15,
          layers: [
            mkText({
              name: "CTA",
              text: "Try it now",
              x: 15,
              y: 40,
              width: 70,
              height: 20,
              fontSize: 120,
              textAlign: "center",
              animationIn: "scaleIn",
              animationInDurationFrames: 24,
            }),
            mkText({
              name: "Handle",
              text: "@yourchannel",
              x: 15,
              y: 64,
              width: 70,
              height: 6,
              fontSize: 28,
              fontWeight: 400,
              color: "#94a3b8",
              textAlign: "center",
              animationIn: "fadeIn",
              animationInDelayFrames: 20,
            }),
          ],
        },
      ],
    }),
  },
  {
    id: "tutorial",
    label: "Tutorial",
    description: "Numbered steps with a persistent header.",
    build: (aspect) => ({
      idea: "",
      templateId: "tutorial",
      aspect,
      resolution: "1080p",
      fps: 30,
      theme: { ...DEFAULT_THEME },
      scenes: [
        {
          id: uid("sc"),
          name: "Title",
          durationSeconds: 2,
          backgroundColor: "#111827",
          transitionIn: "none",
          transitionDurationFrames: 12,
          layers: [
            mkText({
              name: "Label",
              text: "TUTORIAL",
              x: 10,
              y: 38,
              width: 80,
              height: 5,
              fontFamily: "Inter",
              fontWeight: 700,
              fontSize: 26,
              color: "#fbbf24",
              letterSpacing: 8,
              animationIn: "slideLeft",
            }),
            mkText({
              name: "Title",
              text: "How to use this editor",
              x: 10,
              y: 45,
              width: 80,
              height: 20,
              fontSize: 88,
              animationIn: "slideUp",
              animationInDelayFrames: 10,
            }),
          ],
        },
        {
          id: uid("sc"),
          name: "Step 1",
          durationSeconds: 2.5,
          backgroundColor: "#111827",
          transitionIn: "fade",
          transitionDurationFrames: 12,
          layers: [
            mkShape({
              name: "Step circle",
              x: 10,
              y: 40,
              width: 8,
              height: 14,
              shape: "circle",
              fill: "#fbbf24",
              animationIn: "scaleIn",
            }),
            mkText({
              name: "Step number",
              text: "1",
              x: 10,
              y: 40,
              width: 8,
              height: 14,
              fontSize: 96,
              color: "#111827",
              textAlign: "center",
              animationIn: "fadeIn",
              animationInDelayFrames: 5,
            }),
            mkText({
              name: "Step title",
              text: "Type your idea",
              x: 22,
              y: 42,
              width: 70,
              height: 12,
              fontSize: 68,
              animationIn: "slideRight",
              animationInDelayFrames: 10,
            }),
            mkText({
              name: "Step body",
              text: "Write what the video is about in one line.",
              x: 22,
              y: 56,
              width: 70,
              height: 10,
              fontSize: 28,
              fontWeight: 400,
              color: "#cbd5e1",
              animationIn: "fadeIn",
              animationInDelayFrames: 20,
            }),
          ],
        },
        {
          id: uid("sc"),
          name: "Step 2",
          durationSeconds: 2.5,
          backgroundColor: "#111827",
          transitionIn: "fade",
          transitionDurationFrames: 12,
          layers: [
            mkShape({
              name: "Step circle",
              x: 10,
              y: 40,
              width: 8,
              height: 14,
              shape: "circle",
              fill: "#fbbf24",
              animationIn: "scaleIn",
            }),
            mkText({
              name: "Step number",
              text: "2",
              x: 10,
              y: 40,
              width: 8,
              height: 14,
              fontSize: 96,
              color: "#111827",
              textAlign: "center",
              animationIn: "fadeIn",
              animationInDelayFrames: 5,
            }),
            mkText({
              name: "Step title",
              text: "Pick a template",
              x: 22,
              y: 42,
              width: 70,
              height: 12,
              fontSize: 68,
              animationIn: "slideRight",
              animationInDelayFrames: 10,
            }),
            mkText({
              name: "Step body",
              text: "It fills in scenes and animations for you.",
              x: 22,
              y: 56,
              width: 70,
              height: 10,
              fontSize: 28,
              fontWeight: 400,
              color: "#cbd5e1",
              animationIn: "fadeIn",
              animationInDelayFrames: 20,
            }),
          ],
        },
      ],
    }),
  },
  {
    id: "quote",
    label: "Quote",
    description: "Single centered quote with soft gradient.",
    build: (aspect) => ({
      idea: "",
      templateId: "quote",
      aspect,
      resolution: "1080p",
      fps: 30,
      theme: { ...DEFAULT_THEME },
      scenes: [
        {
          id: uid("sc"),
          name: "Quote",
          durationSeconds: 4,
          backgroundColor: "#1e1b4b",
          transitionIn: "none",
          transitionDurationFrames: 15,
          layers: [
            mkText({
              name: "Open quote",
              text: "\u201C",
              x: 8,
              y: 12,
              width: 20,
              height: 30,
              fontFamily: "Playfair Display",
              fontSize: 320,
              color: "#fbbf24",
              animationIn: "fadeIn",
            }),
            mkText({
              name: "Quote text",
              text: "Make something every day.",
              x: 12,
              y: 38,
              width: 76,
              height: 26,
              fontFamily: "Playfair Display",
              fontWeight: 700,
              fontSize: 96,
              textAlign: "center",
              lineHeight: 1.15,
              animationIn: "textReveal",
              animationInDurationFrames: 35,
              animationInDelayFrames: 15,
            }),
            mkText({
              name: "Author",
              text: "— You",
              x: 12,
              y: 70,
              width: 76,
              height: 6,
              fontSize: 32,
              fontWeight: 400,
              color: "#c7d2fe",
              textAlign: "center",
              animationIn: "fadeIn",
              animationInDelayFrames: 50,
            }),
          ],
        },
      ],
    }),
  },
  {
    id: "announcement",
    label: "Announcement",
    description: "Big block headline with date badge.",
    build: (aspect) => ({
      idea: "",
      templateId: "announcement",
      aspect,
      resolution: "1080p",
      fps: 30,
      theme: { ...DEFAULT_THEME },
      scenes: [
        {
          id: uid("sc"),
          name: "Announcement",
          durationSeconds: 4,
          backgroundColor: "#7c1d6f",
          transitionIn: "none",
          transitionDurationFrames: 15,
          layers: [
            mkShape({
              name: "Date badge",
              x: 10,
              y: 14,
              width: 22,
              height: 7,
              fill: "#fbbf24",
              borderRadius: 8,
              animationIn: "slideDown",
            }),
            mkText({
              name: "Date",
              text: "SAVE THE DATE",
              x: 10,
              y: 14,
              width: 22,
              height: 7,
              fontFamily: "Inter",
              fontWeight: 800,
              fontSize: 28,
              color: "#111827",
              textAlign: "center",
              letterSpacing: 2,
              animationIn: "fadeIn",
              animationInDelayFrames: 8,
            }),
            mkText({
              name: "Headline",
              text: "BIG LAUNCH",
              x: 10,
              y: 30,
              width: 80,
              height: 28,
              fontFamily: "Bebas Neue",
              fontWeight: 400,
              fontSize: 320,
              color: "#ffffff",
              letterSpacing: 4,
              animationIn: "slideUp",
              animationInDurationFrames: 25,
              animationInDelayFrames: 10,
            }),
            mkText({
              name: "When",
              text: "April 26 · 8 PM",
              x: 10,
              y: 65,
              width: 80,
              height: 6,
              fontSize: 36,
              fontWeight: 500,
              color: "#fde68a",
              animationIn: "fadeIn",
              animationInDelayFrames: 35,
            }),
          ],
        },
      ],
    }),
  },
];

export function findTemplate(id: string) {
  return TEMPLATES.find((t) => t.id === id);
}

export function DEFAULT_PROJECT(): StudioProject {
  return TEMPLATES[0].build("16:9");
}

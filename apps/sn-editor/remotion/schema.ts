import { z } from "zod";

export const aspectSchema = z.enum(["16:9", "9:16", "1:1"]);
export type Aspect = z.infer<typeof aspectSchema>;

export const snPropsSchema = z.object({
  title: z.string().min(1).max(120),
  subtitle: z.string().min(1).max(200),
  features: z.tuple([
    z.string().min(1).max(80),
    z.string().min(1).max(80),
    z.string().min(1).max(80),
  ]),
  cta: z.string().min(1).max(80),
  durationSeconds: z.number().min(1).max(60),
  aspect: aspectSchema,
  backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

export type SnProps = z.infer<typeof snPropsSchema>;

export const DEFAULT_PROPS: SnProps = {
  title: "SN Video Generator",
  subtitle: "Edit on the right, preview in the middle",
  features: ["Real-time preview", "Sidebar controls", "One-click MP4 export"],
  cta: "Export MP4",
  durationSeconds: 5,
  aspect: "16:9",
  backgroundColor: "#0f172a",
  accentColor: "#38bdf8",
};

export const FPS = 30;

export function dimensionsFor(aspect: Aspect): { width: number; height: number } {
  switch (aspect) {
    case "16:9":
      return { width: 1920, height: 1080 };
    case "9:16":
      return { width: 1080, height: 1920 };
    case "1:1":
      return { width: 1080, height: 1080 };
  }
}

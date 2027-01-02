// هوية الجهة: لوحات جاهزة، اقتراح من الشعار، وخطوط مرفوعة
import { contrast, deriveRoles, mix, type Swatch } from "./color.ts";
import { mediaData } from "./media.ts";
import type { Identity } from "./rowad.ts";

export const MAX_FONTS = 4, MAX_COLORS = 6, FONT_LIMIT = 2_000_000;
export const fontFamily = (id: string) => `own-${id}`;

type Colors = NonNullable<Identity["colors"]>;
export const PALETTES: { name: string; colors: Colors }[] = [
  { name: "ليلي", colors: { primary: "#1f3047", secondary: "#c7845a", accent: "#e8c9a0", ink: "#15161a", bg: "#f6f2ea" } },
  { name: "ترابي", colors: { primary: "#6b3f2a", secondary: "#d9a05b", accent: "#8a9a5b", ink: "#241a14", bg: "#f7f0e6" } },
  { name: "حيوي", colors: { primary: "#3a2fbf", secondary: "#ff5b35", accent: "#d4e85f", ink: "#12121c", bg: "#ffffff" } },
  { name: "أخضر", colors: { primary: "#14513d", secondary: "#4fd1a1", accent: "#f2c14e", ink: "#0d1b16", bg: "#f3f7f1" } },
  { name: "أسود وذهبي", colors: { primary: "#111111", secondary: "#c8a24a", accent: "#e9dcb8", ink: "#111111", bg: "#fbf9f4" } },
];

/** ألوان من الشعار، مع نص يُقرأ دائماً */
export function suggest(swatches: Swatch[]): Colors {
  const r = deriveRoles(swatches, { ...PALETTES[0].colors, accent: "#e8c9a0", soft: "#eeeeee" } as Parameters<typeof deriveRoles>[1]);
  const ink = contrast(r.ink, r.bg) >= 7 ? r.ink : mix(r.ink, "#000000", 0.7);
  return { primary: r.primary, secondary: r.secondary, accent: r.accent, ink, bg: r.bg };
}

const loaded = new Set<string>();
/** يسجّل خطوط الجهة في المتصفح قبل الرسم. يرجع true إذا حمّل جديداً */
export async function loadOwnFonts(fonts: { id: string }[]) {
  const got = await Promise.all(fonts.map(async ({ id }) => {
    if (loaded.has(id)) return false;
    try {
      const data = await mediaData(id);
      if (!data) return false;
      document.fonts.add(await new FontFace(fontFamily(id), `url(${data})`).load());
      loaded.add(id);
      return true;
    } catch { return false; }
  }));
  return got.some(Boolean);
}

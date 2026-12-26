// ألوان واجهة المنصة: هوية المدونة، أو هوية الحساب بعد ضمان وضوح القراءة
import { contrast, mix } from "./color.ts";
import type { Roles } from "./types.ts";

export const HOUSE: Roles = { primary: "#3b3b5e", secondary: "#d5b0b0", accent: "#d5b0b0", ink: "#1a1d46", bg: "#f4f0eb", soft: "#ebe0dc" };

/** يغمّق اللون حتى يتحقق التباين المطلوب مع الخلفية */
export function readable(color: string, against: string, min = 4.5) {
  let c = color;
  for (let t = 0.1; contrast(c, against) < min && t <= 1; t += 0.1) c = mix(color, "#000000", t);
  return c;
}

export function themeVars(r: Roles): Record<string, string> {
  const bg = contrast(r.bg, "#000000") >= 14 ? r.bg : mix(r.bg, "#ffffff", 0.85);
  return {
    "--bg": bg,
    "--ink": readable(r.ink, bg, 9),
    "--p": readable(r.primary, "#ffffff", 5.5),
    "--a": r.accent,
    "--a2": readable(r.accent, "#ffffff", 3),
    "--soft": mix(bg, r.accent, 0.18),
  };
}

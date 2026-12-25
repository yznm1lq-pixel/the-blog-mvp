// أدوات الألوان واستخراج الهوية من الشعار
import type { Roles } from "./types.ts";

export type RGB = [number, number, number];

export const toRgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
export const toHex = ([r, g, b]: RGB) => "#" + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
export const mix = (a: string, b: string, t: number) => {
  const x = toRgb(a), y = toRgb(b);
  return toHex([0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * t) as RGB);
};
export function luminance(hex: string) {
  const [r, g, b] = toRgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
/** أبيض أو داكن حسب الأوضح */
export const on = (bg: string) => (contrast(bg, "#ffffff") >= contrast(bg, "#0b1a24") ? "#ffffff" : "#0b1a24");

export function hsl(hex: string) {
  const [r, g, b] = toRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}

export type Swatch = { hex: string; share: number };

const dist = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** يستخرج حتى 8 ألوان متمايزة من بكسلات RGBA مع نسبة حضور كل لون */
export function extractSwatches(data: Uint8ClampedArray): Swatch[] {
  const bins = new Map<number, { n: number; sum: RGB }>();
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    const bin = bins.get(key) ?? { n: 0, sum: [0, 0, 0] as RGB };
    bin.n++;
    for (let k = 0; k < 3; k++) bin.sum[k] += data[i + k];
    bins.set(key, bin);
    total++;
  }
  const groups: { rgb: RGB; n: number }[] = [];
  for (const b of [...bins.values()].sort((a, c) => c.n - a.n)) {
    const rgb = b.sum.map((v) => v / b.n) as RGB;
    const near = groups.find((g) => dist(g.rgb, rgb) < 48);
    if (near) near.n += b.n;
    else groups.push({ rgb, n: b.n });
  }
  return groups
    .filter((g) => g.n / total > 0.008)
    .sort((a, b) => b.n - a.n)
    .slice(0, 8)
    .map((g) => ({ hex: toHex(g.rgb), share: g.n / total }));
}

const isChromatic = (hex: string) => {
  const { s, l } = hsl(hex);
  return s > 0.18 && l > 0.08 && l < 0.92;
};

/** يوزع ألوان الشعار على أدوار التصميم ويشتق الناقص */
export function deriveRoles(swatches: Swatch[], fallback: Roles): Roles {
  const color = swatches.filter((s) => isChromatic(s.hex));
  const darkest = [...swatches].sort((a, b) => luminance(a.hex) - luminance(b.hex))[0]?.hex;
  if (!color.length) {
    if (!darkest) return fallback;
    const primary = luminance(darkest) < 0.3 ? darkest : fallback.primary;
    return { ...fallback, primary, ink: mix(primary, "#000000", 0.45) };
  }
  const primary = color[0].hex;
  const hueGap = (a: string, b: string) => {
    const d = Math.abs(hsl(a).h - hsl(b).h);
    return Math.min(d, 360 - d);
  };
  const secondary = color.slice(1).find((c) => hueGap(c.hex, primary) > 20)?.hex ?? color[1]?.hex ?? mix(primary, "#ffffff", 0.3);
  const accent = color.find((c) => c.hex !== primary && c.hex !== secondary)?.hex ?? mix(secondary, "#ffffff", 0.45);
  const ink = darkest && luminance(darkest) < 0.04 ? darkest : mix(primary, "#000000", 0.62);
  return { primary, secondary, accent, ink, bg: mix(primary, "#ffffff", 0.965), soft: mix(primary, "#ffffff", 0.86) };
}

/** تقييم مختصر للشعار بلغة مفهومة */
export function assess(swatches: Swatch[], roles: Roles): string[] {
  const color = swatches.filter((s) => isChromatic(s.hex));
  const out: string[] = [];
  if (!color.length) out.push("الشعار أحادي اللون تقريباً، فاخترنا ألواناً مساندة من عندنا. راجعها.");
  else {
    const h = hsl(color[0].hex).h;
    out.push(h < 70 || h >= 320 ? "الطابع اللوني دافئ." : "الطابع اللوني بارد وهادئ.");
    out.push(color.length === 1 ? "لون رئيسي واحد، والباقي مشتق منه." : `${color.length} ألوان بارزة في الشعار.`);
    const avg = color.reduce((a, c) => a + hsl(c.hex).s, 0) / color.length;
    out.push(avg > 0.6 ? "ألوان مشبعة، تناسب العناوين والمساحات القصيرة." : "ألوان رصينة، تناسب المساحات الكبيرة.");
  }
  const c = contrast(roles.primary, "#ffffff");
  out.push(c >= 4.5 ? "اللون الأساسي واضح للنص على الأبيض." : "اللون الأساسي فاتح على الأبيض، استخدمه للمساحات واترك النص بالداكن.");
  return out;
}

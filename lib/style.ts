// «بصمة التصميم»: نقرأ من ملفات مرفوعة الخلفية والألوان ومكان النص والشعار والأشرطة
import { contrast, extractSwatches, hsl, mix, on, toHex, toRgb, type RGB } from "./color.ts";

export type Side = "top" | "bottom" | "right" | "left";
export type Band = { side: Side; size: number; color: string };
export type DNA = {
  /** ألوان ثابتة #rrggbb أو أدوار من هوية الجهة */
  bg: string; ink: string; accent: string;
  align: "right" | "center";
  logo: { v: "top" | "bottom"; h: "right" | "center" | "left" };
  bands: Band[];
  /** نسب من عرض وارتفاع الصفحة */
  margin: number; titleY: number;
  /** للصور التي ليست تصميماً: ألوانها واتجاه خطوطها */
  motif?: { kind: "layers" | "columns" | "circles"; colors: string[] };
};
export type Style = { id: string; name: string; kind: "own" | "inspired"; dna: DNA };

const dist = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function readDNA(data: Uint8ClampedArray, width: number, height: number): DNA {
  const swatches = extractSwatches(data);
  const bg = swatches[0]?.hex ?? "#ffffff";
  const bgRgb = toRgb(bg);
  const px = (x: number, y: number): RGB => {
    const i = (y * width + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };

  // شريط: صفوف أو أعمدة متتالية من الحافة أغلبها لون واحد غير الخلفية
  const band = (side: Side): Band | null => {
    const across = side === "top" || side === "bottom" ? width : height;
    const deep = side === "top" || side === "bottom" ? height : width;
    const at = (d: number, a: number) =>
      side === "top" ? px(a, d) : side === "bottom" ? px(a, height - 1 - d) : side === "left" ? px(d, a) : px(width - 1 - d, a);
    const first = at(0, Math.floor(across / 2));
    if (dist(first, bgRgb) < 30) return null;
    let n = 0;
    for (; n < deep * 0.45; n++) {
      let same = 0;
      for (let a = 0; a < across; a++) if (dist(at(n, a), first) < 40) same++;
      if (same / across < 0.82) break;
    }
    const size = n / deep;
    return size >= 0.012 && size < 0.45 ? { side, size, color: toHex(first) } : null;
  };
  const top = band("top"), bottom = band("bottom");
  const bands = [top, bottom, ...(top || bottom ? [] : [band("right"), band("left")])].filter((b): b is Band => !!b);
  const cut = (s: Side) => bands.find((b) => b.side === s)?.size ?? 0;
  const x0 = Math.ceil(cut("left") * width), x1 = Math.floor(width * (1 - cut("right")));
  const y0 = Math.ceil(cut("top") * height), y1 = Math.floor(height * (1 - cut("bottom")));

  // صندوق المحتوى غير الخلفية داخل شريحة أفقية
  const box = (from: number, to: number) => {
    let minX = width, maxX = -1, minY = height, maxY = -1;
    for (let y = Math.max(y0, from); y < Math.min(y1, to); y++)
      for (let x = x0; x < x1; x++)
        if (dist(px(x, y), bgRgb) > 36) {
          minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        }
    return maxX < 0 ? null : { minX, maxX, minY, maxY };
  };
  const inner = x1 - x0;
  const middle = box(Math.round(height * 0.2), Math.round(height * 0.8));
  const right = middle ? (x1 - 1 - middle.maxX) / inner : 0.09;
  const left = middle ? (middle.minX - x0) / inner : 0.09;
  const align = Math.abs(right - left) < 0.08 && right > 0.05 ? "center" : "right";

  const head = box(0, Math.round(height * 0.18)), foot = box(Math.round(height * 0.82), height);
  const mark = foot ?? head;
  const cx = mark ? (mark.minX + mark.maxX) / 2 / width : 0.82;
  const logo: DNA["logo"] = { v: !foot && head ? "top" : "bottom", h: cx > 0.62 ? "right" : cx < 0.38 ? "left" : "center" };

  const ink = [...swatches].sort((a, b) => contrast(b.hex, bg) - contrast(a.hex, bg))[0]?.hex;
  const inkOk = ink && contrast(ink, bg) >= 4.5 ? ink : on(bg);
  const vivid = swatches
    .slice(1)
    .filter((s) => dist(toRgb(s.hex), bgRgb) > 60 && dist(toRgb(s.hex), toRgb(inkOk)) > 60)
    .sort((a, b) => hsl(b.hex).s * Math.sqrt(b.share) - hsl(a.hex).s * Math.sqrt(a.share))[0]?.hex;

  // خلفية لا تغلب على الصفحة: غالباً صورة وليست تصميماً
  let motif: DNA["motif"];
  if ((swatches[0]?.share ?? 1) < 0.45) {
    let down = 0, along = 0;
    for (let y = 1; y < height; y++)
      for (let x = 1; x < width; x++) {
        down += dist(px(x, y), px(x, y - 1));
        along += dist(px(x, y), px(x - 1, y));
      }
    motif = {
      kind: down > along * 1.25 ? "layers" : along > down * 1.25 ? "columns" : "circles",
      colors: swatches.slice(0, 4).map((s) => s.hex),
    };
  }

  return {
    ...(motif ? { motif } : {}),
    bg, ink: inkOk, accent: vivid ?? bands[0]?.color ?? inkOk,
    align, logo, bands,
    margin: clamp(Math.min(right, left), 0.07, 0.13),
    titleY: clamp(middle ? middle.minY / height : 0.3, 0.2, 0.5),
  };
}

const commonest = <T>(list: T[], key: (v: T) => string): T => {
  const n = new Map<string, number>();
  list.forEach((v) => n.set(key(v), (n.get(key(v)) ?? 0) + 1));
  return list.reduce((best, v) => (n.get(key(v))! > n.get(key(best))! ? v : best), list[0]);
};
const coarse = (hex: string) => toRgb(hex).map((v) => v >> 5).join(".");

/** يجمع بصمات عدة صفحات بالأغلبية */
export function mergeDNA(list: DNA[]): DNA {
  const main = commonest(list, (d) => coarse(d.bg));
  const same = list.filter((d) => coarse(d.bg) === coarse(main.bg));
  const bands = (["top", "bottom", "right", "left"] as Side[]).flatMap((side) => {
    const found = same.flatMap((d) => d.bands.filter((b) => b.side === side));
    return found.length * 2 >= same.length && found.length ? [commonest(found, (b) => coarse(b.color))] : [];
  });
  const avg = (f: (d: DNA) => number) => same.reduce((a, d) => a + f(d), 0) / same.length;
  return {
    bg: main.bg,
    ink: commonest(same, (d) => coarse(d.ink)).ink,
    accent: commonest(same, (d) => coarse(d.accent)).accent,
    align: commonest(same, (d) => d.align).align,
    logo: commonest(same, (d) => d.logo.v + d.logo.h).logo,
    bands,
    margin: avg((d) => d.margin),
    titleY: avg((d) => d.titleY),
  };
}

/** نسخ مستلهمة: نأخذ التكوين فقط، والألوان من هوية الجهة */
export function inspire(d: DNA): DNA[] {
  if (d.motif) return fromPicture(d.motif);
  const dark = contrast(d.bg, "#ffffff") > 4.5;
  const bands: Band[] = (d.bands.length ? d.bands : [{ side: "right" as Side, size: 0.03, color: d.accent }]).map((b) => ({ ...b, color: "primary" }));
  const base = { ...d, bands };
  return [
    { ...base, bg: dark ? "fg" : "bg", ink: dark ? "bg" : "fg", accent: "accent" },
    { ...base, bg: "primary", ink: "onPrimary", accent: "accent", bands: bands.map((b) => ({ ...b, color: "accent" })) },
    { ...base, bg: dark ? "bg" : "soft", ink: "fg", accent: "primary", align: d.align === "center" ? "right" : "center" },
  ];
}

/** استلهام من أي صورة: نأخذ ألوانها واتجاهها ونبني منها تكويناً جديداً */
function fromPicture(motif: NonNullable<DNA["motif"]>): DNA[] {
  const byLight = [...motif.colors].sort((a, b) => contrast(b, "#000000") - contrast(a, "#000000"));
  const paper = mix(byLight[0] ?? "#f4f0eb", "#ffffff", 0.82);
  const night = mix(byLight[byLight.length - 1] ?? "#1a1d46", "#000000", 0.5);
  const vivid = [...motif.colors].sort((a, b) => hsl(b).s - hsl(a).s)[0] ?? night;
  const base = { align: "right" as const, logo: { v: "top" as const, h: "right" as const }, bands: [], margin: 0.09, titleY: 0.24 };
  return [
    { ...base, bg: paper, ink: night, accent: vivid, motif },
    { ...base, bg: "bg", ink: "fg", accent: "accent", motif: { ...motif, colors: ["primary", "accent", "soft"] } },
    { ...base, bg: night, ink: paper, accent: vivid, motif },
  ];
}

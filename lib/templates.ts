// قوالب عامة هادئة: مساحة بيضاء، عنوان واضح، ولمسة لون واحدة
import { toSlide } from "./analyze.ts";
import { on } from "./color.ts";
import type { Design, El, Mode, Slide } from "./design";
import { SIZES } from "./design.ts";
import { toContent, type Content } from "./slides.ts";
import type { Brand } from "./types";

let n = 0;
export const eid = () => `e${Date.now().toString(36)}${(n++).toString(36)}`;

const rect = (x: number, y: number, w: number, h: number, fill: string, o: Partial<El> = {}): El => ({ id: eid(), type: "rect", x, y, w, h, fill, ...o });
const oval = (x: number, y: number, w: number, h: number, fill: string, o: Partial<El> = {}): El => ({ id: eid(), type: "ellipse", x, y, w, h, fill, ...o });
const text = (t: string, x: number, y: number, w: number, h: number, size: number, o: Partial<El> = {}): El => ({
  id: eid(), type: "text", text: t, x, y, w, h, size, fill: "fg", weight: 400, font: "body", align: "right", lh: 1.85, ...o,
});
const head = (t: string, x: number, y: number, w: number, h: number, size: number, o: Partial<El> = {}) =>
  text(t, x, y, w, h, size, { font: "head", weight: 600, lh: 1.55, ...o });
const pic = (src: string, x: number, y: number, w: number, h: number, o: Partial<El> = {}): El => ({ id: eid(), type: "image", src, x, y, w, h, fill: "secondary", ...o });
const logo = (x: number, y: number, fill = "fg"): El => pic("logo", x, y, 220, 60, { contain: true, fill });

type Ctx = { c: Content; i: number; total: number; h: number; brand: Brand };
type Layout = (x: Ctx) => El[];

/** محتوى الشريحة داخل منطقة معطاة */
function body(c: Content, x: number, y: number, w: number, h: number, align: El["align"] = "right", fill = "fg"): El[] {
  if (c.kind === "quote") return [head(c.title, x, y, w, h, 60, { weight: 400, lh: 1.9, align, fill })];
  const out: El[] = [];
  let top = y;
  if (c.title) { out.push(head(c.title, x, top, w, 170, 54, { align, fill })); top += 200; }
  const rest = y + h - top;
  if (c.kind === "list") {
    const list = c.body.split("\n").filter(Boolean);
    const each = Math.min(150, rest / Math.max(list.length, 1));
    list.forEach((t, k) => out.push(oval(x + w - 14, top + k * each + 30, 12, 12, "accent"), text(t, x, top + k * each, w - 48, each - 12, 40, { fill })));
  } else if (c.kind === "image") {
    out.push(pic(c.image!, x, top, w, rest - (c.body ? 90 : 0), { radius: 18 }));
    if (c.body) out.push(text(c.body, x, y + h - 70, w, 70, 30, { align, fill }));
  } else out.push(text(c.body, x, top, w, rest, 44, { align, fill }));
  return out;
}

const ending = (c: Content, brand: Brand, h: number, fill = "fg"): El[] => [
  head(c.title, 140, h * 0.34, 800, 170, 72, { align: "center", fill }),
  text([c.body, brand.handle].filter(Boolean).join("\n"), 190, h * 0.34 + 200, 700, 170, 34, { align: "center", fill }),
  logo(430, h - 150, fill),
];

/* هدوء: نص على مساحة واسعة */
const calm: Layout = ({ c, i, total, h, brand }) => {
  if (c.kind === "end") return ending(c, brand, h);
  if (c.kind === "cover") return [
    rect(910, h * 0.3, 70, 6, "accent"),
    head(c.title, 100, h * 0.3 + 50, 880, h * 0.34, 88),
    text(brand.tagline, 100, h * 0.72, 880, 60, 32, { fill: "primary" }),
    ...(c.image ? [pic(c.image, 100, 90, 880, h * 0.18, { radius: 18 })] : []),
    logo(760, h - 140),
  ];
  return [...body(c, 100, 170, 880, h - 360), logo(760, h - 120), text(`${i + 1} / ${total}`, 100, h - 112, 160, 44, 26, { align: "left", fill: "primary" })];
};

/* سطر: خط رفيع يفصل الترويسة */
const rule: Layout = ({ c, i, total, h, brand }) => {
  const frame = [logo(760, 80), rect(100, 170, 880, 2, "primary", { opacity: 0.25 }), rect(100, h - 150, 880, 2, "primary", { opacity: 0.25 })];
  if (c.kind === "end") return ending(c, brand, h);
  if (c.kind === "cover") return [...frame, head(c.title, 100, h * 0.28, 880, h * 0.4, 84, { fill: "primary" }), text(brand.tagline, 100, h - 120, 880, 56, 30), ...(c.image ? [pic(c.image, 100, h * 0.68, 880, h * 0.18, { radius: 12 })] : [])];
  return [...frame, ...body(c, 100, 240, 880, h - 440), text(`${i + 1} / ${total}`, 100, h - 120, 200, 44, 26, { align: "left", fill: "primary" })];
};

/* إطار: بطاقة فاتحة داخل هامش */
const card: Layout = ({ c, h, brand }) => {
  const base = [rect(56, 56, 968, h - 112, "soft", { radius: 40, opacity: 0.55 })];
  if (c.kind === "end") return [...base, ...ending(c, brand, h)];
  if (c.kind === "cover") return [...base, head(c.title, 140, h * 0.26, 800, h * 0.34, 80, { align: "center" }), rect(500, h * 0.64, 80, 6, "accent"), text(brand.tagline, 140, h * 0.68, 800, 60, 30, { align: "center" }), ...(c.image ? [pic(c.image, 390, 110, 300, h * 0.14, { radius: 18 })] : []), logo(430, h - 160)];
  return [...base, ...body(c, 140, 180, 800, h - 380, c.kind === "list" ? "right" : "center"), logo(430, h - 150)];
};

/* نافذة صورة: الصورة أعلى والنص تحتها */
const photo: Layout = ({ c, h, brand }) => {
  if (c.kind === "end") return ending(c, brand, h);
  if (c.kind === "cover") return [
    ...(c.image ? [pic(c.image, 0, 0, 1080, h * 0.6)] : [rect(0, 0, 1080, h * 0.6, "soft"), oval(390, h * 0.3 - 150, 300, 300, "accent", { opacity: 0.55 })]),
    head(c.title, 100, h * 0.65, 880, h * 0.2, 68),
    logo(760, h - 120), text(brand.tagline, 100, h - 112, 500, 44, 26, { align: "left", fill: "primary" }),
  ];
  return [rect(0, 0, 1080, 16, "soft"), ...body(c, 100, 150, 880, h - 340), logo(760, h - 120)];
};

/* ليل: خلفية داكنة ونص فاتح */
const night: Layout = ({ c, i, total, h, brand }) => {
  if (c.kind === "end") return ending(c, brand, h);
  if (c.kind === "cover") return [head(c.title, 120, h * 0.32, 840, h * 0.34, 84, { align: "center" }), rect(500, h * 0.7, 80, 4, "accent"), text(brand.tagline, 140, h * 0.73, 800, 60, 30, { align: "center" }), ...(c.image ? [pic(c.image, 340, 100, 400, h * 0.18, { radius: 18 })] : []), logo(430, h - 130)];
  return [...body(c, 110, 170, 860, h - 360), logo(760, h - 120), text(`${i + 1} / ${total}`, 110, h - 112, 160, 44, 26, { align: "left" })];
};

export const FAMILIES: { id: string; name: string; note: string; mode: Mode; layout: Layout }[] = [
  { id: "calm", name: "هدوء", note: "مساحة واسعة ولمسة لون", mode: "light", layout: calm },
  { id: "rule", name: "سطر", note: "خطوط رفيعة كالمجلة", mode: "light", layout: rule },
  { id: "card", name: "إطار", note: "بطاقة فاتحة في الوسط", mode: "light", layout: card },
  { id: "photo", name: "صورة", note: "للمنشورات المصوّرة", mode: "light", layout: photo },
  { id: "night", name: "ليل", note: "داكن وهادئ", mode: "dark", layout: night },
];
export const FIELDS = ["الإعلام وصناعة المحتوى", "التعليم والتدريب", "السياحة والترفيه", "الرياضة", "التقنية", "المال والأعمال", "الصحة", "القطاع غير الربحي", "القانون والحوكمة", "التسويق", "أخرى"];

/** قالب مبني على منشور سابق: نمسح نصه القديم ونكتب في مكانه */
function fromSample(id: string, c: Content, h: number, brand: Brand): Slide {
  const info = brand.sampleInfo[id];
  if (!info) return { id: eid(), bg: "bg", bgImage: id, els: [rect(90, h * 0.22, 900, h * 0.56, "bg", { radius: 32, opacity: 0.92 }), ...(c.kind === "cover" || c.kind === "end" ? [head(c.title, 140, h * 0.34, 800, h * 0.3, 72, { align: "center" })] : body(c, 140, h * 0.27, 800, h * 0.46))] };
  const at = (b: typeof info.area) => toSlide(b, info.aspect, 1080, h);
  const a = at(info.area);
  const fill = info.flat ? on(info.bg) : "fg";
  const els: El[] = (info.keep ? [] : info.erase).map((b) => { const r = at(b); return rect(r.x, r.y, r.w, r.h, info.bg); });
  if (!info.flat) els.push(rect(a.x - 20, a.y - 30, a.w + 40, a.h + 60, "bg", { radius: 28, opacity: 0.93 }));
  if (c.kind === "cover" || c.kind === "end") els.push(head(c.title, a.x, a.y, a.w, a.h * 0.7, 76, { fill, align: "center" }), text(c.body, a.x, a.y + a.h * 0.72, a.w, a.h * 0.28, 32, { fill, align: "center" }));
  else els.push(...body(c, a.x + 20, a.y, a.w - 40, a.h, "right", fill));
  return { id: eid(), bg: "bg", bgImage: id, els };
}

export function buildSlides(familyId: string, title: string, bodyText: string, brand: Brand, size: Design["size"]): Slide[] {
  const content = toContent(title, bodyText, brand.name);
  const { h } = SIZES[size];
  const sample = familyId.startsWith("sample:") ? familyId.slice(7) : "";
  const family = FAMILIES.find((f) => f.id === familyId) ?? FAMILIES[0];
  return content.map((c, i) =>
    sample
      ? fromSample(sample, c, h, brand)
      : // لا إطارات صور فارغة في المخرجات
        { id: eid(), bg: "bg", els: family.layout({ c, i, total: content.length, h, brand }).filter((e) => !(e.type === "image" && !e.src)) },
  );
}

export function buildDesign(familyId: string, title: string, bodyText: string, brand: Brand, size: Design["size"] = "portrait", mode?: Mode): Design {
  return { family: familyId, size, mode: mode ?? FAMILIES.find((f) => f.id === familyId)?.mode ?? "light", slides: buildSlides(familyId, title, bodyText, brand, size) };
}

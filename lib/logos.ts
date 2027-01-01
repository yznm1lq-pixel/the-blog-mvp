// الشعارات المحفوظة، وتوزيعها على صفحات القوالب في مكان لا يغطي المحتوى
import type { El, Slide } from "./design";

export type TextLogo = {
  name: string; sub: string; font: string; fontName: string; color: string; subColor: string; subScale: number;
  symbol: "none" | "triangle" | "dot" | "ring" | "spark" | "chevron" | "line" | "custom"; side: "right" | "left"; symbolColor: string; symbolSrc: string;
};
export type SavedLogo = { id: string; name: string; src: string; ratio: number; text?: TextLogo };
export type Marks = { hideOrg: boolean; selected: string[]; on: "ends" | "all" };
export const NO_MARKS: Marks = { hideOrg: false, selected: [], on: "ends" };
export const MAX_ON_PAGE = 3;

const KEY = "rowad-logos:v1";
export const loadLogos = (): SavedLogo[] => {
  try { const list = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(list) ? list : []; } catch { return []; }
};
/** يعيد false إذا لم يسمح المتصفح بالحفظ */
export const storeLogos = (list: SavedLogo[]) => {
  try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; }
};
export const logoId = () => "l" + Math.random().toString(36).slice(2, 10);

type Box = { x: number; y: number; w: number; h: number };
const PAD = 16, GAP = 24;
const touches = (a: Box, b: Box) => a.x < b.x + b.w + PAD && a.x + a.w > b.x - PAD && a.y < b.y + b.h + PAD && a.y + a.h > b.y - PAD;
const inside = (a: Box, b: Box) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const gradient = (e: El) => e.type === "image" && !!e.src?.startsWith("/rowad/grad");
/** مساحة مسطحة يمكن أن يوضع الشعار كاملاً فوقها، لا على حافتها */
const surface = (e: El) => gradient(e) || (e.type === "rect" && !e.slot && e.w > 220 && e.h > 60); // إطار الصورة ليس مساحة فارغة
const faint = (e: El) => (e.opacity ?? 1) <= 0.4;

function free(box: Box, els: El[]) {
  return els.every((e) => faint(e) || !touches(box, e) || (surface(e) && inside(box, e)));
}

/** هل الخلفية تحت هذا المكان داكنة؟ */
function dark(box: Box, slide: Slide) {
  const under = [...slide.els].reverse().find((e) => surface(e) && !faint(e) && inside(box, e));
  if (under) return gradient(under) || ["primary", "fg", "#0b111f"].includes(under.fill);
  return !!slide.bgImage?.startsWith("/rowad/grad") || slide.bg === "primary" || slide.bg === "fg";
}

/** يبحث عن صف فارغ: بجانب شعار الجهة أولاً، ثم أعلى الصفحة، ثم أسفلها، ثم أي مكان */
function spot(ratios: number[], els: El[], height: number, org?: El): { x: number; y: number; h: number; widths: number[] } | null {
  const sizes = [86, 70, 56, 44].map((h) => {
    const widths = ratios.map((r) => Math.round(h * Math.min(3.2, Math.max(0.6, r))));
    return { h, widths, w: widths.reduce((a, b) => a + b, 0) + GAP * (widths.length - 1) };
  }).filter((z) => z.w <= 960);
  if (org)
    for (const { h, widths, w } of sizes) {
      const y = Math.round(org.y + (org.h - h) / 2);
      for (const x of [org.x + org.w + 40, org.x - w - 40])
        if (x >= 40 && x + w <= 1040 && y >= 20 && free({ x, y, w, h }, els)) return { x, y, h, widths };
    }
  for (const { h, widths, w } of sizes) {
    const ys = [50, 100, height - h - 110, height - h - 40];
    for (let y = 30; y <= height - h - 30; y += 12) ys.push(y);
    const xs = [60, 1020 - w, Math.round(540 - w / 2)];
    for (let x = 40; x <= 1040 - w; x += 20) xs.push(x);
    for (const y of ys) for (const x of xs) if (y >= 20 && free({ x, y, w, h }, els)) return { x, y, h, widths };
  }
  return null;
}

let n = 0;
const elId = () => `k${Date.now().toString(36)}${(n++).toString(36)}`;

const scale = (e: El, k: number): El => ({ ...e, y: Math.round(e.y * k), h: Math.round(e.h * k), ...(e.size ? { size: Math.round(e.size * k) } : {}) });

/** يعيد الصفحة كما كانت قبل توزيع الشعارات */
function unmark({ stash, squeezed, ...slide }: Slide): Slide {
  let els = slide.els.filter((e) => !e.mark);
  if (squeezed) els = els.map((e) => scale(e, 1 / squeezed));
  return { ...slide, els: stash ? [...els, ...stash] : els };
}

/** يخفي شعار الجهة إن طُلب، ويضيف الشعارات المختارة. يصلح لتصميم جديد أو مفتوح عدّله المستخدم */
export function applyMarks(slides: Slide[], marks: Marks, logos: SavedLogo[], orgSrcs: string[], height: number): Slide[] {
  const chosen = marks.selected.map((id) => logos.find((l) => l.id === id)).filter((l): l is SavedLogo => !!l).slice(0, MAX_ON_PAGE);
  const isOrg = (e: El) => e.type === "image" && !!e.src && orgSrcs.includes(e.src);
  return slides.map(unmark).map((slide, i) => {
    const org = slide.els.find(isOrg);
    const base: Slide = marks.hideOrg && org ? { ...slide, els: slide.els.filter((e) => !isOrg(e)), stash: slide.els.filter(isOrg) } : slide;
    if (!chosen.length || (marks.on === "ends" && i !== 0 && i !== slides.length - 1)) return base;
    const ratios = chosen.map((l) => l.ratio);
    let squeezed: number | undefined, els = base.els, at = spot(ratios, els, height, org);
    if (!at) {
      // الصفحة ممتلئة: نضغط محتواها قليلاً ونفرد للشعارات شريطاً أسفلها
      squeezed = (height - 120) / height;
      els = els.map((e) => scale(e, squeezed!));
      at = spot(ratios, els, height, org);
    }
    if (!at) return base;
    const added: El[] = [];
    let right = at.x + at.widths.reduce((a, b) => a + b, 0) + GAP * (chosen.length - 1);
    const total = right - at.x;
    // على الخلفية الداكنة نضع الشعارات على لوحة بيضاء حتى تبقى مقروءة
    if (dark({ x: at.x, y: at.y, w: total, h: at.h }, { ...base, els }))
      added.push({ id: elId(), type: "rect", mark: true, x: at.x - 12, y: at.y - 10, w: total + 24, h: at.h + 20, fill: "#ffffff", radius: 20 });
    chosen.forEach((l, k) => {
      right -= at.widths[k];
      added.push({ id: elId(), type: "image", mark: true, src: l.src, x: right, y: at.y, w: at.widths[k], h: at.h, fill: "fg", contain: true });
      right -= GAP;
    });
    return { ...base, els: [...els, ...added], ...(squeezed ? { squeezed } : {}) };
  });
}

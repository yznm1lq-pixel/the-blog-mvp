// الشعارات المحفوظة، وتوزيعها على صفحات القوالب في مكان لا يغطي المحتوى
import type { El, Slide } from "./design";

export type TextLogo = {
  name: string; sub: string; font: string; fontName: string; color: string; subColor: string; subScale: number;
  symbol: "none" | "triangle" | "dot" | "ring" | "spark" | "chevron" | "line" | "custom"; side: "right" | "left"; symbolColor: string; symbolSrc: string;
};
export type SavedLogo = { id: string; name: string; src: string; ratio: number; text?: TextLogo };
export type Marks = {
  hideOrg: boolean; selected: string[]; on: "ends" | "all";
  /** موازنة الشعارات: جهة شعار الجهة وحجمه، وحجم كل شعار محفوظ */
  orgSide: "" | "right" | "left"; orgScale: number; sizes: Record<string, number>;
};
export const NO_MARKS: Marks = { hideOrg: false, selected: [], on: "ends", orgSide: "", orgScale: 1, sizes: {} };
export const MAX_ON_PAGE = 3;

export const loadLogos = (key: string): SavedLogo[] => {
  try { const list = JSON.parse(localStorage.getItem(key) ?? "[]"); return Array.isArray(list) ? list : []; } catch { return []; }
};
/** يعيد false إذا لم يسمح المتصفح بالحفظ */
export const storeLogos = (key: string, list: SavedLogo[]) => {
  try { localStorage.setItem(key, JSON.stringify(list)); return true; } catch { return false; }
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

/** يكبّر شعار الجهة أو ينقله للجهة الأخرى، دون أن يغطي محتوى */
function adjust(org: El, marks: Marks, others: El[]): El {
  const w = Math.round(org.w * marks.orgScale), h = Math.round(org.h * marks.orgScale);
  const right = org.x + org.w / 2 >= 540;
  const own = { ...org, w, h, x: Math.round(right ? org.x + org.w - w : org.x), y: Math.round(org.y + (org.h - h) / 2) };
  if (!marks.orgSide || (marks.orgSide === "right") === right) return own;
  const flipped = { ...own, x: 1080 - own.x - own.w };
  return free(flipped, others) ? flipped : own;
}

/** الشعارات المختارة في الزاوية المقابلة لشعار الجهة، على مستواه وبوزن قريب منه */
function opposite(chosen: SavedLogo[], sizes: Marks["sizes"], ref: Box, els: El[]): { box: Box }[] | null {
  const center = ref.x + ref.w / 2, middle = Math.abs(center - 540) < 100;
  const left = middle || center >= 540;
  const margin = middle ? 60 : Math.max(40, Math.min(ref.x, 1080 - ref.x - ref.w));
  const mid = middle ? 98 : ref.y + ref.h / 2;
  for (const f of [1, 0.82, 0.66, 0.52]) {
    let edge = left ? margin : 1080 - margin;
    const out: { box: Box }[] = [];
    for (const l of chosen) {
      let h = Math.min(ref.h, 110) * 0.86 * (sizes[l.id] ?? 1) * f;
      const w = Math.round(Math.min(h * l.ratio, ref.w * 1.4 * (sizes[l.id] ?? 1) * f));
      h = Math.round(w / l.ratio < h ? w / l.ratio : h);
      const box = { x: Math.round(left ? edge : edge - w), y: Math.max(20, Math.round(mid - h / 2)), w, h };
      if (box.x < 30 || box.x + w > 1050 || !free(box, els)) break;
      out.push({ box });
      edge += (left ? 1 : -1) * (w + GAP);
    }
    if (out.length === chosen.length) return out;
  }
  return null;
}

/** يخفي شعار الجهة أو يوازنه، ويضيف الشعارات المختارة. يصلح لتصميم جديد أو مفتوح عدّله المستخدم */
export function applyMarks(slides: Slide[], marks: Marks, logos: SavedLogo[], orgSrcs: string[], height: number): Slide[] {
  marks = { ...NO_MARKS, ...marks };
  const chosen = marks.selected.map((id) => logos.find((l) => l.id === id)).filter((l): l is SavedLogo => !!l).slice(0, MAX_ON_PAGE);
  const isOrg = (e: El) => e.type === "image" && !!e.src && orgSrcs.includes(e.src);
  return slides.map(unmark).map((slide, i) => {
    let org = slide.els.find(isOrg), base: Slide = slide;
    if (org && marks.hideOrg) base = { ...slide, els: slide.els.filter((e) => !isOrg(e)), stash: slide.els.filter(isOrg) };
    else if (org && (marks.orgSide || marks.orgScale !== 1)) {
      const moved = { ...adjust(org, marks, slide.els.filter((e) => !isOrg(e))), mark: true };
      base = { ...slide, els: slide.els.map((e) => (e === org ? moved : e)), stash: [org] };
      org = moved;
    }
    if (!chosen.length || (marks.on === "ends" && i !== 0 && i !== slides.length - 1)) return base;

    const ref = org ?? { x: marks.orgSide === "left" ? 60 : 840, y: 50, w: 180, h: 100 };
    let els = base.els, squeezed: number | undefined;
    let places = opposite(chosen, marks.sizes, ref, els)?.map((p) => p.box);
    if (!places) {
      const ratios = chosen.map((l) => l.ratio);
      let at = spot(ratios, els, height, org);
      if (!at) {
        // الصفحة ممتلئة: نضغط محتواها قليلاً ونفرد للشعارات شريطاً أسفلها
        squeezed = (height - 120) / height;
        els = els.map((e) => scale(e, squeezed!));
        at = spot(ratios, els, height, org);
      }
      if (!at) return base;
      let right = at.x + at.widths.reduce((a, b) => a + b, 0) + GAP * (chosen.length - 1);
      const { y, h, widths } = at;
      places = widths.map((w) => { right -= w; const box = { x: right, y, w, h }; right -= GAP; return box; });
    }

    const added: El[] = [];
    const x0 = Math.min(...places.map((p) => p.x)), x1 = Math.max(...places.map((p) => p.x + p.w));
    const y0 = Math.min(...places.map((p) => p.y)), y1 = Math.max(...places.map((p) => p.y + p.h));
    // على الخلفية الداكنة نضع الشعارات على لوحة بيضاء حتى تبقى مقروءة
    if (dark({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, { ...base, els }))
      added.push({ id: elId(), type: "rect", mark: true, x: x0 - 12, y: y0 - 10, w: x1 - x0 + 24, h: y1 - y0 + 20, fill: "#ffffff", radius: 20 });
    chosen.forEach((l, k) => added.push({ id: elId(), type: "image", mark: true, src: l.src, ...places![k], fill: "fg", contain: true }));
    return { ...base, els: [...els, ...added], ...(squeezed ? { squeezed } : {}) };
  });
}

// قوالب القطاعات: لكل قطاع تركيب مختلف، لا تغيير ألوان فقط
import type { Design, El, Mode, Slide } from "./design";
import { SIZES } from "./design";
import { toContent, type Content } from "./slides";
import type { Brand } from "./types";

let n = 0;
export const eid = () => `e${Date.now().toString(36)}${(n++).toString(36)}`;

const rect = (x: number, y: number, w: number, h: number, fill: string, o: Partial<El> = {}): El => ({ id: eid(), type: "rect", x, y, w, h, fill, ...o });
const oval = (x: number, y: number, w: number, h: number, fill: string, o: Partial<El> = {}): El => ({ id: eid(), type: "ellipse", x, y, w, h, fill, ...o });
const text = (t: string, x: number, y: number, w: number, h: number, size: number, o: Partial<El> = {}): El => ({
  id: eid(), type: "text", text: t, x, y, w, h, size, fill: "fg", weight: 500, font: "body", align: "right", lh: 1.7, ...o,
});
const head = (t: string, x: number, y: number, w: number, h: number, size: number, o: Partial<El> = {}) =>
  text(t, x, y, w, h, size, { font: "head", weight: 800, lh: 1.45, ...o });
const pic = (src: string, x: number, y: number, w: number, h: number, o: Partial<El> = {}): El => ({ id: eid(), type: "image", src, x, y, w, h, fill: "secondary", ...o });
const logo = (x: number, y: number, fill = "fg"): El => pic("logo", x, y, 260, 72, { contain: true, fill });

type Ctx = { c: Content; i: number; total: number; h: number; brand: Brand };
type Layout = (x: Ctx) => El[];

const items = (c: Content) => c.body.split("\n").filter(Boolean);
const num = (i: number) => String(i + 1);

/** محتوى الشريحة داخل منطقة معطاة، بعلامة قائمة يحددها القالب */
function body(c: Content, x: number, y: number, w: number, h: number, mark: (k: number, y: number, right: number) => El[], center = false): El[] {
  const align = center ? "center" : "right";
  if (c.kind === "quote") return [head(c.title, x, y, w, h, 68, { weight: 600, lh: 1.75, align })];
  const out: El[] = [];
  let top = y;
  if (c.title) { out.push(head(c.title, x, top, w, 190, 62, { fill: "primary", align })); top += 220; }
  const rest = y + h - top;
  if (c.kind === "list") {
    const list = items(c);
    const each = rest / Math.max(list.length, 3);
    list.forEach((t, k) => {
      out.push(...mark(k, top + k * each, x + w), text(t, x, top + k * each, w - 96, each - 14, 44));
    });
  } else if (c.kind === "image") {
    out.push(pic(c.image!, x, top, w, rest - (c.body ? 90 : 0), { radius: 24 }));
    if (c.body) out.push(text(c.body, x, y + h - 70, w, 70, 32, { align }));
  } else out.push(text(c.body, x, top, w, rest, 50, { lh: 1.85, align }));
  return out;
}

/* الإعلام: ترويسة مجلة */
const media: Layout = ({ c, i, total, h, brand }) => {
  const els = [rect(72, 72, 936, 10, "fg"), rect(72, 96, 936, 3, "fg"), logo(748, 122, "fg"), text(`${i + 1} / ${total}`, 72, 134, 200, 50, 28, { align: "left" })];
  if (c.kind === "cover") {
    if (c.image) els.push(pic(c.image, 72, 230, 936, h * 0.42), rect(808, 230 + h * 0.42, 200, 18, "accent"), head(c.title, 72, h * 0.42 + 290, 936, h - h * 0.42 - 430, 100));
    else els.push(rect(808, 280, 200, 18, "accent"), head(c.title, 72, 350, 936, h - 540, 150, { lh: 1.35 }));
    els.push(text(brand.tagline, 72, h - 120, 936, 56, 32, { fill: "primary" }));
  }
  else if (c.kind === "end") els.push(head(c.title, 72, h * 0.28, 936, 240, 110, { align: "center" }), rect(440, h * 0.28 + 270, 200, 10, "accent"), text(`${c.body}\n${brand.handle}`, 140, h * 0.28 + 320, 800, 220, 42, { align: "center" }));
  else els.push(...body(c, 120, 270, 888, h - 390, (k, y, r) => [head(num(k), r - 70, y, 70, 80, 52, { fill: "secondary" })]), rect(72, 270, 8, h - 390, "accent"));
  return els;
};

/* التعليم: دفتر بهامش وشارة درس */
const education: Layout = ({ c, i, h, brand }) => {
  const els: El[] = [];
  for (let y = 250; y < h - 90; y += 78) els.push(rect(0, y, 1080, 2, "soft", { opacity: 0.8 }));
  els.push(rect(960, 0, 4, h, "accent", { opacity: 0.7 }), logo(64, 64));
  if (c.kind === "cover") els.push(rect(760, 70, 170, 62, "primary", { radius: 31 }), text("درس اليوم", 760, 76, 170, 50, 28, { fill: "onPrimary", align: "center", weight: 700 }), rect(120, h * 0.56, 640, 44, "accent", { opacity: 0.45, rot: -2 }), head(c.title, 90, h * 0.2, 840, h * 0.42, 108), text(brand.tagline || brand.field, 90, h * 0.66, 840, 90, 36), pic(c.image ?? "", 90, h * 0.74, 420, h * 0.2, { radius: 20, rot: -3, opacity: c.image ? 1 : 0 }));
  else if (c.kind === "end") els.push(rect(140, h * 0.22, 760, h * 0.52, "primary", { radius: 36, rot: -2 }), head(c.title, 190, h * 0.3, 660, 180, 84, { fill: "onPrimary", align: "center" }), text(`${c.body}\n${brand.handle}`, 190, h * 0.3 + 210, 660, 200, 40, { fill: "onPrimary", align: "center" }));
  else els.push(oval(828, 58, 100, 100, "primary"), head(num(i - 1), 828, 72, 100, 70, 44, { fill: "onPrimary", align: "center" }), ...body(c, 90, 240, 840, h - 360, (k, y, r) => [rect(r - 62, y + 8, 56, 56, "soft", { radius: 14 }), head("✓", r - 62, y + 8, 56, 56, 34, { fill: "primary", align: "center" })]));
  return els;
};

/* السياحة: صورة واسعة وتذكرة */
const tourism: Layout = ({ c, i, total, h, brand }) => {
  if (c.kind === "cover") return [...(c.image ? [pic(c.image, 0, 0, 1080, h * 0.66)] : [rect(0, 0, 1080, h * 0.66, "primary"), oval(130, 110, 250, 250, "accent"), oval(-200, h * 0.4, 900, 520, "secondary"), oval(420, h * 0.46, 900, 460, "secondary", { opacity: 0.65 })]), rect(56, h * 0.58, 968, h * 0.36, "bg", { radius: 48 }), head(c.title, 120, h * 0.615, 840, h * 0.2, 88), rect(120, h * 0.835, 840, 3, "soft"), text(brand.tagline || brand.field, 420, h * 0.852, 540, 64, 32, { fill: "primary" }), logo(110, h * 0.845), oval(26, h * 0.82, 60, 60, "secondary"), oval(994, h * 0.82, 60, 60, "secondary")];
  if (c.kind === "end") return [oval(140, h * 0.12, 800, 800, "soft"), head(c.title, 190, h * 0.3, 700, 190, 90, { align: "center" }), text(`${c.body}\n${brand.handle}`, 210, h * 0.3 + 210, 660, 210, 40, { align: "center" }), logo(410, h - 150)];
  const top = c.kind === "image" ? [] : [rect(0, 0, 1080, 190, "primary"), oval(-90, 130, 360, 120, "bg"), oval(230, 150, 520, 110, "bg"), oval(700, 130, 470, 120, "bg")];
  return [...top, ...body(c, 90, 290, 900, h - 450, (k, y, r) => [oval(r - 46, y + 18, 36, 36, "secondary"), rect(r - 30, y + 58, 4, 60, "secondary", { opacity: 0.4 })]), rect(72, h - 120, 936, 3, "soft"), logo(748, h - 100), text(`محطة ${i} من ${total - 2}`, 72, h - 92, 320, 52, 28, { align: "left" })];
};

/* الرياضة: ميل وأرقام ضخمة */
const sports: Layout = ({ c, i, h, brand }) => {
  if (c.kind === "cover") return [pic(c.image ?? "", 0, 0, 1080, h, { opacity: c.image ? 0.45 : 0 }), rect(-200, h * 0.56, 1500, 200, "primary", { rot: -9 }), rect(-200, h * 0.56 + 225, 1500, 36, "accent", { rot: -9 }), head(c.title, 70, h * 0.13, 940, h * 0.38, 138, { lh: 1.3 }), text(brand.tagline || brand.field, 70, h - 170, 640, 64, 36, { weight: 700 }), logo(64, h - 170)];
  if (c.kind === "end") return [rect(-200, h * 0.18, 1500, h * 0.5, "primary", { rot: -7 }), head(c.title, 90, h * 0.3, 900, 200, 120, { fill: "onPrimary", align: "center" }), text(`${c.body}\n${brand.handle}`, 140, h * 0.3 + 230, 800, 180, 42, { fill: "onPrimary", align: "center", weight: 700 }), logo(410, h - 150)];
  return [head(num(i - 1), -30, h - 430, 460, 420, 360, { fill: "soft", align: "left", lh: 1.1 }), rect(-100, -70, 1300, 190, "primary", { rot: -4 }), rect(820, 150, 190, 22, "accent", { rot: -4 }), ...body(c, 80, 240, 920, h - 370, (k, y, r) => [rect(r - 60, y + 14, 52, 40, "accent", { rot: -12 })]), logo(64, h - 110)];
};

/* التقنية: شبكة ونافذة */
const tech: Layout = ({ c, i, total, h, brand }) => {
  const els: El[] = [];
  for (let x = 60; x < 1080; x += 120) els.push(rect(x, 0, 2, h, "soft", { opacity: 0.6 }));
  for (let y = 60; y < h; y += 120) els.push(rect(0, y, 1080, 2, "soft", { opacity: 0.6 }));
  els.push(rect(60, 60, 960, h - 120, "bg", { radius: 28, opacity: 0.9 }), rect(60, 160, 960, 3, "soft"), oval(950, 98, 24, 24, "accent"), oval(910, 98, 24, 24, "secondary"), oval(870, 98, 24, 24, "primary"), logo(100, 74));
  if (c.kind === "cover") els.push(head(c.title, 130, h * 0.22, 820, h * 0.36, 98), rect(830, h * 0.62, 120, 14, "secondary"), rect(690, h * 0.62, 120, 14, "accent"), text(brand.tagline || brand.field, 130, h * 0.66, 820, 70, 36), pic(c.image ?? "", 130, h * 0.74, 820, h * 0.17, { radius: 18, opacity: c.image ? 1 : 0 }));
  else if (c.kind === "end") els.push(head(c.title, 130, h * 0.3, 820, 190, 90, { align: "center", fill: "primary" }), text(c.body, 160, h * 0.3 + 220, 760, 120, 40, { align: "center" }), rect(290, h * 0.3 + 370, 500, 90, "primary", { radius: 45 }), text(brand.handle, 310, h * 0.3 + 386, 460, 60, 38, { align: "center", fill: "onPrimary", weight: 700 }));
  else els.push(...body(c, 130, 230, 820, h - 400, (k, y, r) => [rect(r - 56, y + 14, 44, 44, "secondary", { radius: 8 }), head(num(k), r - 56, y + 16, 44, 42, 24, { fill: "white", align: "center" })]), rect(130, h - 130, 820, 10, "soft", { radius: 5 }), rect(950 - (820 * (i + 1)) / total, h - 130, (820 * (i + 1)) / total, 10, "primary", { radius: 5 }));
  return els;
};

/* المال: عمود جانبي وخطوط دقيقة */
const finance: Layout = ({ c, i, total, h, brand }) => {
  const els: El[] = [rect(820, 0, 260, h, "primary"), head(c.kind === "cover" ? "" : num(i), 840, 90, 220, 160, 110, { fill: "onPrimary", align: "center" }), text(`من ${total}`, 840, 260, 220, 50, 28, { fill: "onPrimary", align: "center" })];
  [0.12, 0.2, 0.16, 0.28].forEach((v, k) => els.push(rect(852 + k * 52, h - 90 - h * v, 30, h * v, "accent", { opacity: 0.85 })));
  els.push(logo(490, 76));
  if (c.kind === "cover") els.push(head(c.title, 70, h * 0.24, 690, h * 0.42, 92), rect(70, h * 0.7, 690, 3, "fg"), text(brand.tagline || brand.field, 70, h * 0.72, 690, 110, 36), pic(c.image ?? "", 70, h * 0.82, 690, h * 0.13, { opacity: c.image ? 1 : 0 }));
  else if (c.kind === "end") els.push(head(c.title, 70, h * 0.32, 690, 200, 84), rect(70, h * 0.32 + 230, 690, 3, "fg"), text(`${c.body}\n${brand.handle}`, 70, h * 0.32 + 260, 690, 220, 40));
  else els.push(...body(c, 70, 230, 690, h - 330, (k, y, r) => [rect(r - 690, y - 8, 690, 2, "soft"), rect(r - 36, y + 26, 30, 4, "secondary")]));
  return els;
};

/* الصحة: أشكال ناعمة وبطاقة */
const health: Layout = ({ c, h, brand }) => {
  const els: El[] = [oval(-220, -200, 660, 620, "soft"), oval(720, h - 420, 640, 640, "accent", { opacity: 0.35 }), oval(880, 130, 90, 90, "secondary", { opacity: 0.6 })];
  if (c.kind === "cover") els.push(pic(c.image ?? "", 210, 130, 660, 660, { radius: 330, opacity: c.image ? 1 : 0 }), head(c.title, 100, c.image ? h * 0.64 : h * 0.3, 880, c.image ? h * 0.2 : h * 0.34, c.image ? 72 : 100, { align: "center" }), text(brand.tagline || brand.field, 140, h * 0.84, 800, 60, 34, { align: "center", fill: "primary" }), logo(410, h - 110));
  else if (c.kind === "end") els.push(rect(140, h * 0.24, 800, h * 0.46, "white", { radius: 80 }), head(c.title, 190, h * 0.3, 700, 180, 82, { align: "center", fill: "#173042" }), text(`${c.body}\n${brand.handle}`, 190, h * 0.3 + 210, 700, 190, 40, { align: "center", fill: "#173042" }), logo(410, h - 140));
  else els.push(rect(70, 180, 940, h - 330, "white", { radius: 70 }), ...body(c, 130, 250, 820, h - 470, (k, y, r) => [oval(r - 56, y + 14, 46, 46, "soft"), oval(r - 41, y + 29, 16, 16, "secondary")], c.kind === "text" || c.kind === "quote").map((e) => (e.fill === "fg" ? { ...e, fill: "#173042" } : e.fill === "primary" ? { ...e, fill: "secondary" } : e)), logo(410, h - 110));
  return els;
};

/* غير الربحي: ملصق بأقواس */
const social: Layout = ({ c, h, brand }) => {
  if (c.kind === "cover") return [rect(90, 90, 900, h * 0.62, "primary", { radius: 450 }), pic(c.image ?? "", 130, 130, 820, h * 0.62 - 80, { radius: 410, opacity: c.image ? 1 : 0 }), head(c.image ? "" : c.title, 200, h * 0.26, 680, h * 0.36, 88, { fill: "onPrimary", align: "center" }), head(c.image ? c.title : brand.tagline || brand.field, 90, h * 0.73, 900, h * 0.15, 66, { align: "center" }), logo(410, h - 120)];
  if (c.kind === "end") return [oval(90, h * 0.1, 900, 900, "primary"), head(c.title, 190, h * 0.3, 700, 180, 86, { fill: "onPrimary", align: "center" }), text(`${c.body}\n${brand.handle}`, 220, h * 0.3 + 200, 640, 200, 38, { fill: "onPrimary", align: "center" }), logo(410, h - 130)];
  return [rect(0, h - 150, 1080, 150, "soft"), oval(440, -130, 200, 260, "accent"), ...body(c, 110, 210, 860, h - 420, (k, y, r) => [rect(r - 54, y + 8, 46, 58, "secondary", { radius: 23 })], c.kind !== "list"), logo(410, h - 112)];
};

export const FAMILIES: { id: string; name: string; field: string; mode: Mode; layout: Layout }[] = [
  { id: "media", name: "ترويسة", field: "الإعلام وصناعة المحتوى", mode: "light", layout: media },
  { id: "education", name: "دفتر", field: "التعليم والتدريب", mode: "light", layout: education },
  { id: "tourism", name: "تذكرة", field: "السياحة والترفيه", mode: "light", layout: tourism },
  { id: "sports", name: "انطلاقة", field: "الرياضة", mode: "dark", layout: sports },
  { id: "tech", name: "نافذة", field: "التقنية", mode: "dark", layout: tech },
  { id: "finance", name: "تقرير", field: "المال والأعمال", mode: "light", layout: finance },
  { id: "health", name: "نسمة", field: "الصحة", mode: "light", layout: health },
  { id: "social", name: "قوس", field: "القطاع غير الربحي", mode: "light", layout: social },
];
export const FIELDS = [...FAMILIES.map((f) => f.field), "القانون والحوكمة", "التسويق", "أخرى"];
export const familyFor = (field: string) =>
  FAMILIES.find((f) => f.field === field) ?? FAMILIES.find((f) => f.id === ({ "القانون والحوكمة": "finance", "التسويق": "sports" } as Record<string, string>)[field]) ?? FAMILIES[0];

export function buildSlides(familyId: string, title: string, bodyText: string, brand: Brand, size: Design["size"]): Slide[] {
  const family = FAMILIES.find((f) => f.id === familyId);
  const content = toContent(title, bodyText, brand.name);
  const { h } = SIZES[size];
  return content.map((c, i) => {
    const x = { c, i, total: content.length, h, brand };
    // "قالبكم": تصميم الجهة السابق خلفية، والنص فوقه
    if (!family) {
      const bgImage = familyId.startsWith("sample:") ? familyId.slice(7) : undefined;
      return {
        id: eid(), bg: "bg", bgImage,
        els: [rect(90, h * 0.2, 900, h * 0.6, "bg", { radius: 36, opacity: 0.88 }), ...(c.kind === "cover" || c.kind === "end"
          ? [head(c.title, 140, h * 0.28, 800, h * 0.3, 90, { align: "center" }), text(c.body, 140, h * 0.62, 800, h * 0.12, 38, { align: "center" })]
          : body(c, 140, h * 0.24, 800, h * 0.52, (k, y, r) => [oval(r - 36, y + 22, 24, 24, "secondary")]))],
      };
    }
    // لا إطارات صور فارغة في المخرجات
    const els = family.layout(x).filter((e) => !(e.type === "image" && !e.src));
    return { id: eid(), bg: "bg", els };
  });
}

export function buildDesign(familyId: string, title: string, bodyText: string, brand: Brand, size: Design["size"] = "portrait", mode?: Mode): Design {
  return { family: familyId, size, mode: mode ?? FAMILIES.find((f) => f.id === familyId)?.mode ?? "light", slides: buildSlides(familyId, title, bodyText, brand, size) };
}

// قوالب «رواد ميديا»: صورة واحدة أو شرائح بغلاف ومحتوى متنوع وخاتمة، بألوان أكاديمية رواد الثابتة
import type { Design, El, Mode, Slide } from "./design";
import { SIZES } from "./design.ts";
import { applyMarks, NO_MARKS, type Marks, type SavedLogo } from "./logos.ts";
import type { Roles } from "./types";

import { chunks } from "./lessons.ts";
export type Identity = {
  /** ألوان الصفحات غير رواد. غيابها يعني ألوان رواد الثابتة */
  colors?: { primary: string; secondary: string; accent?: string; ink?: string; bg?: string };
  bodyFont?: string; fonts?: { id: string; name: string }[]; extra?: string[]; name: string; handle: string; hashtag: string; font: string; logo: string; logoLight: string };
export type Kind = "image" | "slides";
export type Content = { kind: Kind; tag: string; title: string; body: string; closing: string; presenter: string; bio: string; event: string; date: string; time: string; place: string; photo: string; cover: string; host: string; hostBio: string; hostPhoto: string; program: string; programLogo: string; stations: string };

export const ROLES: Roles = { primary: "#087d54", secondary: "#29d290", accent: "#29d290", ink: "#0b111f", bg: "#ffffff", soft: "#e2f8ee" };
const GLOW = "/rowad/glow.jpg", GRAD = "/rowad/grad1.jpg", GRAD2 = "/rowad/grad2.jpg";

export const ROWAD: Identity = { name: "أكاديمية رُوّاد", handle: "@RowadEdu", hashtag: "#حيث_تتحول_الأفكار_إلى_فرص", font: "Changa", logo: "/rowad/logo.png", logoLight: "/rowad/logo-light.png" };

export const SAMPLE: Content = {
  kind: "slides",
  tag: "كيف؟",
  title: "كيف تضع سعراً لمنتجك؟",
  body: "## على أساس التكلفة\nتحسب تكلفة المنتج وتضيف هامش ربح ثابتاً\n\n## على أساس المنافسين\nتقارن بأسعار السوق وتختار موقعك بينها\n\n## على أساس القيمة\nتسعّر حسب ما يوفّره المنتج للعميل\n\n## جرّب قبل أن تثبّت\nاختبر سعرين على شريحة صغيرة وقارن النتائج\n\n## راجع سعرك دورياً\nالتكاليف والسوق تتغير، فحدّد موعداً للمراجعة\n\n> السعر رسالة عن قيمة ما تقدّمه",
  closing: "احفظ المنشور وشاركه مع من يهمه",
  presenter: "اسم المقدّم", bio: "المسمى والخبرة في سطرين", event: "ورشة عمل", date: "السبت 19 سبتمبر", time: "6 – 8 مساءً", place: "عن بُعد", photo: "", cover: "", host: "اسم المحاور", hostBio: "المسمى والخبرة", hostPhoto: "",
  program: "رحلة ريادي", programLogo: "", stations: "2018 | الشرارة | كيف بدأت الفكرة\n2019 | أول منتج | أول تجربة مع العملاء\n2021 | التعثّر | الدرس الأصعب في الطريق\n2023 | التوسّع | فريق أكبر وسوق جديد\n2026 | اليوم | ما الذي تغيّر وما القادم",
};

export type Block = { t: "h" | "p" | "li" | "q"; s: string };
export const blocks = (body: string): Block[] =>
  body.split("\n").map((l) => l.trim()).filter(Boolean).map((l) =>
    /^#{1,3}\s/.test(l) ? { t: "h", s: l.replace(/^#+\s*/, "") }
    : /^([-*•]|\d+[.)])\s/.test(l) ? { t: "li", s: l.replace(/^([-*•]|\d+[.)])\s*/, "") }
    : l.startsWith(">") ? { t: "q", s: l.replace(/^>\s*/, "") }
    : { t: "p", s: l });

export type Section = { h: string; lines: string[] };
export function sections(body: string): Section[] {
  const out: Section[] = [];
  for (const b of blocks(body)) {
    if (b.t === "q") continue;
    if (b.t === "h" || !out.length) out.push({ h: b.t === "h" ? b.s : "", lines: [] });
    if (b.t !== "h") out[out.length - 1].lines.push(b.s);
  }
  return out;
}
const quoteOf = (c: Content) => blocks(c.body).find((b) => b.t === "q")?.s ?? c.title;

/** يوزع الأقسام على الصفحات: بعدد أقصى، والقسم الطويل يأخذ مساحة أكبر */
export function paginate(list: Section[], max: number, room = 260): Section[][] {
  const out: Section[][] = [[]];
  let used = 0;
  for (const s of list) {
    const size = s.h.length + s.lines.join(" ").length;
    const page = out[out.length - 1];
    if (page.length && (page.length >= max || used + size > room)) { out.push([s]); used = size; }
    else { page.push(s); used += size; }
  }
  return out;
}

let n = 0;
const id = () => `r${Date.now().toString(36)}${(n++).toString(36)}`;
type O = Partial<El>;
const rect = (x: number, y: number, w: number, h: number, fill: string, o: O = {}): El => ({ id: id(), type: "rect", x, y, w, h, fill, ...o });
const oval = (x: number, y: number, w: number, h: number, fill: string, o: O = {}): El => ({ id: id(), type: "ellipse", x, y, w, h, fill, ...o });
const tri = (x: number, y: number, w: number, h: number, fill: string, o: O = {}): El => ({ id: id(), type: "tri", mask: "play", x, y, w, h, fill, ...o });
const text = (t: string, x: number, y: number, w: number, h: number, size: number, o: O = {}): El => ({ id: id(), type: "text", text: t, x, y, w, h, size, fill: "fg", weight: 500, font: "body", align: "right", lh: 1.6, ...o });
const head = (t: string, x: number, y: number, w: number, h: number, size: number, o: O = {}) => text(t, x, y, w, h, size, { font: "head", weight: 800, lh: 1.35, ...o });
const pic = (src: string, x: number, y: number, w: number, h: number, o: O = {}): El => ({ id: id(), type: "image", src, x, y, w, h, fill: "secondary", ...o });
const logo = (x: number, y: number, w = 190, h = 110): El => pic("logo", x, y, w, h, { contain: true, fill: "fg" });
/** الشعار الفاتح للخلفيات الداكنة */
const light = (b: Identity, x: number, y: number, w = 200, h = 120): El => pic(b.logoLight, x, y, w, h, { contain: true, fill: "#ffffff" });
const white = { fill: "#ffffff" };

/** مكان صورة: يعرض الصورة إن وُجدت، وإلا إطاراً يُرفع فيه من المحرر */
function frame(src: string, x: number, y: number, w: number, h: number, o: O = {}): El[] {
  if (src) return [pic(src, x, y, w, h, o)];
  const s = Math.min(w, h) * 0.3;
  return [rect(x, y, w, h, "soft", { ...o, slot: "fill" }), tri(x + (w - s) / 2, y + h * 0.2, s, s * 1.1, "secondary", { opacity: 0.7, rot: o.rot })];
}

/** يعكس الصفحة أفقياً: مرة يمين ومرة يسار */
const mirror = (els: El[]): El[] => els.map((e) => ({ ...e, x: 1080 - e.x - e.w, rot: e.type === "tri" && e.mask !== "up" ? 180 - (e.rot ?? 0) : -(e.rot ?? 0) }));

const lines = (s: string, size: number, w: number) => Math.max(1, Math.ceil((s.length * size * 0.5) / w));
const joined = (s: Section) => s.lines.join("\n");

type Page = { els: El[]; bg?: string; bgImage?: string };
type Make = (c: Content, b: Identity) => Page[];

const footer = (b: Identity, fill = "primary"): El[] => [
  text(b.hashtag, 560, 1262, 420, 44, 24, { fill, weight: 700 }),
  text(b.handle, 100, 1262, 360, 44, 24, { fill, weight: 700, align: "left" }),
];
const pill = (t: string, right: number, y: number, size = 30, bg = "secondary", fg = "#0b111f"): El[] => {
  const w = Math.min(760, Math.max(160, Math.round(t.length * size * 0.55) + 70));
  return t ? [rect(right - w, y, w, size * 1.9, bg, { radius: size }), text(t, right - w + 16, y + size * 0.2, w - 32, size * 1.6, size, { align: "center", weight: 700, fill: fg })] : [];
};

/* ───── إعلان الورشة ───── */
function announcement(c: Content, b: Identity): Page {
  const topics = sections(c.body).map((s) => s.h || s.lines[0]).filter(Boolean).slice(0, 5);
  return { bgImage: GLOW, els: [
    logo(70, 60),
    ...pill(c.event, 990, 190),
    head(c.title, 100, 270, 890, 190, 62, { fill: "primary" }),
    head(c.presenter, 600, 485, 390, 70, 42),
    text(c.bio, 600, 560, 390, 100, 25, { lh: 1.7 }),
    tri(40, 600, 540, 560, "secondary", c.photo ? {} : { slot: "pop" }),
    ...(c.photo ? [pic(c.photo, 40, 520, 540, 640, { mask: "pop" })] : []),
    ...(topics.length ? [text("المواضيع:", 600, 690, 390, 48, 28, { weight: 700 }), text(topics.map((t) => `• ${t}`).join("\n"), 600, 745, 390, 270, 26, { lh: 1.9 })] : []),
    text([c.date && `📅 ${c.date}`, c.time && `🕕 ${c.time}`, c.place && `📍 ${c.place}`].filter(Boolean).join("\n"), 600, 1060, 390, 140, 27, { fill: "primary", lh: 1.65 }),
    ...footer(b),
  ] };
}
/** صفحات المحاور المرقمة */
function agenda(c: Content, b: Identity, label: string): Page[] {
  return paginate(sections(c.body), 2).map((group, i) => {
    const els: El[] = [logo(70, 60), ...pill(label, 990, 110), tri(-110, 960, 340, 380, "secondary", { opacity: 0.3 })];
    group.forEach((s, k) => {
      const y = 290 + k * 450;
      els.push(oval(880, y, 110, 110, "secondary"), head(String(i * 2 + k + 1), 880, y + 18, 110, 72, 44, { align: "center", fill: "#0b111f" }),
        head(s.h || c.title, 140, y + 14, 710, 130, 44, { fill: "primary" }), text(joined(s), 140, y + 160, 850, 230, 34, { lh: 1.8 }));
    });
    return { bgImage: GLOW, els: [...(i % 2 ? mirror(els) : els), ...footer(b)] };
  });
}
const invitation = (c: Content, b: Identity, names = ""): Page => ({ bgImage: GRAD, els: [
  light(b, 440, 120), head("مقعدك ينتظرك", 100, 400, 880, 150, 88, { align: "center", ...white }),
  head(c.title, 140, 580, 800, 180, 46, { align: "center", ...white }),
  ...(names ? [text(names, 140, 765, 800, 55, 30, { align: "center", ...white })] : []),
  rect(190, 830, 700, 250, "#ffffff", { radius: 40 }),
  text([c.date, c.time, c.place].filter(Boolean).join("\n"), 220, 870, 640, 180, 36, { align: "center", fill: "#087d54", weight: 700, lh: 1.6 }),
  ...footer(b, "#ffffff"),
] });
const workshop: Make = (c, b) => (c.kind === "image" ? [announcement(c, b)] : [announcement(c, b), ...agenda(c, b, c.event), invitation(c, b)]);

/* ───── جلسة حوارية: ضيف ومحاور بمثلثين متقابلين ───── */
const SESSION = "جلسة حوارية";
/** شخص بمثلثه واسمه. المثلث يشير إلى وسط التصميم */
function speaker(photo: string, name: string, bio: string, role: string, x: number, toLeft: boolean): El[] {
  const center = x + 235;
  return [
    tri(x, 540, 470, 460, "secondary", { ...(toLeft ? { rot: 180 } : {}), ...(photo ? {} : { slot: "pop" as const }) }),
    ...(photo ? [pic(photo, x, 455, 470, 545, { mask: toLeft ? "pop-left" : "pop" })] : []),
    ...pill(role, center + 80, 1005, 24),
    head(name, x, 1060, 470, 55, 34, { align: "center" }),
    text(bio, x + 20, 1118, 430, 66, 22, { align: "center", lh: 1.45 }),
  ];
}
function panel(c: Content, b: Identity): Page {
  return { bgImage: GLOW, els: [
    logo(70, 60),
    ...pill(SESSION, 990, 190),
    head(c.title, 100, 270, 890, 165, 58, { fill: "primary" }),
    // الضيف على اليمين (يُقرأ أولاً) والمحاور على اليسار
    ...speaker(c.photo, c.presenter, c.bio, "الضيف", 560, true),
    ...speaker(c.hostPhoto, c.host, c.hostBio, "المحاور", 50, false),
    text([c.date && `📅 ${c.date}`, c.time && `🕕 ${c.time}`, c.place && `📍 ${c.place}`].filter(Boolean).join("     "), 90, 1200, 900, 45, 27, { align: "center", fill: "primary", weight: 700 }),
    ...footer(b),
  ] };
}
const session: Make = (c, b) => (c.kind === "image" ? [panel(c, b)] : [panel(c, b), ...agenda(c, b, "محاور الجلسة"), invitation(c, b, [c.presenter, c.host].filter(Boolean).join("  |  "))]);

/* ───── كيف؟ ───── */
const points: Make = (c, b) => {
  const pages = paginate(sections(c.body), 3);
  const list = (group: Section[], from: number): El[] => group.flatMap((s, k) => {
    const y = from + k * 265;
    return [...(s.h ? pill(s.h, 940, y) : []), text(joined(s), 300, y + (s.h ? 75 : 0), 620, 170, 32, { weight: 700 })];
  });
  const opening = (group: Section[]): El[] => [logo(70, 60), ...pill(c.tag, 990, 190), head(c.title, 100, 270, 890, 130, 60, { fill: "primary" }), ...list(group, 430)];
  if (c.kind === "image") return [{ bgImage: GLOW, els: [...opening(pages[0]), ...footer(b)] }];

  const cover: Page = { bgImage: GLOW, els: [
    logo(70, 60), ...pill(c.tag, 990, 300, 46), head(c.title, 100, 430, 890, 420, 106, { fill: "primary" }),
    rect(790, 880, 200, 12, "secondary", { radius: 6 }), tri(80, 900, 240, 270, "secondary"), tri(250, 1040, 130, 145, "primary", { opacity: 0.85 }),
    text(c.presenter, 480, 930, 510, 60, 34, { weight: 700 }), ...footer(b),
  ] };
  const variants: ((g: Section[], from: number) => El[])[] = [
    // حبّات العناوين
    (g) => [logo(70, 60), ...pill(c.title, 990, 100, 26), ...list(g, 300)],
    // بطاقات مرقمة
    (g, from) => [logo(820, 60), ...g.flatMap((s, k) => {
      const y = 250 + k * 320;
      return [rect(90, y, 900, 290, "soft", { radius: 36, opacity: 0.85 }), oval(860, y + 30, 96, 96, "primary"), head(String(from + k + 1), 860, y + 46, 96, 62, 40, { align: "center", ...white }),
        head(s.h || c.tag, 130, y + 44, 700, 70, 40, { fill: "primary" }), text(joined(s), 130, y + 135, 810, 130, 31, { lh: 1.7 })];
    })],
    // مثلث وخط جانبي
    (g) => [logo(70, 60), tri(-80, 520, 300, 340, "secondary", { opacity: 0.35 }), rect(985, 250, 10, 880, "secondary", { radius: 5 }), ...g.flatMap((s, k) => {
      const y = 260 + k * 310;
      return [oval(971, y + 18, 38, 38, "primary"), head(s.h || c.tag, 260, y, 680, 75, 42, { fill: "primary" }), text(joined(s), 260, y + 90, 680, 180, 33, { lh: 1.75 })];
    })],
  ];
  let count = 0;
  const content = pages.map((group, i) => {
    const els = variants[i % 3](group, count);
    count += group.length;
    return { bgImage: GLOW, els: [...els, ...footer(b)] };
  });
  return [cover, ...content, { bgImage: GLOW, els: [
    logo(445, 90), tri(470, 300, 140, 160, "secondary", { mask: "up" }),
    head(quoteOf(c), 130, 520, 820, 300, 66, { align: "center", fill: "primary", lh: 1.5 }),
    ...pill(c.closing, 900, 900, 32), text(`تابعونا ${b.handle}`, 140, 1010, 800, 60, 34, { align: "center", weight: 700 }), ...footer(b),
  ] }];
};

/* ───── غلاف متدرج ───── */
const gradient: Make = (c, b) => {
  const cover: Page = { bgImage: GRAD2, bg: "primary", els: [
    light(b, 780, 70),
    tri(-90, 830, 420, 480, "#ffffff", { opacity: 0.14 }), tri(150, 1080, 180, 200, "#ffffff", { opacity: 0.22 }),
    ...(c.tag ? [text(c.tag, 100, 380, 880, 60, 36, { ...white, weight: 700 })] : []),
    head(c.title, 100, 460, 880, 420, 104, white),
    text(c.presenter, 400, 1130, 580, 60, 30, white), text(b.hashtag, 400, 1230, 580, 50, 26, white),
  ] };
  if (c.kind === "image") return [cover];
  const pages = paginate(sections(c.body), 2).map((group, i): Page => {
    const v = i % 3;
    if (v === 0) {
      // بطاقة بيضاء فوق التدرج
      return { bgImage: GRAD, els: [light(b, 820, 50, 180, 105), rect(70, 200, 940, 990, "#ffffff", { radius: 48 }),
        ...group.flatMap((s, k) => { const y = 260 + k * 470; return [head(s.h || c.title, 130, y, 820, 130, 48, { fill: "primary" }), rect(850, y + 142, 100, 8, "secondary"), text(joined(s), 130, y + 180, 820, 250, 36, { lh: 1.85 })]; }),
        ...footer(b, "#ffffff")] };
    }
    if (v === 1) {
      // شريط متدرج جانبي ومحتوى على الأبيض
      const els: El[] = [pic(GRAD2, 720, 0, 360, 1350), light(b, 800, 60), head(String(i + 1).padStart(2, "0"), 760, 1060, 280, 160, 130, { align: "center", ...white }),
        ...group.flatMap((s, k) => { const y = 200 + k * 500; return [head(s.h || c.title, 80, y, 580, 170, 48, { fill: "primary" }), text(joined(s), 80, y + 190, 580, 270, 34, { lh: 1.85 })]; })];
      return { bg: "#ffffff", els };
    }
    // متدرج كامل ونص أبيض
    return { bgImage: GRAD, els: [light(b, 80, 60), tri(760, 960, 420, 470, "#ffffff", { opacity: 0.13, rot: 180 }),
      ...group.flatMap((s, k) => { const y = 280 + k * 420; return [head(s.h || c.title, 120, y, 840, 130, 54, white), rect(860, y + 140, 100, 8, "#ffffff"), text(joined(s), 120, y + 175, 840, 200, 36, { ...white, lh: 1.85 })]; }),
      ...footer(b, "#ffffff")] };
  });
  return [cover, ...pages, { bgImage: GRAD2, els: [
    light(b, 415, 130, 250, 150), head(quoteOf(c), 120, 440, 840, 340, 76, { align: "center", ...white }),
    rect(240, 880, 600, 110, "#ffffff", { radius: 55 }), text(c.closing, 270, 908, 540, 60, 30, { align: "center", fill: "#087d54", weight: 700 }),
    text(b.handle, 240, 1040, 600, 60, 34, { align: "center", ...white }), text(b.hashtag, 240, 1230, 600, 50, 26, { align: "center", ...white }),
  ] }];
};

/* ───── النشرة: بشكل النشرة في الموقع ───── */
const newsletter: Make = (c, b) => {
  const bar = (): El[] => [rect(0, 1240, 1080, 110, "fg"), text(`اشترك في نشرة ${b.name}`, 480, 1272, 540, 50, 28, { fill: "bg", weight: 700 }), text(b.handle, 60, 1272, 380, 50, 28, { fill: "bg", align: "left" })];
  const header = (): El[] => [rect(0, 0, 1080, 170, "soft"), rect(0, 170, 1080, 9, "primary"), logo(820, 30, 200, 110), text([c.presenter, c.date].filter(Boolean).join("، "), 60, 62, 560, 50, 26, { align: "left" })];

  const pages: El[][] = [];
  let els: El[] = [], y = 0, heads = 0;
  const open = () => {
    const i = pages.length;
    // ترويسة كاملة في الأولى، وشريط جانبي يتبدل مكانه فيما بعدها
    els = i === 0 ? [...header(), ...bar()]
      : [i % 2 ? rect(1040, 0, 40, 1240, "primary") : rect(0, 0, 40, 1240, "secondary"), logo(i % 2 ? 80 : 800, 40, 180, 100),
        text(c.title, i % 2 ? 420 : 100, 66, 560, 50, 26, { align: i % 2 ? "right" : "left", fill: "primary", weight: 700 }), rect(80, 160, 920, 3, "primary", { opacity: 0.3 }), ...bar()];
    pages.push(els);
    y = i === 0 ? 225 : 200;
    heads = 0;
  };
  open();
  if (c.kind === "image" || c.cover === "") {
    const titleH = lines(c.title, 54, 920) * 80;
    els.push(head(c.title, 80, y, 920, titleH, 54));
    y += titleH + 30;
  }
  for (const bl of blocks(c.body)) {
    const size = bl.t === "h" ? 40 : bl.t === "q" ? 36 : 32;
    const w = bl.t === "p" || bl.t === "h" ? 920 : 875;
    const height = Math.round(lines(bl.s, size, w) * size * 1.8);
    // العنوان لا يبقى وحده في ذيل الصفحة
    // في الشرائح: نقطتان لكل صفحة حتى يتنفس النص ويتبدل التصميم
    if (y + height + (bl.t === "h" ? 130 : 0) > 1210 || (c.kind === "slides" && bl.t === "h" && heads === 2)) open();
    if (bl.t === "h") heads++;
    if (bl.t === "h") els.push(head(bl.s, 80, y, w, height, size, { fill: "primary", lh: 1.7, weight: 700 }));
    else if (bl.t === "q") els.push(rect(80, y - 10, 920, height + 20, "soft", { radius: 20 }), rect(980, y - 10, 12, height + 20, "accent"), text(bl.s, 110, y, w - 20, height, size, { weight: 700, lh: 1.8 }));
    else if (bl.t === "li") els.push(rect(976, y + 22, 13, 13, "primary", { radius: 7 }), text(bl.s, 80, y, w, height, size, { lh: 1.8 }));
    else els.push(text(bl.s, 80, y, w, height, size, { lh: 1.8 }));
    y += height + 18;
  }
  const content = pages.map((e) => ({ bg: "#ffffff", els: e }));
  if (c.kind === "image") return [content[0]];
  return [
    { bg: "#ffffff", els: [...header(), ...frame(c.cover, 80, 230, 920, 520, { radius: 32 }), ...pill(c.tag, 1000, 800), head(c.title, 80, 890, 920, 300, 78, { fill: "primary" }), ...bar()] },
    ...content,
    { bg: "#ffffff", els: [...header(), text("في الختام", 80, 330, 920, 60, 34, { align: "center", fill: "primary", weight: 700 }),
      head(quoteOf(c), 120, 420, 840, 340, 66, { align: "center" }), rect(480, 800, 120, 10, "secondary"),
      text(c.closing, 140, 850, 800, 110, 34, { align: "center" }), ...pill(`اشترك ${b.handle}`, 760, 1010, 34), ...bar()] },
  ];
};

/* ───── مجلة ───── */
const magazine: Make = (c, b) => {
  const foot = (): El[] => [rect(90, 1210, 900, 2, "fg", { opacity: 0.25 }), logo(870, 1230, 120, 80), text(b.handle, 90, 1250, 360, 46, 24, { align: "left" })];
  const single = (): El[] => [
    rect(56, 56, 470, 650, "secondary"), rect(76, 76, 430, 610, "#ffffff"), ...frame(c.cover, 92, 92, 398, 578),
    text(c.tag, 580, 110, 410, 50, 30, { fill: "primary", weight: 700 }), head(c.title, 570, 180, 420, 420, 72), rect(900, 640, 90, 10, "secondary"),
    ...sections(c.body).slice(0, 2).flatMap((s, k) => { const x = k ? 90 : 560; return [head(s.h || c.tag, x, 770, 430, 120, 36, { fill: "primary" }), text(joined(s), x, 905, 430, 280, 30, { lh: 1.85 })]; }),
    ...foot(),
  ];
  if (c.kind === "image") return [{ bg: "#ffffff", els: single() }];
  const cover: Page = { bg: "#ffffff", els: [
    ...frame(c.cover, 0, 0, 1080, 900), rect(60, 60, 270, 150, "#ffffff"), logo(85, 75, 220, 120),
    rect(90, 760, 900, 440, "#ffffff"), rect(90, 760, 900, 14, "primary"),
    text(c.tag, 140, 810, 800, 55, 32, { fill: "primary", weight: 700 }), head(c.title, 140, 875, 800, 280, 78),
    text(b.hashtag, 540, 1250, 450, 46, 24, { fill: "primary" }), text(b.handle, 90, 1250, 360, 46, 24, { align: "left" }),
  ] };
  const pages = paginate(sections(c.body), 2, 300).map((group, i): Page => {
    const [a, z] = group, v = i % 3;
    let els: El[];
    if (v === 0) {
      // صورة طويلة على جانب والنص بجانبها
      els = [...frame(c.cover, 0, 0, 440, 1180), head(a.h || c.title, 500, 120, 490, 190, 54, { fill: "primary" }), rect(890, 330, 100, 10, "secondary"), text(joined(a), 500, 370, 490, 300, 32, { lh: 1.85 }),
        ...(z ? [head(z.h || c.tag, 500, 720, 490, 100, 38, { fill: "primary" }), text(joined(z), 500, 835, 490, 320, 30, { lh: 1.85 })] : [])];
    } else if (v === 1) {
      // رقم كبير وعمودان
      els = [head(String(i + 1).padStart(2, "0"), 90, 60, 360, 230, 180, { fill: "secondary", align: "left" }), head(c.title, 480, 110, 510, 170, 42), rect(90, 320, 900, 10, "fg"),
        ...group.flatMap((s, k) => { const x = k ? 90 : 560; return [head(s.h || c.tag, x, 390, 430, 140, 44, { fill: "primary" }), text(joined(s), x, 550, 430, 590, 33, { lh: 1.9 })]; }),
        rect(539, 400, 2, 740, "fg", { opacity: 0.2 })];
    } else {
      // اقتباس في إطار
      els = [rect(60, 60, 960, 500, "primary"), head(a.h || c.title, 130, 150, 820, 150, 60, { ...white, align: "center" }), text(joined(a), 150, 320, 780, 200, 34, { ...white, align: "center", lh: 1.8 }),
        ...(z ? [rect(90, 640, 380, 500, "soft"), tri(190, 770, 190, 215, "secondary"), head(z.h || c.tag, 520, 660, 470, 130, 44, { fill: "primary" }), text(joined(z), 520, 820, 470, 320, 32, { lh: 1.85 })] : [tri(440, 720, 230, 260, "secondary")])];
    }
    return { bg: "#ffffff", els: [...(i % 2 && v !== 1 ? mirror(els) : els), ...foot()] };
  });
  return [cover, ...pages, { bg: "#ffffff", els: [
    rect(56, 56, 968, 1238, "secondary"), rect(80, 80, 920, 1190, "#ffffff"), logo(440, 160, 200, 120),
    head(quoteOf(c), 150, 420, 780, 380, 72, { align: "center", fill: "primary" }), rect(490, 850, 100, 10, "secondary"),
    text(c.closing, 150, 900, 780, 120, 34, { align: "center" }), text(b.handle, 150, 1060, 780, 60, 34, { align: "center", weight: 700 }), text(b.hashtag, 150, 1170, 780, 50, 26, { align: "center", fill: "primary" }),
  ] }];
};

/* ───── قصاصات ───── */
const PAPER = "#ece5d6", INK = "#1d241f";
const tape = (x: number, y: number, rot: number, w = 190) => rect(x, y, w, 54, "secondary", { opacity: 0.6, rot });
/** إطار صورة فورية: ورقة بيضاء بهامش سفلي عريض، ومكان الصورة داخلها، وشريط لاصق */
const polaroid = (src: string, x: number, y: number, w: number, h: number, rot: number, caption = ""): El[] => [
  rect(x + 12, y + 18, w, h, "#000000", { rot, opacity: 0.12, radius: 6 }),
  rect(x, y, w, h, "#ffffff", { rot, radius: 6 }),
  ...frame(src, x + 28, y + 28, w - 56, h - 130, { rot }),
  ...(caption ? [text(caption, x + 30, y + h - 82, w - 60, 52, 28, { align: "center", fill: INK, rot, weight: 700 })] : []),
  tape(x + w / 2 - 95, y - 26, rot - 3),
];
const note = (s: Section, fallback: string, x: number, y: number, w: number, h: number, rot: number, bg = "#ffffff"): El[] => [
  rect(x, y, w, h, bg, { rot, radius: 8 }),
  head(s.h || fallback, x + 30, y + 22, w - 60, 100, 34, { fill: "primary", rot }),
  text(joined(s), x + 30, y + 125, w - 60, h - 150, 29, { fill: INK, rot }),
];
const scrap: Make = (c, b) => {
  const title = (y: number, h: number, size: number): El[] => [rect(70, y, 940, h, "#ffffff", { rot: -1.5 }), tape(440, y - 28, 3, 200), head(c.title, 110, y + 40, 860, h - 70, size, { align: "center", fill: INK, rot: -1.5 })];
  const sign = (): El[] => [...pill(c.tag, 990, 1225, 28), text(b.handle, 90, 1240, 360, 46, 24, { align: "left", fill: INK })];
  if (c.kind === "image")
    return [{ bg: PAPER, els: [...title(80, 250, 66), ...polaroid(c.cover, 70, 400, 450, 580, -4, c.presenter),
      ...sections(c.body).slice(0, 3).flatMap((s, k) => note(s, c.tag, 555, 390 + k * 270, 455, 250, k % 2 ? -1.8 : 1.8, k % 2 ? "soft" : "#ffffff")),
      logo(160, 1040, 250, 150), ...sign()] }];

  const cover: Page = { bg: PAPER, els: [
    logo(770, 50, 240, 140), ...pill(c.tag, 380, 90, 34),
    ...polaroid(c.cover, 190, 260, 700, 720, -3, c.presenter), tri(860, 820, 150, 170, "secondary", { rot: 12 }), oval(70, 300, 110, 110, "primary", { opacity: 0.9 }),
    ...title(1010, 250, 70).map((e) => e), text(b.handle, 90, 1285, 360, 46, 22, { align: "left", fill: INK }),
  ] };
  const pages = paginate(sections(c.body), 2, 240).map((group, i): Page => {
    const [a, z] = group, v = i % 3;
    let els: El[];
    if (v === 0) els = [...polaroid(c.cover, 60, 110, 470, 600, -4), ...note(a, c.tag, 560, 180, 460, 460, 2), ...(z ? note(z, c.tag, 120, 780, 840, 360, -1.5, "soft") : []), tape(760, 150, 8, 150)];
    else if (v === 1) els = [...group.flatMap((s, k) => note(s, c.tag, k ? 90 : 210, 110 + k * 420, 780, 380, k ? -2 : 2, k ? "soft" : "#ffffff")), ...polaroid("", 360, 900, 360, 320, 3), tape(760, 90, 12), tape(80, 500, -10)];
    else els = [rect(70, 90, 940, 130, "primary", { rot: 1.5 }), head(c.title, 100, 118, 880, 90, 40, { ...white, align: "center", rot: 1.5 }), ...note(a, c.tag, 90, 300, 520, 440, -2), ...polaroid("", 640, 340, 380, 470, 5), ...(z ? note(z, c.tag, 320, 830, 690, 340, 1.5, "soft") : []), tri(100, 900, 160, 180, "secondary", { rot: -15 })];
    return { bg: PAPER, els: [...(i % 2 && v !== 2 ? mirror(els) : els), ...sign()] };
  });
  return [cover, ...pages, { bg: PAPER, els: [
    rect(90, 190, 900, 800, "#ffffff", { rot: 2 }), tape(430, 160, -4, 220),
    head(quoteOf(c), 160, 330, 760, 380, 68, { align: "center", fill: "primary", rot: 2 }), text(c.closing, 170, 760, 740, 130, 34, { align: "center", fill: INK, rot: 2 }),
    rect(260, 1040, 560, 100, "secondary", { rot: -2, radius: 12 }), text(`تابعونا ${b.handle}`, 280, 1062, 520, 60, 32, { align: "center", fill: INK, weight: 700, rot: -2 }),
    logo(440, 1180, 200, 110), tri(850, 1030, 140, 160, "primary", { rot: 20 }),
  ] }];
};

/* ───── ترتيبات إضافية للجلسة ───── */
const when = (c: Content, sep: string) => [c.date && `📅 ${c.date}`, c.time && `🕕 ${c.time}`, c.place && `📍 ${c.place}`].filter(Boolean).join(sep);
/** شخص بمثلثه: المكان والاتجاه فقط، والنص يوضع حسب الترتيب */
const person = (photo: string, x: number, y: number, w: number, h: number, toLeft = false): El[] => [
  tri(x, y, w, h, "secondary", { ...(toLeft ? { rot: 180 } : {}), ...(photo ? {} : { slot: "pop" as const }) }),
  ...(photo ? [pic(photo, x, y - 70, w, h + 70, { mask: toLeft ? "pop-left" : "pop" })] : []),
];
const about = (role: string, name: string, bio: string, x: number, y: number, w: number): El[] => [
  ...pill(role, x + w, y, 24),
  head(name, x, y + 60, w, 65, 40),
  text(bio, x, y + 128, w, 80, 24, { lh: 1.5 }),
];
const opener = (c: Content): El[] => [logo(70, 60), ...pill(SESSION, 990, 190), head(c.title, 100, 270, 890, 165, 58, { fill: "primary" })];
/** الضيف فوق يمين، والمحاور تحت يسار */
const diagonal = (c: Content, b: Identity): Page => ({ bgImage: GLOW, els: [
  ...opener(c),
  ...person(c.photo, 570, 500, 460, 390, true), ...about("الضيف", c.presenter, c.bio, 80, 580, 450),
  ...person(c.hostPhoto, 50, 900, 400, 320), ...about("المحاور", c.host, c.hostBio, 500, 920, 490),
  text(when(c, "   "), 470, 1175, 520, 70, 22, { fill: "primary", weight: 700 }),
  ...footer(b),
] });
/** الضيف كبير، والمحاور أصغر بجانبه */
const focus = (c: Content, b: Identity): Page => ({ bgImage: GLOW, els: [
  ...opener(c),
  ...person(c.photo, 40, 560, 540, 600), ...about("الضيف", c.presenter, c.bio, 610, 470, 380),
  ...person(c.hostPhoto, 760, 800, 230, 240), ...about("المحاور", c.host, c.hostBio, 610, 1050, 380).slice(0, 3),
  text(when(c, "\n"), 360, 1090, 240, 140, 22, { fill: "primary", weight: 700, lh: 1.7 }),
  ...footer(b),
] });
const sessionWith = (cover: (c: Content, b: Identity) => Page): Make => (c, b) =>
  c.kind === "image" ? [cover(c, b)] : [cover(c, b), ...agenda(c, b, "محاور الجلسة"), invitation(c, b, [c.presenter, c.host].filter(Boolean).join("  |  "))];

/* ───── رحلة ريادي: محطات من رحلة الضيف ───── */
export type Station = { year: string; title: string; text: string };
/** كل سطر محطة: السنة | العنوان | الوصف، والسنة والوصف اختياريان */
export const stationsOf = (raw: string): Station[] =>
  raw.split("\n").map((l) => l.split("|").map((p) => p.trim())).filter((p) => p.some(Boolean)).map((p) =>
    p.length >= 3 ? { year: p[0], title: p[1], text: p.slice(2).join(" ") } : p.length === 2 ? { year: p[0], title: p[1], text: "" } : { year: "", title: p[0], text: "" });

const brandOfProgram = (c: Content, x: number, y: number, w: number, h: number): El[] =>
  c.programLogo ? [pic(c.programLogo, x, y, w, h, { contain: true })] : [head(c.program, x, y, w, h, Math.round(h * 0.6), { align: "center", fill: "primary" })];

const journey: Make = (c, b) => {
  const list = stationsOf(c.stations);
  const shown = list.slice(0, 5);
  const gap = shown.length > 1 ? Math.min(140, 560 / (shown.length - 1)) : 0;
  const cover: Page = { bgImage: GLOW, els: [
    logo(70, 60), ...pill("جلسة حوارية", 990, 90, 26),
    ...brandOfProgram(c, 90, 190, 900, 170),
    head(c.title, 90, 375, 900, 70, 36, { align: "center" }),
    // خط الرحلة على اليمين ومحطاته
    ...(shown.length > 1 ? [rect(952, 520, 8, gap * (shown.length - 1), "secondary", { radius: 4 })] : []),
    ...shown.flatMap((s, i) => {
      const y = 490 + i * gap;
      return [oval(924, y, 64, 64, i === shown.length - 1 ? "primary" : "secondary"), head(String(i + 1), 924, y + 8, 64, 46, 28, { align: "center", ...(i === shown.length - 1 ? white : { fill: "#0b111f" }) }),
        head(s.title, 560, y - 4, 340, 50, 30, { fill: "primary" }), text(s.year, 560, y + 46, 340, 38, 22)];
    }),
    ...person(c.photo, 40, 570, 470, 520),
    head(c.presenter, 60, 1105, 450, 55, 34, { align: "center" }),
    text(c.bio, 60, 1165, 450, 50, 22, { align: "center" }),
    text(when(c, "\n"), 560, 1135, 430, 120, 22, { fill: "primary", weight: 700, lh: 1.6 }),
    ...footer(b),
  ] };
  if (c.kind === "image") return [cover];
  const pages = list.map((s, i): Page => {
    // شريط الرحلة يمتد في كل صفحة، من اليمين إلى اليسار، والمحطة الحالية أكبر
    const step = list.length > 1 ? 840 / (list.length - 1) : 0;
    const road: El[] = [rect(0, 1130, 1080, 8, "secondary", { opacity: 0.5 }), rect(960 - i * step, 1130, 120 + i * step, 8, "primary"),
      ...list.map((_, k) => { const d = k === i ? 56 : 30; return oval(960 - k * step - d / 2, 1134 - d / 2, d, d, k <= i ? "primary" : "secondary"); })];
    const body: El[] = [
      head(String(i + 1).padStart(2, "0"), 90, 200, 420, 240, 200, { align: "left", fill: "secondary" }),
      ...pill(`المحطة ${i + 1}`, 990, 240, 30),
      ...(s.year ? [head(s.year, 560, 340, 430, 90, 60, { fill: "fg" })] : []),
      head(s.title, 90, 480, 900, 220, 82, { fill: "primary" }),
      rect(870, 730, 120, 10, "secondary", { radius: 5 }),
      text(s.text, 90, 780, 900, 280, 40, { lh: 1.8 }),
    ];
    return { bgImage: GLOW, els: [logo(i % 2 ? 820 : 70, 50, 180, 105), ...body, ...road, ...footer(b)] };
  });
  return [cover, ...pages, invitation({ ...c, title: c.program }, b, [c.presenter, c.host].filter(Boolean).join("  |  "))];
};

/* ───── ورشة: تذكرة (التصميم الثاني) ───── */
function ticket(c: Content, b: Identity): Page {
  const topics = sections(c.body).map((s) => s.h || s.lines[0]).filter(Boolean).slice(0, 4);
  const edge = Array.from({ length: 22 }, (_, i) => oval(i * 50 - 2, 782, 36, 36, "#ffffff"));
  const facts = [c.date, c.time, c.place].filter(Boolean);
  const cell = 860 / Math.max(1, facts.length);
  return { bg: "#ffffff", els: [
    pic(GRAD2, 0, 0, 1080, 800), ...edge,
    light(b, 780, 50), ...pill(c.event, 990, 210, 30, "#ffffff", "#087d54"),
    head(c.title, 500, 300, 490, 330, 68, white),
    head(c.presenter, 500, 645, 490, 60, 38, white), text(c.bio, 500, 708, 490, 70, 23, { ...white, lh: 1.4 }),
    tri(30, 330, 450, 450, "#ffffff", c.photo ? { opacity: 0.9 } : { opacity: 0.9, slot: "pop" }),
    ...(c.photo ? [pic(c.photo, 30, 250, 450, 532, { mask: "pop" })] : []),
    ...(topics.length ? [head("محاور الورشة", 90, 840, 900, 60, 34, { fill: "primary" })] : []),
    ...topics.flatMap((t, i) => {
      const x = i % 2 ? 90 : 550, y = 915 + Math.floor(i / 2) * 106;
      return [rect(x, y, 440, 92, "soft", { radius: 22 }), text(t, x + 20, y + 28, 400, 60, 25, { weight: 700, align: "center", lh: 1.35 })];
    }),
    ...(facts.length ? [rect(90, 1140, 900, 100, "primary", { radius: 24 })] : []),
    ...facts.map((f, i) => text(f, Math.round(990 - (i + 1) * cell), 1166, Math.round(cell), 50, 26, { ...white, align: "center", weight: 700 })),
    ...footer(b),
  ] };
}
/** محاور الورشة: شريط متدرج أعلى الصفحة، وبطاقة لكل محور */
const ticketAgenda = (c: Content, b: Identity): Page[] =>
  paginate(sections(c.body), 2).map((group, i) => ({ bg: "#ffffff", els: [
    pic(GRAD2, 0, 0, 1080, 260), light(b, 80, 70), head(c.event, 440, 95, 550, 80, 46, white),
    ...group.flatMap((s, k) => {
      const y = 320 + k * 450;
      return [rect(90, y, 900, 410, "soft", { radius: 40 }), head(String(i * 2 + k + 1).padStart(2, "0"), 120, y + 30, 220, 130, 90, { fill: "secondary", align: "left" }),
        head(s.h || c.title, 370, y + 50, 580, 130, 42, { fill: "primary" }), text(joined(s), 130, y + 205, 820, 180, 33, { lh: 1.75 })];
    }),
    ...footer(b),
  ] }));
const workshopTicket: Make = (c, b) => (c.kind === "image" ? [ticket(c, b)] : [ticket(c, b), ...ticketAgenda(c, b), invitation(c, b)]);

/* ───── قصاصات مطوّرة: ورق ممزق ودبابيس وأختام وشريط فيلم ───── */
const KRAFT = "#d9c8a9", CARD = "#fbf8f0";
const pin = (x: number, y: number): El[] => [oval(x + 5, y + 9, 46, 46, "#000000", { opacity: 0.18 }), oval(x, y, 46, 46, "primary"), oval(x + 11, y + 9, 13, 13, "#ffffff", { opacity: 0.8 })];
/** ختم دائري بكلمة */
const stamp = (t: string, x: number, y: number, d = 190): El[] =>
  t ? [oval(x, y, d, d, "primary"), oval(x + 10, y + 10, d - 20, d - 20, CARD), oval(x + 20, y + 20, d - 40, d - 40, "soft"), head(t, x + 28, y + d / 2 - 30, d - 56, 60, 30, { align: "center", fill: "primary", rot: -12 })] : [];
/** حافة ممزقة: دوائر بلون الورقة على أعلاها */
const torn = (x: number, y: number, w: number, fill: string): El[] =>
  Array.from({ length: Math.floor(w / 30) }, (_, i) => { const d = 24 + ((i * 7) % 5) * 5; return oval(x + i * 30, y - d / 2 + ((i * 3) % 4), d, d, fill); });
/** بطاقة مسطرة */
const ruled = (x: number, y: number, w: number, h: number): El[] => [
  rect(x + 10, y + 14, w, h, "#000000", { opacity: 0.12, radius: 10 }), rect(x, y, w, h, CARD, { radius: 10 }),
  ...Array.from({ length: Math.floor((h - 120) / 72) }, (_, i) => rect(x + 30, y + 110 + i * 72, w - 60, 2, "primary", { opacity: 0.16 })),
  rect(x + w - 66, y + 20, 3, h - 40, "secondary", { opacity: 0.7 }),
];
/** صورة داخل شريط فيلم */
const film = (src: string, x: number, y: number, w: number, h: number): El[] => {
  const holes = Math.floor((w - 20) / 56);
  return [rect(x, y, w, h, INK, { radius: 14 }),
    ...Array.from({ length: holes }, (_, i) => [rect(x + 22 + i * 56, y + 16, 28, 22, CARD, { radius: 5 }), rect(x + 22 + i * 56, y + h - 38, 28, 22, CARD, { radius: 5 })]).flat(),
    ...frame(src, x + 30, y + 58, w - 60, h - 116)];
};
const scrapPlus: Make = (c, b) => {
  const sign = (): El[] => [logo(820, 1226, 170, 100), text(b.handle, 90, 1255, 360, 46, 24, { align: "left", fill: INK })];
  const banner = (y: number, h: number, size: number): El[] => [
    rect(70, y, 940, h, CARD, { rot: 1.2 }), ...torn(76, y, 928, CARD),
    rect(220, y + h - 66, 640, 34, "secondary", { opacity: 0.45, rot: -1 }),
    head(c.title, 110, y + 28, 860, h - 44, size, { align: "center", fill: INK, rot: 1.2 }),
  ];
  const cover = (): Page => ({ bg: KRAFT, els: [
    rect(250, 190, 660, 730, CARD, { rot: 7, radius: 6 }), rect(160, 210, 660, 730, "soft", { rot: -8, radius: 6 }),
    ...polaroid(c.cover, 200, 210, 680, 750, -2, c.presenter), ...pin(190, 240), ...pin(850, 880),
    ...stamp(c.tag, 60, 40), ...banner(1000, 220, 64), ...sign(),
  ] });
  if (c.kind === "image")
    return [{ bg: KRAFT, els: [
      ...stamp(c.tag, 60, 40, 170), ...banner(240, 230, 62),
      ...polaroid(c.cover, 590, 540, 420, 560, 4, c.presenter),
      ...sections(c.body).slice(0, 3).flatMap((s, k) => { const y = 525 + k * 232; return [rect(70, y, 480, 212, CARD, { rot: k % 2 ? 1.5 : -1.5, radius: 8 }), ...pin(505, y - 14),
        head(s.h || c.tag, 100, y + 20, 390, 60, 30, { fill: "primary" }), text(joined(s), 100, y + 88, 420, 110, 25, { fill: INK, lh: 1.5 })]; }),
      ...sign(),
    ] }];
  const pages = paginate(sections(c.body), 2, 240).map((group, i): Page => {
    const v = i % 3;
    let els: El[];
    if (v === 0)
      els = [...ruled(80, 120, 920, 1060), rect(430, 95, 220, 54, "secondary", { opacity: 0.6, rot: -3 }), ...stamp(String(i + 1), 110, 960, 160),
        ...group.flatMap((s, k) => { const y = 200 + k * 440; return [head(s.h || c.title, 150, y, 750, 130, 46, { fill: "primary" }), text(joined(s), 150, y + 150, 750, 250, 35, { fill: INK, lh: 2.05 })]; })];
    else if (v === 1)
      els = group.flatMap((s, k) => { const x = k ? 80 : 230, y = 120 + k * 540, rot = k ? -2.5 : 2.5;
        return [rect(x + 12, y + 16, 770, 480, "#000000", { rot, opacity: 0.12 }), rect(x, y, 770, 480, k ? "soft" : CARD, { rot }), ...pin(x + 362, y - 16),
          head(s.h || c.title, x + 50, y + 60, 670, 130, 44, { fill: "primary", rot }), text(joined(s), x + 50, y + 210, 670, 230, 34, { fill: INK, rot, lh: 1.7 })]; });
    else
      els = [...film(c.cover, 60, 70, 960, 470), rect(70, 610, 940, 580, CARD, { rot: -0.8 }), ...torn(76, 610, 928, CARD),
        ...group.flatMap((s, k) => { const y = 650 + k * 265; return [head(s.h || c.title, 120, y, 840, 70, 38, { fill: "primary" }), text(joined(s), 120, y + 80, 840, 165, 31, { fill: INK, lh: 1.65 })]; })];
    return { bg: KRAFT, els: [...els, ...sign()] };
  });
  return [cover(), ...pages, { bg: KRAFT, els: [
    rect(110, 210, 860, 880, "#000000", { rot: -2, opacity: 0.12 }), rect(90, 190, 860, 880, CARD, { rot: -2 }),
    ...pin(140, 220), ...pin(870, 195), ...stamp("شكراً", 440, 90),
    head(quoteOf(c), 160, 360, 730, 380, 66, { align: "center", fill: "primary", rot: -2 }),
    rect(290, 765, 500, 12, "secondary", { opacity: 0.6, rot: -2 }),
    text(c.closing, 170, 810, 710, 120, 34, { align: "center", fill: INK, rot: -2 }),
    rect(250, 960, 540, 90, "secondary", { radius: 12, rot: -2 }), text(`تابعونا ${b.handle}`, 270, 980, 500, 55, 30, { align: "center", fill: INK, weight: 700, rot: -2 }),
    logo(440, 1150, 200, 110),
  ] }];
};

/* ───── أرشيف: دفتر قصاصات ومجلة مستقلة ───── */
// ألوان هوية رواد بأدوارها، فتتبدل في الصفحات ذات الهوية الأخرى
const AINK = "#0b111f", BRICK = "primary", MOSS = "primary", SLATE = "fg";
const art = (name: string) => `/rowad/archive/${name}`;
/** ورق ممزق أو قصاصة جريدة أو شريط */
const scrapOf = (name: string, x: number, y: number, w: number, h: number, rot = 0, o: O = {}) => pic(art(name), x, y, w, h, { stretch: true, rot, ...o });
const strip = (x: number, y: number, rot: number, w = 190) => scrapOf("tape.png", x, y, w, 56, rot);
const serif = (t: string, x: number, y: number, w: number, h: number, size: number, o: O = {}) => text(t, x, y, w, h, size, { font: "head", weight: 800, fill: AINK, lh: 1.4, ...o });
const prose = (t: string, x: number, y: number, w: number, h: number, size: number, o: O = {}) => serif(t, x, y, w, h, size, { font: "body", weight: 500, lh: 1.75, ...o });
const scribble = (t: string, x: number, y: number, w: number, h: number, size: number, rot: number, o: O = {}) => text(t, x, y, w, h, size, { font: "hand", weight: 700, fill: BRICK, rot, align: "center", lh: 1.5, ...o });
const line = (x: number, y: number, w: number, h = 2, o: O = {}) => rect(x, y, w, h, AINK, o);
/** صورة مطبوعة بحافة بيضاء ومعالجة أرشيفية */
const print = (src: string, x: number, y: number, w: number, h: number, rot: number): El[] => [
  rect(x + 8, y + 14, w, h, "#000000", { rot, opacity: 0.16 }), rect(x, y, w, h, "#fbfdfb", { rot }),
  ...frame(src, x + 20, y + 20, w - 40, h - 40, { rot, tone: "archive" }),
];
const archive: Make = (c, b) => {
  const parts = sections(c.body);
  const folio = (page: string): El[] => [line(70, 150, 940, 3), line(70, 159, 940, 1),
    logo(830, 38, 180, 96), serif([c.tag, c.date].filter(Boolean).join("، "), 70, 100, 480, 42, 26, { font: "body", weight: 500, align: "left" }),
    ...(page ? [serif(page, 500, 98, 80, 46, 30, { align: "center", fill: BRICK })] : [])];
  const foot = (): El[] => [line(70, 1262, 940, 1), serif(b.handle, 70, 1274, 360, 40, 24, { font: "body", weight: 500, align: "left" }), serif(b.hashtag, 590, 1274, 420, 40, 24, { font: "body", weight: 700, fill: BRICK })];
  const page = (els: El[]): Page => ({ bgImage: art("paper.jpg"), bg: "#eef3ee", els });
  const collage = (single: boolean): Page => page([
    ...folio(""),
    scrapOf("news.png", 34, 190, 470, single ? 470 : 650, -6),
    ...print(c.cover, 300, 215, 690, single ? 500 : 630, 2.5),
    strip(560, 190, -4), strip(250, single ? 660 : 790, 38, 160),
    scribble(c.presenter ? `بقلم ${c.presenter}` : "من الأرشيف", 40, single ? 672 : 860, 300, 76, single ? 34 : 40, -6),
    ...(single
      ? [serif(c.title, 70, 760, 940, 200, 84, { lh: 1.35 }), line(70, 975, 940, 2),
        ...parts.slice(0, 3).flatMap((s, k) => { const x = 710 - k * 320; return [
          serif(s.h || c.tag, x, 995, 300, 60, 31, { fill: BRICK }), prose(joined(s), x, 1060, 300, 185, 25),
          ...(k < 2 ? [line(x - 12, 1000, 1, 235, { opacity: 0.6 })] : [])]; })]
      : [serif(c.title, 130, 930, 880, 310, 118, { lh: 1.3 }), rect(1030, 945, 8, 280, BRICK)]),
    ...foot(),
  ]);
  if (c.kind === "image") return [collage(true)];
  const pages = paginate(parts, 2, 240).map((group, i): Page => {
    const v = i % 3, n = String(i + 2);
    const [a, z] = group;
    let els: El[];
    if (v === 0)
      // عمود هامش ضيق يميناً، ومتن عريض
      els = [line(820, 200, 2, 1000, { opacity: 0.6 }),
        ...group.flatMap((s, k) => { const y = 215 + k * 450; return [
          serif(String(i * 2 + k + 1), 850, y - 25, 160, 190, 140, { fill: BRICK, align: "center" }),
          serif(s.h || c.title, 80, y, 710, 125, 54), prose(joined(s), 80, y + 145, 710, 260, 44)]; }),
        scrapOf("news.png", 846, 900, 190, 270, 5), strip(856, 884, -8, 150),
        scrapOf("scrap-olive.png", 60, 1110, 420, 130, -2), scribble("ملاحظة في الهامش", 100, 1142, 340, 66, 34, -2, { fill: AINK })];
    else if (v === 1)
      // صورة مائلة مع قصاصتين متداخلتين
      els = [...print(c.cover, 60, 200, 400, 480, -4), strip(180, 182, 3, 170),
        scrapOf("scrap-cream.png", 430, 230, 620, 500, 1.5), serif(a.h || c.title, 490, 290, 500, 130, 46, { fill: MOSS, rot: 1.5 }), prose(joined(a), 490, 430, 500, 250, 40, { rot: 1.5 }),
        ...(z ? [scrapOf("scrap-kraft.png", 50, 720, 830, 510, -1.5), serif(z.h || c.title, 120, 780, 690, 110, 48, { rot: -1.5 }), prose(joined(z), 120, 900, 690, 270, 44, { rot: -1.5 }),
          scribble("تأمّلها", 870, 960, 180, 90, 44, 9)]
          : [scribble(quoteOf(c), 120, 820, 840, 260, 56, -3)])];
    else
      // عنوان عريض ثم عمودان بفاصل
      els = [serif(a.h || c.title, 80, 195, 920, 210, 76, { align: "center" }), line(340, 425, 400, 3, { fill: BRICK }),
        ...group.flatMap((s, k) => { const x = group.length > 1 ? (k ? 80 : 565) : 200, w = group.length > 1 ? 435 : 680; return [
          ...(k ? [serif(s.h || c.title, x, 465, w, 110, 40, { fill: SLATE })] : group.length > 1 ? [scribble("أولاً", x + w - 190, 465, 190, 80, 40, -5)] : []),
          prose(joined(s), x, group.length > 1 ? 590 : 500, w, group.length > 1 ? 300 : 380, group.length > 1 ? 38 : 48, group.length > 1 ? {} : { align: "center" })]; }),
        ...(group.length > 1 ? [line(540, 475, 1, 400)] : []),
        ...print(c.cover, 90, 915, 520, 320, -2), scrapOf("news.png", 680, 925, 310, 310, 4), strip(760, 905, -5, 150)];
    return page([...folio(n), ...els, ...foot()]);
  });
  return [collage(false), ...pages, page([
    ...folio(String(pages.length + 2)),
    scrapOf("news.png", 600, 205, 430, 520, 6),
    scrapOf("scrap-cream.png", 40, 300, 960, 700, -1.5),
    strip(110, 300, -32), strip(790, 960, -28),
    serif(quoteOf(c), 140, 400, 760, 360, 78, { align: "center", rot: -1.5, lh: 1.5 }),
    line(420, 795, 240, 3, { fill: BRICK, rot: -1.5 }),
    scribble(c.closing, 150, 830, 740, 120, 44, -1.5),
    scrapOf("scrap-kraft.png", 250, 1060, 580, 150, 2), serif(`تابعونا ${b.handle}`, 290, 1106, 500, 60, 34, { align: "center", rot: 2 }),
    ...foot(),
  ])];
};

export type Cat = "workshop" | "session" | "knowledge";
export const CATS: { id: Cat; name: string }[] = [
  { id: "workshop", name: "إعلان الورش" },
  { id: "session", name: "إعلان الجلسات" },
  { id: "knowledge", name: "المحتوى المعرفي" },
];
export const catOf = (family: string): Cat => TEMPLATES.find((t) => t.id === family)?.cat ?? "knowledge";

export const SAMPLES: Record<Cat, Content> = {
  knowledge: SAMPLE,
  workshop: { ...SAMPLE, title: "من الفكرة إلى أول عميل", body: "## فهم العميل\nمن هو، وما المشكلة التي يريد حلها\n\n## اختبار الفكرة\nتجربة صغيرة قبل أن تبني\n\n## العرض والتسعير\nكيف تقدّم منتجك بوضوح\n\n## أول عملية بيع\nخطوات عملية تبدأ بها هذا الأسبوع\n\n> ابدأ صغيراً وتعلّم بسرعة", closing: "سجّل مقعدك قبل اكتمال العدد" },
  session: { ...SAMPLE, title: "قصص من بدايات المشاريع", body: "## البداية\nكيف وُلدت الفكرة\n\n## التحديات\nأصعب قرار في الطريق\n\n## الدروس\nما كان سيفعله بشكل مختلف\n\n## أسئلة الحضور\nحوار مفتوح مع الضيف\n\n> كل رحلة تبدأ بخطوة", closing: "احضر واسأل الضيف مباشرة" },
};

/* ───── رحلة مهندس: قالب خاص بيزن، ألوانه من هويته ───── */
export const LESSON: Content = { ...SAMPLE, kind: "slides", tag: "الدرس الثاني", title: "كيف يعمل قادات بلدنا في عشرات المناصب بكفاءة مذهلة؟", presenter: "يزن القحطاني", date: "", photo: "", cover: "", closing: "شاركني: وش أكثر درس فادك في رحلتك؟", body: "أهلاً بك في رحلة مهندس.\nخلال هذه الرحلة سأشارك الدروس التي تعلمتها، لعلها تفيدك كطالب أو مهندس في بداياتك.\n١-الالتزام والانضباط في العمل\nتجد هؤلاء القيادات لديهم جداول أعمال واضحة ودقيقة، والتزام عال في أداء أعمالهم في وقتها المحدد." };

/** التوقيع: صورة الكاتب واسمه في شريط يلتصق باليمين */
const signature = (c: Content, fill: string, fg: string): El[] => [
  rect(700, 1165, 420, 112, fill, { radius: 56 }),
  ...(c.photo ? [pic(c.photo, 956, 1177, 88, 88, { radius: 44 })] : [oval(956, 1177, 88, 88, "accent")]),
  text("كتابة:", 730, 1180, 206, 38, 24, { fill: fg }),
  head(c.presenter, 730, 1216, 206, 48, 30, { fill: fg }),
];
const lesson: Make = (c) => {
  const photo = c.cover;
  const ink = photo ? "white" : "fg";
  // فوق الصورة طبقة من اللون الأساسي حتى يبقى النص مقروءاً
  const over = photo ? [pic(photo, 0, 0, 1080, 1350), rect(0, 0, 1080, 1350, "#241a14", { opacity: 0.68 })] : [];
  const title = (y: number, h: number, size: number): El[] => [
    ...pill("رحلة مهندس", 990, 90, 28, "primary", "#ffffff"),
    text(c.tag, 90, y, 900, 56, 34, { weight: 700, fill: photo ? "accent" : "secondary" }),
    head(c.title, 90, y + 66, 900, h, size, { fill: ink }),
    rect(90, y + h + 90, 900, 4, "accent"),
    ...(c.date ? [text(c.date, 90, y + h + 104, 900, 46, 26, { fill: ink })] : []),
  ];
  if (c.kind === "image") return [{ els: [...over, ...title(200, 270, 66), text(c.body, 90, 640, 900, 490, 36, { fill: ink, lh: 1.85 }), ...signature(c, "primary", "#ffffff")] }];
  const parts = chunks(c.body);
  return [
    { els: [...over, ...title(430, 420, 92), ...signature(c, "primary", "#ffffff")] },
    ...parts.map((p, i): Page => ({ els: [
      text(`${c.tag}`, 500, 90, 490, 48, 28, { weight: 700, fill: "secondary" }),
      text(`${i + 1} / ${parts.length}`, 90, 90, 300, 48, 28, { align: "left", fill: "secondary" }),
      rect(90, 160, 900, 3, "accent"),
      ...(p.h ? [head(p.h, 90, 230, 900, 180, 60, { fill: "primary" })] : []),
      ...(p.body ? [text(p.body, 90, p.h ? 450 : 250, 900, p.h ? 640 : 840, 46, { lh: 1.9 })] : []),
      ...signature(c, "soft", "fg"),
    ] })),
    { bg: "primary", els: [head(c.closing, 110, 420, 860, 360, 78, { align: "center", ...white }), text("رحلة مهندس", 110, 830, 860, 60, 34, { align: "center", ...white }), ...signature(c, "bg", "fg")] },
  ];
};

export const TEMPLATES: { id: string; cat: Cat; name: string; note: string; mode: Mode; make: Make; space?: string }[] = [
  { id: "lesson", cat: "knowledge", name: "رحلة مهندس", note: "دروس على شرائح بتوقيعك", mode: "light", make: lesson, space: "yazan" },
  { id: "workshop", cat: "workshop", name: "إعلان ورشة", note: "بصورة المقدّم مفرغة", mode: "light", make: workshop },
  { id: "workshop-ticket", cat: "workshop", name: "ورشة: تذكرة", note: "لوح متدرج ومحاور في بطاقات", mode: "light", make: workshopTicket },
  { id: "session", cat: "session", name: "جلسة: متقابلان", note: "الضيف والمحاور وجهاً لوجه", mode: "light", make: session },
  { id: "session-diagonal", cat: "session", name: "جلسة: قطري", note: "الضيف فوق يمين والمحاور تحت يسار", mode: "light", make: sessionWith(diagonal) },
  { id: "session-focus", cat: "session", name: "جلسة: الضيف أكبر", note: "المحاور بمثلث صغير", mode: "light", make: sessionWith(focus) },
  { id: "journey", cat: "session", name: "رحلة ريادي", note: "محطات من رحلة الضيف", mode: "light", make: journey },
  { id: "points", cat: "knowledge", name: "كيف؟", note: "نقاط بتنسيقات متبدلة", mode: "light", make: points },
  { id: "gradient", cat: "knowledge", name: "غلاف متدرج", note: "من خلفياتكم", mode: "light", make: gradient },
  { id: "newsletter", cat: "knowledge", name: "النشرة", note: "بشكل النشرة في الموقع", mode: "light", make: newsletter },
  { id: "magazine", cat: "knowledge", name: "مجلة", note: "إخراج صحفي", mode: "light", make: magazine },
  { id: "scrap", cat: "knowledge", name: "قصاصات", note: "إطارات صور وأوراق", mode: "light", make: scrap },
  { id: "scrap-plus", cat: "knowledge", name: "قصاصات مطوّرة", note: "ورق ممزق ودبابيس وشريط فيلم", mode: "light", make: scrapPlus },
  { id: "archive", cat: "knowledge", name: "أرشيف", note: "ورق محبّب وقصاصات جرائد وخط يد", mode: "light", make: archive },
];

/** يبدّل خامات وألوان رواد بأدوار الهوية في الصفحات الأخرى */
function rebrand(slides: Slide[]): Slide[] {
  const ROLE: Record<string, string> = { "#087d54": "primary", "#29d290": "secondary", "#e2f8ee": "soft" };
  const green = (src?: string) => !!src && src.startsWith("/rowad/grad");
  return slides.map((s) => ({
    ...s,
    bg: green(s.bgImage) ? "primary" : s.bg,
    bgImage: s.bgImage === GLOW || green(s.bgImage) ? undefined : s.bgImage,
    els: s.els.map((e): El => {
      const fill = ROLE[e.fill] ?? e.fill;
      if (e.type === "image" && green(e.src)) return { id: e.id, type: "rect", x: e.x, y: e.y, w: e.w, h: e.h, fill: "primary" };
      if (e.src === "/rowad/archive/tape.png") return { id: e.id, type: "rect", x: e.x, y: e.y, w: e.w, h: e.h, rot: e.rot, fill: "secondary", opacity: 0.55 };
      if (e.src === "/rowad/archive/scrap-kraft.png" || e.src === "/rowad/archive/scrap-olive.png") return { ...e, src: "/rowad/archive/scrap-cream.png" };
      return { ...e, fill };
    }),
  }));
}

export function buildRowad(family: string, c: Content, b: Identity, size: Design["size"] = "portrait", mode: Mode = "light", marks: Marks = NO_MARKS, logos: SavedLogo[] = []): Design {
  const t = TEMPLATES.find((x) => x.id === family) ?? TEMPLATES[0];
  // القوالب مرسومة على 1350، ونضغطها رأسياً للمربع
  const k = SIZES[size].h / 1350;
  // مادة بعنوان بدون متن: العنوان يصير سطرها، فلا تبقى صفحة فارغة تكسر القالب
  const content = sections(c.body).length ? c : { ...c, body: `${c.title || " ."}\n${c.body}` };
  const slides: Slide[] = t.make(content, b).map((p) => ({
    id: id(), bg: p.bg ?? "bg", ...(p.bgImage ? { bgImage: p.bgImage } : {}),
    els: p.els.map((e) => (k === 1 ? e : { ...e, y: Math.round(e.y * k), h: Math.round(e.h * k), ...(e.size ? { size: Math.round(e.size * k) } : {}) })),
  }));
  return { family: t.id, mode, size, slides: applyMarks(b.colors ? rebrand(slides) : slides, marks, logos, ["logo", b.logo, b.logoLight], SIZES[size].h) };
}

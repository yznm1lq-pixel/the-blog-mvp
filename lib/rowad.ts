// قوالب «رواد ميديا»: قالبان من منشورات الأكاديمية، وقالب بشكل النشرة، وثلاثة مستلهمة من ملف الإلهام
import type { Design, El, Mode, Slide } from "./design";
import { SIZES } from "./design.ts";
import type { Roles } from "./types";

export type Identity = { name: string; handle: string; hashtag: string; font: string; logo: string; roles: Roles; glow: string; grad: string; grad2: string };
export type Content = { tag: string; title: string; body: string; presenter: string; bio: string; date: string; time: string; place: string; photo: string; cut?: boolean };

export const ROWAD: Identity = {
  name: "أكاديمية رُوّاد", handle: "@RowadEdu", hashtag: "#حيث_تتحول_الأفكار_إلى_فرص", font: "Changa", logo: "/rowad/logo.png",
  roles: { primary: "#087d54", secondary: "#29d290", accent: "#29d290", ink: "#0b111f", bg: "#ffffff", soft: "#e2f8ee" },
  glow: "/rowad/glow.jpg", grad: "/rowad/grad1.jpg", grad2: "/rowad/grad2.jpg",
};

export const SAMPLE: Content = {
  tag: "كيف؟",
  title: "كيف تضع سعراً لمنتجك؟",
  body: "## على أساس التكلفة\nتحسب تكلفة المنتج وتضيف هامش ربح ثابتاً\n\n## على أساس المنافسين\nتقارن بأسعار السوق وتختار موقعك بينها\n\n## على أساس القيمة\nتسعّر حسب ما يوفّره المنتج للعميل\n\n> السعر رسالة عن قيمة ما تقدّمه",
  presenter: "اسم المقدّم", bio: "المسمى والخبرة في سطرين", date: "السبت 19 سبتمبر", time: "6 – 8 مساءً", place: "عن بُعد", photo: "",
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
const chunks = <T,>(list: T[], n: number): T[][] => Array.from({ length: Math.max(1, Math.ceil(list.length / n)) }, (_, i) => list.slice(i * n, i * n + n));

let n = 0;
const id = () => `r${Date.now().toString(36)}${(n++).toString(36)}`;
type O = Partial<El>;
const rect = (x: number, y: number, w: number, h: number, fill: string, o: O = {}): El => ({ id: id(), type: "rect", x, y, w, h, fill, ...o });
const tri = (x: number, y: number, w: number, h: number, fill: string, o: O = {}): El => ({ id: id(), type: "tri", mask: "play", x, y, w, h, fill, ...o });
const text = (t: string, x: number, y: number, w: number, h: number, size: number, o: O = {}): El => ({ id: id(), type: "text", text: t, x, y, w, h, size, fill: "fg", weight: 500, font: "body", align: "right", lh: 1.6, ...o });
const head = (t: string, x: number, y: number, w: number, h: number, size: number, o: O = {}) => text(t, x, y, w, h, size, { font: "head", weight: 800, lh: 1.35, ...o });
const pic = (src: string, x: number, y: number, w: number, h: number, o: O = {}): El => ({ id: id(), type: "image", src, x, y, w, h, fill: "secondary", ...o });
const logo = (x: number, y: number, w = 190, h = 110): El => pic("logo", x, y, w, h, { contain: true, fill: "fg" });
const lines = (s: string, size: number, w: number) => Math.max(1, Math.ceil((s.length * size * 0.5) / w));

type Page = { els: El[]; bg?: string; bgImage?: string };
type Make = (c: Content, b: Identity) => Page[];

const footer = (b: Identity): El[] => [
  text(b.hashtag, 560, 1262, 420, 44, 24, { fill: "primary", weight: 700 }),
  text(b.handle, 100, 1262, 360, 44, 24, { fill: "primary", weight: 700, align: "left" }),
];
const pill = (t: string, right: number, y: number, size = 30): El[] => {
  const w = Math.min(700, Math.max(160, Math.round(t.length * size * 0.55) + 70));
  return t ? [rect(right - w, y, w, size * 1.9, "secondary", { radius: size }), text(t, right - w + 16, y + size * 0.2, w - 32, size * 1.6, size, { align: "center", weight: 700, fill: "#0b111f" })] : [];
};

/* ١. إعلان ورشة: من منشور الأكاديمية */
const workshop: Make = (c, b) => {
  const topics = sections(c.body).map((s) => s.h || s.lines[0]).filter(Boolean).slice(0, 5);
  return [{ bgImage: b.glow, els: [
    logo(70, 60),
    ...pill(c.tag, 990, 190),
    head(c.title, 100, 270, 890, 190, 62, { fill: "primary" }),
    head(c.presenter, 460, 485, 530, 70, 42, { fill: "fg" }),
    text(c.bio, 460, 560, 530, 90, 25, { lh: 1.7 }),
    tri(40, 520, 540, 580, "secondary"),
    // الصورة المفرغة تجلس فوق المثلث كما في منشوراتكم، والعادية داخل دائرة
    ...(c.photo ? [c.cut ? pic(c.photo, 40, 520, 500, 620) : pic(c.photo, 70, 600, 430, 430, { radius: 215 })] : []),
    ...(topics.length ? [text("المواضيع:", 600, 680, 390, 48, 28, { weight: 700 }), text(topics.map((t) => `• ${t}`).join("\n"), 600, 735, 390, 270, 26, { lh: 1.9 })] : []),
    text([c.date && `📅 ${c.date}`, c.time && `🕕 ${c.time}`, c.place && `📍 ${c.place}`].filter(Boolean).join("\n"), 600, 1060, 390, 140, 27, { fill: "primary", lh: 1.65 }),
    ...footer(b),
  ] }];
};

/* ٢. نقاط «كيف؟»: ثلاثة عناوين في كل شريحة */
const points: Make = (c, b) => chunks(sections(c.body), 3).map((group, page) => {
  const els: El[] = [logo(70, 60), ...pill(c.tag, 990, 190), head(c.title, 100, 270, 890, 110, 60, { fill: "primary" })];
  group.forEach((s, k) => {
    const y = 430 + k * 265;
    if (s.h) els.push(...pill(s.h, 940, y));
    els.push(text(s.lines.join("\n"), 340, y + (s.h ? 75 : 0), 580, 170, 32, { weight: 700, lh: 1.6 }));
  });
  if (page) els.splice(1, 2);
  return { bgImage: b.glow, els: [...els, ...footer(b)] };
});

/* ٣. بشكل النشرة في الموقع: ترويسة، خط، متن، وتذييل داكن */
const newsletter: Make = (c, b) => {
  const pages: El[][] = [];
  let els: El[] = [], y = 0;
  const open = () => {
    els = [rect(0, 0, 1080, 170, "soft"), rect(0, 170, 1080, 9, "primary"), logo(820, 30, 200, 110),
      text([c.presenter, c.date].filter(Boolean).join("، "), 60, 62, 560, 50, 26, { align: "left" }),
      rect(0, 1240, 1080, 110, "fg"), text(`اشترك في نشرة ${b.name}`, 480, 1272, 540, 50, 28, { fill: "bg", weight: 700 }), text(b.handle, 60, 1272, 380, 50, 28, { fill: "bg", align: "left" })];
    pages.push(els);
    y = 225;
  };
  open();
  const titleH = lines(c.title, 54, 960) * 80;
  els.push(head(c.title, 60, y, 960, titleH, 54));
  y += titleH + 30;
  for (const bl of blocks(c.body)) {
    const size = bl.t === "h" ? 40 : bl.t === "q" ? 36 : 32;
    const w = bl.t === "p" || bl.t === "h" ? 960 : 915;
    const height = Math.round(lines(bl.s, size, w) * size * 1.8);
    if (y + height > 1210) open();
    if (bl.t === "h") els.push(head(bl.s, 60, y, w, height, size, { fill: "primary", lh: 1.7, weight: 700 }));
    else if (bl.t === "q") els.push(rect(1010, y, 10, height, "accent"), text(bl.s, 60, y, w, height, size, { weight: 700, lh: 1.8 }));
    else if (bl.t === "li") els.push(rect(996, y + 22, 13, 13, "primary", { radius: 7 }), text(bl.s, 60, y, w, height, size, { lh: 1.8 }));
    else els.push(text(bl.s, 60, y, w, height, size, { lh: 1.8 }));
    y += height + 18;
  }
  return pages.map((e) => ({ bg: "#ffffff", els: e }));
};

/* ٤. غلاف على الخلفية المتدرجة */
const cover: Make = (c, b) => [{ bgImage: b.grad2, bg: "primary", els: [
  rect(770, 60, 240, 140, "#ffffff", { radius: 30 }), logo(795, 72, 190, 116),
  tri(-90, 830, 420, 480, "#ffffff", { opacity: 0.14 }), tri(150, 1080, 180, 200, "#ffffff", { opacity: 0.22 }),
  ...(c.tag ? [text(c.tag, 100, 380, 880, 60, 36, { fill: "#ffffff", weight: 700 })] : []),
  head(c.title, 100, 460, 880, 420, 104, { fill: "#ffffff" }),
  text([c.date, c.time, c.place].filter(Boolean).join("، "), 400, 1130, 580, 60, 30, { fill: "#ffffff" }),
  text(b.hashtag, 400, 1230, 580, 50, 26, { fill: "#ffffff" }),
] }];

/* ٥. اقتباس */
const quote: Make = (c, b) => [{ bgImage: b.glow, els: [
  logo(445, 80), tri(470, 290, 140, 160, "secondary", { mask: "up" }),
  head(quoteOf(c), 130, 500, 820, 440, 72, { align: "center", fill: "primary", lh: 1.55 }),
  text(c.presenter, 130, 990, 820, 60, 32, { align: "center" }), ...footer(b),
] }];

/* ٦. صحيفة: ترويسة مؤطرة وعنوان كبير وعمودان */
const paper: Make = (c, b) => chunks(sections(c.body), 4).map((group, page) => {
  const ink = "#26261f", bg = "#f2efe7";
  const els: El[] = [
    rect(60, 60, 960, 3, ink), rect(60, 172, 960, 8, ink), rect(330, 75, 2, 82, ink), rect(748, 75, 2, 82, ink),
    text(c.date, 768, 92, 252, 50, 28, { fill: ink, align: "center" }), head(b.name, 350, 88, 380, 62, 34, { align: "center", fill: ink }), text(c.tag, 60, 92, 250, 50, 28, { fill: ink, align: "center" }),
    head(c.title, 60, 220, 960, 280, 96, { align: "center", fill: page ? ink : "primary" }),
    rect(60, 530, 960, 12, ink), rect(539, 580, 2, 590, ink, { opacity: 0.35 }),
  ];
  group.forEach((s, k) => {
    const x = k % 2 ? 60 : 570, y = 580 + Math.floor(k / 2) * 300;
    els.push(rect(x + 100, y, 350, 62, ink), head(s.h || c.tag, x + 112, y + 8, 326, 48, 28, { fill: bg, align: "center" }), text(s.lines.join("\n"), x, y + 84, 450, 190, 30, { fill: ink, lh: 1.75 }));
  });
  els.push(rect(60, 1215, 960, 3, ink), text(b.hashtag, 560, 1240, 460, 46, 24, { fill: ink }), text(b.handle, 60, 1240, 360, 46, 24, { fill: ink, align: "left" }));
  return { bg, els };
});

/* ٧. مجلة: صورة داخل إطار، عنوان جانبي، وأعمدة */
const magazine: Make = (c, b) => chunks(sections(c.body), 2).map((group, page) => {
  const els: El[] = page
    ? [head(c.title, 90, 90, 900, 130, 56), rect(90, 250, 900, 8, "secondary")]
    : [rect(56, 56, 470, 650, "secondary"), rect(76, 76, 430, 610, "#ffffff"), c.photo ? pic(c.photo, 92, 92, 398, 578) : rect(92, 92, 398, 578, "soft"), ...(c.photo ? [] : [tri(190, 290, 220, 250, "secondary")]),
      text(c.tag, 580, 110, 410, 50, 30, { fill: "primary", weight: 700 }), head(c.title, 570, 180, 420, 420, 72), rect(900, 640, 90, 10, "secondary")];
  group.forEach((s, k) => {
    const x = k ? 90 : 560, y = page ? 320 : 770;
    els.push(head(s.h || c.tag, x, y, 430, 120, 36, { fill: "primary" }), text(s.lines.join("\n"), x, y + 135, 430, page ? 700 : 300, 30, { lh: 1.85 }));
  });
  els.push(rect(90, 1210, 900, 2, "fg", { opacity: 0.25 }), logo(870, 1230, 120, 80), text(b.handle, 90, 1250, 360, 46, 24, { align: "left" }));
  return { bg: "#ffffff", els };
});

/* ٨. قصاصات: صورة مائلة وشريط لاصق وبطاقات */
const scrap: Make = (c, b) => chunks(sections(c.body), 3).map((group, page) => {
  const ink = "#1d241f";
  const els: El[] = [
    rect(70, 80, 940, 250, "#ffffff", { rot: -1.5 }), rect(440, 52, 200, 58, "secondary", { opacity: 0.55, rot: 3 }),
    head(c.title, 110, 130, 860, 180, 66, { align: "center", fill: ink, rot: -1.5 }),
  ];
  if (!page) {
    els.push(rect(80, 400, 420, 500, "#ffffff", { rot: -4 }));
    els.push(c.photo ? pic(c.photo, 104, 424, 372, 410, { rot: -4 }) : rect(104, 424, 372, 410, "primary", { rot: -4 }));
    if (!c.photo) els.push(tri(200, 530, 200, 220, "secondary", { rot: -4 }));
    els.push(rect(200, 385, 170, 50, "secondary", { opacity: 0.55, rot: -8 }), logo(150, 960, 260, 160));
  }
  group.forEach((s, k) => {
    const y = 400 + k * 270, x = page ? 140 : 540, w = page ? 800 : 470, rot = k % 2 ? -1.8 : 1.8;
    els.push(rect(x, y, w, 240, k % 2 ? "soft" : "#ffffff", { rot, radius: 8 }), head(s.h || c.tag, x + 30, y + 22, w - 60, 56, 34, { fill: "primary", rot }), text(s.lines.join("\n"), x + 30, y + 90, w - 60, 130, 28, { fill: ink, rot }));
  });
  els.push(...pill(c.tag, 990, 1225, 28), text(b.handle, 90, 1240, 360, 46, 24, { align: "left", fill: ink }));
  return { bg: "#ece5d6", els };
});

export const TEMPLATES: { id: string; name: string; note: string; mode: Mode; make: Make }[] = [
  { id: "workshop", name: "إعلان ورشة", note: "من منشوراتكم", mode: "light", make: workshop },
  { id: "points", name: "كيف؟", note: "من منشوراتكم", mode: "light", make: points },
  { id: "newsletter", name: "النشرة", note: "بشكل النشرة في الموقع", mode: "light", make: newsletter },
  { id: "cover", name: "غلاف متدرج", note: "من خلفياتكم", mode: "light", make: cover },
  { id: "quote", name: "اقتباس", note: "من خلفياتكم", mode: "light", make: quote },
  { id: "paper", name: "صحيفة", note: "مستلهم من ملف الإلهام", mode: "light", make: paper },
  { id: "magazine", name: "مجلة", note: "مستلهم من ملف الإلهام", mode: "light", make: magazine },
  { id: "scrap", name: "قصاصات", note: "مستلهم من ملف الإلهام", mode: "light", make: scrap },
];

export function buildRowad(family: string, c: Content, b: Identity, size: Design["size"] = "portrait", mode: Mode = "light"): Design {
  const t = TEMPLATES.find((x) => x.id === family) ?? TEMPLATES[0];
  // القوالب مرسومة على 1350، ونضغطها رأسياً للمربع
  const k = SIZES[size].h / 1350;
  const slides: Slide[] = t.make(c, b).map((p) => ({
    id: id(), bg: p.bg ?? "bg", ...(p.bgImage ? { bgImage: p.bgImage } : {}),
    els: p.els.map((e) => (k === 1 ? e : { ...e, y: Math.round(e.y * k), h: Math.round(e.h * k), ...(e.size ? { size: Math.round(e.size * k) } : {}) })),
  }));
  return { family: t.id, mode, size, slides };
}

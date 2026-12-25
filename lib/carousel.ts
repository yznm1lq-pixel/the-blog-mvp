import type { Brand } from "./types";
import type { Slide } from "./slides";

export const STYLES = [
  { id: "tide", name: "موجة" },
  { id: "glass", name: "زجاج" },
  { id: "editorial", name: "مجلة" },
  { id: "blocks", name: "كتل" },
] as const;
export type StyleId = (typeof STYLES)[number]["id"];

export const SIZES = {
  portrait: { label: "لينكدإن وإنستغرام 4:5", w: 1080, h: 1350 },
  square: { label: "مربع 1:1", w: 1080, h: 1080 },
} as const;
export type SizeId = keyof typeof SIZES;

export const FIELDS: { name: string; style: StyleId }[] = [
  { name: "الإعلام وصناعة المحتوى", style: "tide" },
  { name: "التقنية", style: "glass" },
  { name: "التعليم والتدريب", style: "blocks" },
  { name: "المال والأعمال", style: "editorial" },
  { name: "القانون والحوكمة", style: "editorial" },
  { name: "الصحة", style: "tide" },
  { name: "التسويق", style: "blocks" },
  { name: "القطاع غير الربحي", style: "tide" },
];
export const recommendedStyle = (field: string): StyleId => FIELDS.find((f) => f.name === field)?.style ?? "tide";

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const INK = "#14123a";
/** أبيض أو حبري حسب أيهما أوضح على الخلفية */
export const on = (bg: string) => {
  const l = luminance(bg);
  return 1.05 / (l + 0.05) >= (l + 0.05) / (luminance(INK) + 0.05) ? "#ffffff" : INK;
};

const HEAD = "Alexandria";
const BODY = "IBM Plex Sans Arabic";

export async function loadFonts() {
  await Promise.all([
    document.fonts.load(`800 40px "${HEAD}"`, "نص a"),
    document.fonts.load(`600 40px "${HEAD}"`, "نص a"),
    document.fonts.load(`500 40px "${BODY}"`, "نص a"),
  ]);
}

function wrap(c: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const t = line ? `${line} ${word}` : word;
      if (line && c.measureText(t).width > max) { out.push(line); line = word; }
      else line = t;
    }
    if (line) out.push(line);
  }
  return out;
}

/** أكبر خط يتسع للمساحة، ثم يرسم ويعيد الارتفاع */
function block(c: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, h: number, max: number, weight: number, family: string, color: string, lh = 1.55) {
  let px = max, lines: string[] = [];
  for (; px >= 20; px -= 2) {
    c.font = `${weight} ${px}px "${family}"`;
    lines = wrap(c, text, w);
    if (lines.length * px * lh <= h && lines.every((l) => c.measureText(l).width <= w)) break;
  }
  c.fillStyle = color;
  c.textAlign = "right";
  c.textBaseline = "middle";
  lines.forEach((l, i) => c.fillText(l, x, y + px * lh * (i + 0.5), w));
  return lines.length * px * lh;
}

function rect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
}

type Opts = { brand: Brand; style: StyleId; w: number; h: number; index: number; total: number; logo?: HTMLImageElement | null };

export function renderSlide(c: CanvasRenderingContext2D, s: Slide, o: Opts) {
  const { brand: b, style, w, h, index, total } = o;
  const M = 92, R = w - M, BW = w - M * 2;
  const feature = s.kind === "cover" || s.kind === "end";
  c.save();
  c.direction = "rtl";

  let ink = INK, mark = b.primary;
  if (style === "tide") {
    const bg = feature ? b.primary : "#ffffff";
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    ink = on(bg); mark = feature ? on(bg) : b.primary;
    const wave = (top: number, color: string, shift: number) => {
      c.beginPath(); c.moveTo(0, top);
      c.bezierCurveTo(w * 0.3, top - 90 + shift, w * 0.6, top + 110 - shift, w, top - 20);
      c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fillStyle = color; c.fill();
    };
    c.globalAlpha = feature ? 0.55 : 0.16; wave(h - 270, b.secondary, 0);
    c.globalAlpha = feature ? 0.7 : 0.14; wave(h - 190, b.accent, 80);
    c.globalAlpha = 1;
  } else if (style === "glass") {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, b.secondary); g.addColorStop(0.55, b.primary); g.addColorStop(1, b.accent);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(255,255,255,.22)";
    c.beginPath(); c.arc(w * 0.12, h * 0.16, 230, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(w * 0.92, h * 0.86, 300, 0, Math.PI * 2); c.fill();
    rect(c, 48, 48, w - 96, h - 96, 56, "rgba(255,255,255,.86)");
    c.strokeStyle = "#ffffff"; c.lineWidth = 4; c.stroke();
    ink = INK; mark = luminance(b.primary) > 0.35 ? INK : b.primary;
  } else if (style === "editorial") {
    c.fillStyle = "#fbfcff"; c.fillRect(0, 0, w, h);
    c.fillStyle = b.primary; c.fillRect(w - 28, 0, 28, h);
    c.fillStyle = INK; c.fillRect(M, 190, BW, 4);
    c.fillStyle = b.accent; c.fillRect(R - 180, 182, 180, 20);
    ink = INK; mark = luminance(b.primary) > 0.35 ? INK : b.primary;
  } else {
    const bg = feature ? b.accent : "#ffffff";
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    ink = on(bg);
    rect(c, -40, h - 230, w * 0.45, 270, 44, b.primary);
    rect(c, w * 0.45, h - 150, w * 0.25, 190, 44, b.secondary);
    rect(c, -60, -60, 300, 210, 60, feature ? b.primary : b.accent);
    mark = feature ? ink : luminance(b.primary) > 0.35 ? INK : b.primary;
  }

  // الترويسة: الشعار أو اسم الجهة
  const logo = o.logo;
  if (logo && logo.naturalWidth) {
    const lh = 76, lw = Math.min(260, (logo.naturalWidth / logo.naturalHeight) * lh);
    rect(c, R - lw - 24, 82, lw + 24, lh + 20, 22, "#ffffff");
    c.drawImage(logo, R - lw - 12, 92, lw, lh);
  } else {
    c.font = `800 34px "${HEAD}"`; c.fillStyle = mark; c.textAlign = "right"; c.textBaseline = "middle";
    c.fillText(b.name, R, 130, BW * 0.7);
  }

  const top = 270, bottom = h - 260, H = bottom - top;
  if (s.kind === "cover") {
    const th = block(c, s.title, R, top + 40, BW, H * 0.8, 118, 800, HEAD, ink, 1.45);
    block(c, b.field, R, top + 70 + th, BW, 90, 36, 500, BODY, ink);
  } else if (s.kind === "end") {
    const th = block(c, s.title, R, top + 80, BW, H * 0.45, 96, 800, HEAD, ink, 1.45);
    block(c, `${s.body}\n${b.handle}`, R, top + 120 + th, BW, H * 0.35, 42, 500, BODY, ink, 1.8);
  } else if (s.kind === "quote") {
    c.font = `800 220px "${HEAD}"`; c.fillStyle = mark; c.textAlign = "right"; c.textBaseline = "top"; c.fillText("”", R, top);
    block(c, s.title, R, top + 190, BW, H - 190, 70, 600, HEAD, ink, 1.75);
  } else {
    let y = top;
    if (s.title) y += block(c, s.title, R, y, BW, 210, 66, 800, HEAD, mark, 1.5) + 40;
    if (s.kind === "list") {
      const items = s.body.split("\n").filter(Boolean);
      const each = (bottom - y) / Math.max(items.length, 3);
      items.forEach((t, i) => {
        rect(c, R - 20, y + i * each + 22, 20, 20, 6, mark);
        block(c, t, R - 52, y + i * each, BW - 52, each - 12, 46, 500, BODY, ink);
      });
    } else block(c, s.body, R, y, BW, bottom - y, 52, 500, BODY, ink, 1.85);
  }

  // التذييل: رقم الشريحة
  const footBg = style === "blocks" ? b.primary : null;
  const footInk = footBg ? on(footBg) : style === "tide" && feature ? on(b.primary) : INK;
  c.font = `600 30px "${HEAD}"`; c.fillStyle = footInk; c.textBaseline = "middle"; c.textAlign = "left";
  c.direction = "ltr";
  c.fillText(`${index + 1} / ${total}`, M, h - 104);
  c.restore();
}

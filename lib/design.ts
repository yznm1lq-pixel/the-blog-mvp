// نموذج التصميم الحر: كل شريحة قائمة عناصر، ويرسمها محرك واحد للمحرر والمصغرات والتصدير
import { mix, on } from "./color.ts";
import type { Brand } from "./types";

export type Mode = "light" | "dark" | "color";
export type ElType = "text" | "rect" | "ellipse" | "tri" | "image";

export type El = {
  id: string;
  type: ElType;
  x: number; y: number; w: number; h: number;
  rot?: number;
  opacity?: number;
  /** دور لوني (primary, fg ...) أو لون ثابت #rrggbb */
  fill: string;
  radius?: number;
  text?: string;
  size?: number;
  weight?: number;
  /** serif للعناوين الصحفية، وhand للتعليقات بخط اليد */
  font?: "head" | "body" | "serif" | "hand";
  align?: "right" | "center" | "left";
  lh?: number;
  /** معرّف صورة محفوظة، أو "logo" لشعار الجهة */
  src?: string;
  contain?: boolean;
  /** تمديد الصورة على الصندوق كاملاً (قصاصات الورق) */
  stretch?: boolean;
  /** معالجة أرشيفية للصورة: ألوان باهتة دافئة وحبيبات فيلم */
  tone?: "archive";
  /** مثلث مستدير: شكله أو قصّ الصورة به */
  mask?: "play" | "up" | "pop" | "pop-left";
  /** شعار أضيف من المكتبة */
  mark?: boolean;
  /** مكان صورة: fill تحل محل العنصر، وpop توضع فوقه وتخرج منه */
  slot?: "fill" | "pop";
};

export type Slide = {
  id: string; bg: string; bgImage?: string; els: El[];
  /** ما تغيّر عند توزيع الشعارات، ليمكن التراجع عنه: شعار الجهة المخفي، ومقدار ضغط المحتوى */
  stash?: El[]; squeezed?: number;
};
export type Design = {
  family: string; mode: Mode; size: "portrait" | "square"; slides: Slide[];
  /** manual=false: لم يُعدَّل يدوياً، فيتبع المحتوى. source بصمة ما بُني منه */
  manual?: boolean; source?: string;
};

export const SIZES = {
  portrait: { label: "عمودي 4:5", w: 1080, h: 1350 },
  square: { label: "مربع 1:1", w: 1080, h: 1080 },
} as const;

export const COLOR_ROLES: [string, string][] = [
  ["primary", "الأساسي"], ["secondary", "الثاني"], ["accent", "التمييز"], ["soft", "الفاتح"],
  ["bg", "الخلفية"], ["fg", "النص"], ["onPrimary", "فوق الأساسي"], ["white", "أبيض"],
];

export function resolve(ref: string, brand: Brand, mode: Mode): string {
  if (ref.startsWith("#")) return ref;
  const r = brand.roles;
  const bg = mode === "light" ? r.bg : mode === "dark" ? r.ink : r.primary;
  const fg = mode === "light" ? r.ink : mode === "dark" ? "#ffffff" : on(r.primary);
  const table: Record<string, string> = {
    bg, fg, white: "#ffffff",
    primary: mode === "color" ? on(r.primary) : mode === "dark" ? mix(r.primary, "#ffffff", 0.35) : r.primary,
    onPrimary: mode === "color" ? r.primary : mode === "dark" ? r.ink : on(r.primary),
    secondary: r.secondary,
    accent: r.accent,
    soft: mode === "light" ? r.soft : mix(bg, "#ffffff", 0.14),
  };
  return table[ref] ?? r.primary;
}

export type RenderEnv = { brand: Brand; mode: Mode; w: number; h: number; images: Record<string, HTMLImageElement | undefined> };

export const EXTRA_FONTS = { serif: "Amiri", hand: "Aref Ruqaa" };
export const fontOf = (e: El, b: Brand) => (e.font === "serif" || e.font === "hand" ? EXTRA_FONTS[e.font] : e.font === "body" ? b.bodyFont : b.headFont);

let grain: HTMLCanvasElement | undefined;
/** بلاطة حبيبات تُولَّد مرة واحدة */
function grainTile() {
  if (grain) return grain;
  grain = document.createElement("canvas");
  grain.width = grain.height = 256;
  const c = grain.getContext("2d")!, data = c.createImageData(256, 256);
  for (let i = 0, seed = 1; i < data.data.length; i += 4) {
    seed = (seed * 48271) % 2147483647;
    data.data[i] = data.data[i + 1] = data.data[i + 2] = seed % 256;
    data.data[i + 3] = 255;
  }
  c.putImageData(data, 0, 0);
  return grain;
}

/** يبهت الألوان ويدفّئها ويضيف الحبيبات داخل القص الحالي. بأوضاع المزج لأن ctx.filter لا يعمل في Safari */
function archiveTone(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const alpha = c.globalAlpha;
  const layer = (mode: GlobalCompositeOperation, fill: string | CanvasPattern, a: number) => {
    c.globalCompositeOperation = mode; c.fillStyle = fill; c.globalAlpha = alpha * a; c.fillRect(x, y, w, h);
  };
  layer("saturation", "#808080", 0.85);
  layer("multiply", "#e0eee5", 0.9);
  layer("soft-light", c.createPattern(grainTile(), "repeat")!, 0.45);
  c.globalCompositeOperation = "source-over"; c.globalAlpha = alpha;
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
    out.push(line);
  }
  return out;
}

/** يرسم الصورة داخل الصندوق: تغطية بقص المنتصف أو احتواء */
function drawImage(c: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, contain?: boolean) {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  if (!iw || !ih) return;
  if (contain) {
    const k = Math.min(w / iw, h / ih);
    c.drawImage(img, x + (w - iw * k) / 2, y + (h - ih * k) / 2, iw * k, ih * k);
  } else {
    const k = Math.max(w / iw, h / ih);
    const sw = w / k, sh = h / k;
    c.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
  }
}

/** مثلث مستدير الزوايا حول المركز: يشير يميناً أو للأعلى */
function triPath(c: CanvasRenderingContext2D, w: number, h: number, dir: "play" | "up") {
  const p: [number, number][] = dir === "up" ? [[0, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] : [[-w / 2, -h / 2], [w / 2, 0], [-w / 2, h / 2]];
  const r = Math.min(w, h) * 0.12;
  c.beginPath();
  c.moveTo((p[2][0] + p[0][0]) / 2, (p[2][1] + p[0][1]) / 2);
  for (let k = 0; k < 3; k++) c.arcTo(...p[k], ...p[(k + 1) % 3], r);
  c.closePath();
}

/** قصّ الشخص: مفتوح من الأعلى ليخرج الرأس، وأسفله على حدّ المثلث */
function popPath(c: CanvasRenderingContext2D, w: number, h: number) {
  const tip = h * 0.06, r = w * 0.1;
  c.beginPath();
  c.moveTo(-w / 2, -h / 2);
  c.lineTo(w / 2, -h / 2);
  c.arcTo(w / 2, tip, -w / 2, h / 2, r);
  c.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r);
  c.closePath();
}

export function renderSlide(c: CanvasRenderingContext2D, s: Slide, env: RenderEnv) {
  const { brand, mode, w, h, images } = env;
  c.save();
  c.fillStyle = resolve(s.bg, brand, mode);
  c.fillRect(0, 0, w, h);
  const bg = s.bgImage ? images[s.bgImage] : undefined;
  if (bg) drawImage(c, bg, 0, 0, w, h);

  for (const e of s.els) {
    c.save();
    c.globalAlpha = e.opacity ?? 1;
    c.translate(e.x + e.w / 2, e.y + e.h / 2);
    c.rotate(((e.rot ?? 0) * Math.PI) / 180);
    const x = -e.w / 2, y = -e.h / 2;
    const color = resolve(e.fill, brand, mode);
    const radius = Math.max(0, Math.min(e.radius ?? 0, e.w / 2, e.h / 2));
    if (e.type === "rect") {
      c.beginPath(); c.roundRect(x, y, e.w, e.h, radius); c.fillStyle = color; c.fill();
    } else if (e.type === "ellipse") {
      c.beginPath(); c.ellipse(0, 0, e.w / 2, e.h / 2, 0, 0, Math.PI * 2); c.fillStyle = color; c.fill();
    } else if (e.type === "tri") {
      triPath(c, e.w, e.h, e.mask === "up" ? "up" : "play"); c.fillStyle = color; c.fill();
    } else if (e.type === "image") {
      const img = e.src ? images[e.src] : undefined;
      if (e.mask === "pop") popPath(c, e.w, e.h);
      else if (e.mask === "pop-left") {
        // المسار نفسه معكوساً دون عكس الصورة
        c.save(); c.scale(-1, 1); popPath(c, e.w, e.h); c.restore();
      }
      else if (e.mask) triPath(c, e.w, e.h, e.mask);
      else { c.beginPath(); c.roundRect(x, y, e.w, e.h, radius); }
      c.clip();
      if (img && (e.mask === "pop" || e.mask === "pop-left")) {
        // الشخص كامل وقاعدته على قاعدة المثلث
        const k = Math.min(e.w / img.naturalWidth, e.h / img.naturalHeight);
        c.drawImage(img, -(img.naturalWidth * k) / 2, e.h / 2 - img.naturalHeight * k, img.naturalWidth * k, img.naturalHeight * k);
      } else if (img && e.stretch) c.drawImage(img, x, y, e.w, e.h);
      else if (img) {
        drawImage(c, img, x, y, e.w, e.h, e.contain);
        if (e.tone) archiveTone(c, x, y, e.w, e.h);
      }
      else if (e.src !== "logo") {
        c.fillStyle = color; c.globalAlpha *= 0.25; c.fillRect(x, y, e.w, e.h); c.globalAlpha = e.opacity ?? 1;
        c.fillStyle = resolve("fg", brand, mode); c.font = `500 30px "${brand.bodyFont}"`; c.textAlign = "center"; c.textBaseline = "middle"; c.direction = "rtl";
        c.fillText("مكان الصورة", 0, 0);
      } else {
        // لا شعار بعد: اسم الجهة مكانه
        c.fillStyle = color; c.font = `800 ${Math.min(36, e.h * 0.55)}px "${brand.headFont}"`; c.textAlign = "right"; c.textBaseline = "middle"; c.direction = "rtl";
        c.fillText(brand.name, e.w / 2, 0, e.w);
      }
    } else {
      const lh = e.lh ?? 1.6, weight = e.weight ?? 500, family = fontOf(e, brand);
      let size = e.size ?? 40, lines: string[] = [];
      // يصغّر الخط حتى يتسع النص لصندوقه
      for (; size >= 14; size -= 2) {
        c.font = `${weight} ${size}px "${family}"`;
        lines = wrap(c, e.text ?? "", e.w);
        if (lines.length * size * lh <= e.h + 1 && lines.every((l) => c.measureText(l).width <= e.w + 1)) break;
      }
      const align = e.align ?? "right";
      c.direction = "rtl"; c.textAlign = align; c.textBaseline = "middle"; c.fillStyle = color;
      const tx = align === "right" ? e.w / 2 : align === "left" ? -e.w / 2 : 0;
      lines.forEach((l, i) => c.fillText(l, tx, y + size * lh * (i + 0.5), e.w));
    }
    c.restore();
  }
  c.restore();
}

export const imageIds = (d: Design) =>
  d.slides.flatMap((s) => [s.bgImage, ...s.els.map((e) => (e.type === "image" && e.src !== "logo" ? e.src : undefined))]).filter((v): v is string => !!v);

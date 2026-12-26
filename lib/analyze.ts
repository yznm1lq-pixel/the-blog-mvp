// يعالج منشوراً سابقاً: يحدد الخلفية، وأماكن النص القديم، ومساحة الكتابة
import { toHex, type RGB } from "./color.ts";

/** مستطيل بنسب من 0 إلى 1 من أبعاد الصورة */
export type Box = { x: number; y: number; w: number; h: number };
export type SampleInfo = { flat: boolean; bg: string; aspect: number; erase: Box[]; area: Box; keep?: boolean };

export function analyze(data: Uint8ClampedArray, width: number, height: number): SampleInfo {
  const bins = new Map<number, { n: number; sum: RGB }>();
  for (let i = 0; i < data.length; i += 4) {
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    const bin = bins.get(key) ?? { n: 0, sum: [0, 0, 0] as RGB };
    bin.n++;
    for (let k = 0; k < 3; k++) bin.sum[k] += data[i + k];
    bins.set(key, bin);
  }
  const top = [...bins.values()].sort((a, b) => b.n - a.n)[0];
  const rgb = top.sum.map((v) => v / top.n) as RGB;
  const differs = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    return Math.hypot(data[i] - rgb[0], data[i + 1] - rgb[1], data[i + 2] - rgb[2]) > 36;
  };

  const rows: { n: number; min: number; max: number }[] = [];
  let ink = 0;
  for (let y = 0; y < height; y++) {
    const row = { n: 0, min: width, max: 0 };
    for (let x = 0; x < width; x++)
      if (differs(x, y)) { row.n++; row.min = Math.min(row.min, x); row.max = Math.max(row.max, x); }
    ink += row.n;
    rows.push(row);
  }
  const base = { bg: toHex(rgb), aspect: width / height };
  // خلفية مزدحمة (صورة أو تدرج): لا نمسح شيئاً، ونضع بطاقة للنص
  if (ink / (width * height) > 0.45) return { ...base, flat: false, erase: [], area: { x: 0.08, y: 0.3, w: 0.84, h: 0.46 } };

  const bands: { y0: number; y1: number; min: number; max: number }[] = [];
  const gap = Math.max(2, Math.round(height * 0.025));
  rows.forEach((r, y) => {
    if (r.n < Math.max(1, width * 0.004)) return;
    const last = bands[bands.length - 1];
    if (last && y - last.y1 <= gap) { last.y1 = y; last.min = Math.min(last.min, r.min); last.max = Math.max(last.max, r.max); }
    else bands.push({ y0: y, y1: y, min: r.min, max: r.max });
  });
  // ما في الحافة العلوية أو السفلية شعار أو تذييل فنبقيه، وما في الوسط نص قديم نمسحه
  const middle = bands.filter((b) => !(b.y1 < height * 0.2 || b.y0 > height * 0.8));
  const pad = width * 0.015;
  const erase = middle.map((b) => {
    const x = Math.max(0, b.min - pad), y = Math.max(0, b.y0 - pad);
    return { x: x / width, y: y / height, w: (Math.min(width, b.max + 1 + pad) - x) / width, h: (Math.min(height, b.y1 + 1 + pad) - y) / height };
  });
  const y0 = erase.length ? Math.max(0.18, Math.min(...erase.map((e) => e.y))) : 0.24;
  const y1 = erase.length ? Math.min(0.82, Math.max(...erase.map((e) => e.y + e.h))) : 0.76;
  const h = Math.max(0.4, y1 - y0);
  return { ...base, flat: true, erase, area: { x: 0.08, y: Math.min(y0, 0.82 - h), w: 0.84, h } };
}

/** يحوّل مستطيلاً من الصورة إلى إحداثيات الشريحة، بنفس قص «تغطية» المستخدم في الرسم */
export function toSlide(b: Box, aspect: number, W: number, H: number): Box {
  const k = Math.max(W / aspect, H);
  const iw = aspect * k, ih = k;
  return { x: (W - iw) / 2 + b.x * iw, y: (H - ih) / 2 + b.y * ih, w: b.w * iw, h: b.h * ih };
}

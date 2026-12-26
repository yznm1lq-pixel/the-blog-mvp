import assert from "node:assert/strict";
import { test } from "node:test";
import { inspire, mergeDNA, readDNA } from "./style.ts";

// صفحة: خلفية فاتحة، شريط علوي، نص متوسط في اليمين، شعار أسفل اليسار
function page(bg = [244, 240, 235]) {
  const w = 200, h = 250, data = new Uint8ClampedArray(w * h * 4);
  const fill = (x0: number, y0: number, x1: number, y1: number, c: number[]) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) data.set([...c, 255], (y * w + x) * 4);
  };
  fill(0, 0, w, h, bg);
  fill(0, 0, w, 20, [200, 60, 60]);
  fill(80, 90, 182, 104, [26, 29, 70]);
  fill(110, 115, 182, 125, [26, 29, 70]);
  fill(16, 225, 56, 238, [26, 29, 70]);
  return readDNA(data, w, h);
}

test("يقرأ الخلفية والشريط والمحاذاة وموضع الشعار", () => {
  const d = page();
  assert.equal(d.bg, "#f4f0eb");
  assert.equal(d.ink, "#1a1d46");
  assert.equal(d.align, "right");
  assert.deepEqual(d.logo, { v: "bottom", h: "left" });
  assert.equal(d.bands.length, 1);
  assert.equal(d.bands[0].side, "top");
  assert.equal(d.accent, "#c83c3c");
});

test("الأغلبية تحسم عند دمج الصفحات", () => {
  const d = mergeDNA([page(), page(), page([20, 20, 20])]);
  assert.equal(d.bg, "#f4f0eb");
});

test("النسخ المستلهمة تأخذ التكوين فقط بألوان الهوية", () => {
  const list = inspire(page());
  assert.equal(list.length, 3);
  for (const d of list) for (const c of [d.bg, d.ink, d.accent, ...d.bands.map((b) => b.color)]) assert.ok(!c.startsWith("#"));
});

test("من صورة ليست تصميماً: يأخذ الألوان والاتجاه", () => {
  const w = 120, h = 120, data = new Uint8ClampedArray(w * h * 4);
  const colors = [[20, 60, 90], [230, 180, 90], [120, 160, 110]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set([...colors[Math.floor(y / 6) % 3], 255], (y * w + x) * 4);
  const d = readDNA(data, w, h);
  assert.equal(d.motif?.kind, "layers");
  const list = inspire(d);
  assert.equal(list.length, 3);
  assert.ok(list[0].motif?.colors.includes("#e6b45a"));
  assert.deepEqual(list[1].motif?.colors, ["primary", "accent", "soft"]);
});

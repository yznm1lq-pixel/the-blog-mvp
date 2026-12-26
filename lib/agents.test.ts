import test from "node:test";
import assert from "node:assert/strict";
import { analyze, toSlide } from "./analyze.ts";
import { proofread, caption, claims, ideas, draft } from "./agents.ts";
import { contrast } from "./color.ts";
import { defaultBrand } from "./seed.ts";
import { HOUSE, themeVars } from "./theme.ts";
import { fromCloud, merge, toCloud } from "./sync.ts";
import { toContent } from "./slides.ts";
import { parseBlocks, serialize } from "./blocks.ts";
import { assess, deriveRoles, extractSwatches, on } from "./color.ts";

test("المدقق يصحح الأخطاء الشائعة دون المساس بالأرقام", () => {
  const r = proofread("انشاء الله ننشر , لاكن هل هذا  جاهز ? السعر 1,000");
  assert.equal(r.text, "إن شاء الله ننشر، لكن هل هذا جاهز؟ السعر 1,000");
});

test("المدقق لا يغير كلمة تحتوي الخطأ كجزء منها", () => {
  assert.equal(proofread("سالى وصلت").text, "سالى وصلت");
});

test("المنقب يلتقط الجمل التي تحتاج مصدراً فقط", () => {
  assert.deepEqual(claims("نحب القهوة كثيراً في الصباح. 70% من القراء يفتحون البريد صباحاً."), ["70% من القراء يفتحون البريد صباحاً."]);
});

test("شرارة وحبر يقرآن من هوية الجهة", () => {
  const b = { ...defaultBrand(), audience: "أصحاب المشاريع", tone: ["ودّية"] };
  assert.ok(ideas(b)[0].includes("أصحاب المشاريع"));
  assert.ok(draft("عنوان", "", b).includes("ودّية"));
  assert.ok(proofread("هذا منتج رخيص", "رخيص").notes.some((n) => n.includes("رخيص")));
});

test("معالجة المنشور: يمسح نص الوسط ويبقي الشعار", () => {
  const w = 100, h = 125, px = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < px.length; i += 4) px.set([244, 240, 235, 255], i);
  const paint = (x0: number, y0: number, x1: number, y1: number) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) px.set([26, 29, 70, 255], (y * w + x) * 4); };
  paint(70, 6, 92, 14); // شعار
  paint(10, 50, 90, 70); // عنوان قديم
  const r = analyze(px, w, h);
  assert.equal(r.flat, true);
  assert.equal(r.erase.length, 1);
  assert.ok(r.erase[0].y < 0.4 && r.erase[0].y + r.erase[0].h > 0.56);
  assert.deepEqual(toSlide({ x: 0, y: 0, w: 1, h: 1 }, 0.8, 1080, 1350), { x: 0, y: 0, w: 1080, h: 1350 });
});

test("ألوان الواجهة تبقى مقروءة حتى مع هوية فاتحة", () => {
  const v = themeVars({ ...HOUSE, primary: "#ffe066", ink: "#c9c9c9", bg: "#101010" });
  assert.ok(contrast(v["--p"], "#ffffff") >= 4.5);
  assert.ok(contrast(v["--ink"], v["--bg"]) >= 7);
});

test("الشرائح: غلاف ثم محتوى ثم ختام", () => {
  const s = toContent("العنوان", "مقدمة.\n\n## قسم\n- أ\n- ب\n\n> اقتباس", "الجهة");
  assert.deepEqual(s.map((x) => x.kind), ["cover", "text", "list", "quote", "end"]);
  assert.equal(s[2].title, "قسم");
});

test("نص المنشور يحمل العنوان والوسوم", () => {
  const c = caption("عنوان", "أول جملة. ثانية.", "المال والأعمال");
  assert.ok(c.startsWith("عنوان"));
  assert.ok(c.includes("#المال_والأعمال"));
});

test("الأقسام تُحفظ وتُقرأ بلا فقدان", () => {
  const body = "مقدمة\n\n## قسم\n\n- أ\n- ب\n\n> اقتباس\n\n![وصف](img:m1)\n\n---";
  assert.equal(serialize(parseBlocks(body)), body);
  assert.deepEqual(parseBlocks(body).map((b) => b.type), ["p", "h", "list", "quote", "image", "hr"]);
});

test("أول صورة تصبح غلافاً والباقي شرائح", () => {
  const c = toContent("ع", "![](img:a)\n\nنص.\n\n![وصف](img:b)", "ج");
  assert.equal(c[0].image, "a");
  assert.deepEqual(c.map((x) => x.kind), ["cover", "text", "image", "end"]);
});

test("استخراج ألوان الشعار وتوزيعها", () => {
  const px: number[] = [];
  const paint = (n: number, rgba: number[]) => { for (let i = 0; i < n; i++) px.push(...rgba); };
  paint(60, [200, 30, 40, 255]); paint(30, [20, 90, 160, 255]); paint(10, [255, 255, 255, 255]); paint(50, [0, 0, 0, 0]);
  const sw = extractSwatches(new Uint8ClampedArray(px));
  assert.equal(sw.length, 3);
  const fallback = { primary: "#000000", secondary: "#000000", accent: "#000000", ink: "#000000", bg: "#ffffff", soft: "#eeeeee" };
  const roles = deriveRoles(sw, fallback);
  assert.equal(roles.primary, "#c81e28");
  assert.equal(roles.secondary, "#145aa0");
  assert.ok(assess(sw, roles).length >= 3);
  assert.equal(on(roles.primary), "#ffffff");
});

test("المزامنة: تعديلي يبقى، وتعديل غيري يصل، والمحذوف لا يرجع", () => {
  const item = (id: string, title: string) => ({ id, title, assignee: "me" }) as never;
  const brand = defaultBrand();
  const base = { brand, log: [], items: [item("a", "أ"), item("b", "ب"), item("c", "ج")] };
  const local = { brand, log: [], items: [item("n", "جديدة"), item("a", "أ معدلة"), item("b", "ب")] };
  const remote = { brand: { ...brand, name: "اسم جديد" }, log: [], items: [item("a", "أ"), item("b", "ب من زميل"), item("c", "ج"), item("d", "د")] };
  const m = merge(base, local, remote);
  assert.deepEqual(m.items.map((i) => i.title), ["جديدة", "أ معدلة", "ب من زميل", "د"]);
  assert.equal(m.brand.name, "اسم جديد");
  assert.equal(toCloud(base, "u1", "سارة").items[0].assignee, "u1");
  assert.equal(fromCloud(toCloud(base, "u1", "سارة"), "u1").items[0].assignee, "me");
});

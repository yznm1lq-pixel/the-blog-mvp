import test from "node:test";
import assert from "node:assert/strict";
import { proofread, editReview, caption } from "./agents.ts";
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

test("المحرر يقسم الفقرة الطويلة", () => {
  const long = Array.from({ length: 10 }, () => "هذه جملة فيها ثمان كلمات للتجربة فقط الآن.").join(" ");
  assert.ok(editReview(long).text.includes("\n\n"));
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

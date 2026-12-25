import test from "node:test";
import assert from "node:assert/strict";
import { proofread, editReview, caption } from "./agents.ts";
import { toSlides } from "./slides.ts";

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
  const s = toSlides("العنوان", "مقدمة.\n\n## قسم\n- أ\n- ب\n\n> اقتباس", "الجهة");
  assert.deepEqual(s.map((x) => x.kind), ["cover", "text", "list", "quote", "end"]);
  assert.equal(s[2].title, "قسم");
});

test("نص المنشور يحمل العنوان والوسوم", () => {
  const c = caption("عنوان", "أول جملة. ثانية.", "المال والأعمال");
  assert.ok(c.startsWith("عنوان"));
  assert.ok(c.includes("#المال_والأعمال"));
});

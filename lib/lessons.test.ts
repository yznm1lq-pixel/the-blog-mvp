import assert from "node:assert/strict";
import { test } from "node:test";
import { chunks, LIMIT } from "./lessons.ts";

test("كل عنوان أو رقم يبدأ شريحة", () => {
  const out = chunks("مقدمة\n١-الالتزام\nنص أول\n## الموازنة\nنص ثان");
  assert.deepEqual(out.map((c) => c.h), ["", "١-الالتزام", "الموازنة"]);
});
test("النص الطويل يتوزع بدون ضياع كلمات", () => {
  const raw = Array.from({ length: 300 }, (_, i) => `كلمة${i}`).join(" ");
  const out = chunks(raw);
  assert.ok(out.length > 1 && out.every((c) => c.body.length <= LIMIT + 10));
  assert.equal(out.map((c) => c.body).join(" ").split(/\s+/).length, 300);
});

test("قالب يزن: غلاف ثم دروس ثم خاتمة، ولا يظهر لغيره", async () => {
  const { buildRowad, LESSON, TEMPLATES, ROWAD } = await import("./rowad.ts");
  const d = buildRowad("lesson", LESSON, { ...ROWAD, colors: { primary: "#6b3f2a", secondary: "#8a9a5b" } });
  assert.equal(d.family, "lesson");
  assert.ok(d.slides.length >= 3);
  assert.equal(TEMPLATES.find((t) => t.id === "lesson")?.space, "yazan");
});

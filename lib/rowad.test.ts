import assert from "node:assert/strict";
import { test } from "node:test";
import { buildRowad, ROWAD, SAMPLE, sections, TEMPLATES } from "./rowad.ts";

test("الأقسام تُقرأ من العناوين", () => {
  assert.equal(sections(SAMPLE.body).length, 3);
});

test("كل قالب ينتج شرائح بعناصر داخل الصفحة في المقاسين", () => {
  for (const t of TEMPLATES)
    for (const size of ["portrait", "square"] as const) {
      const d = buildRowad(t.id, SAMPLE, ROWAD, size);
      assert.ok(d.slides.length >= 1, t.id);
      for (const s of d.slides) for (const e of s.els) if (e.type === "text") assert.ok(e.y >= 0 && e.y + e.h <= (size === "square" ? 1080 : 1350) && e.h >= (e.size ?? 0), `${t.id} ${size} ${e.text}`);
    }
});

test("المحتوى الطويل يتوزع على أكثر من شريحة", () => {
  const body = Array.from({ length: 9 }, (_, i) => `## نقطة ${i + 1}\nشرح للنقطة`).join("\n");
  assert.equal(buildRowad("points", { ...SAMPLE, body }, ROWAD).slides.length, 3);
  assert.ok(buildRowad("newsletter", { ...SAMPLE, body }, ROWAD).slides.length > 1);
});

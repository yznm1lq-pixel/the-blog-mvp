import assert from "node:assert/strict";
import { test } from "node:test";
import { buildRowad, ROWAD, SAMPLE, sections, stationsOf, TEMPLATES } from "./rowad.ts";

test("الأقسام تُقرأ من العناوين", () => {
  assert.equal(sections(SAMPLE.body).length, 5);
});

test("الصورة شريحة واحدة، والشرائح لها غلاف ومحتوى وخاتمة", () => {
  for (const t of TEMPLATES) {
    assert.equal(buildRowad(t.id, { ...SAMPLE, kind: "image" }, ROWAD).slides.length, 1, t.id);
    assert.ok(buildRowad(t.id, SAMPLE, ROWAD).slides.length >= 3, t.id);
  }
});

test("النصوص داخل الصفحة في المقاسين", () => {
  for (const t of TEMPLATES)
    for (const size of ["portrait", "square"] as const)
      for (const s of buildRowad(t.id, SAMPLE, ROWAD, size).slides)
        for (const e of s.els)
          if (e.type === "text") assert.ok(e.x >= 0 && e.x + e.w <= 1080 && e.y >= 0 && e.y + e.h <= (size === "square" ? 1080 : 1350) && e.h >= (e.size ?? 0), `${t.id} ${size} ${e.text}`);
});

test("المحتوى الطويل يضيف صفحات", () => {
  const body = Array.from({ length: 12 }, (_, i) => `## نقطة ${i + 1}\nشرح للنقطة`).join("\n");
  for (const t of TEMPLATES.filter((x) => x.id !== "journey")) assert.ok(buildRowad(t.id, { ...SAMPLE, body }, ROWAD).slides.length > buildRowad(t.id, SAMPLE, ROWAD).slides.length, t.id);
});

test("محطات الرحلة: صفحة لكل محطة", () => {
  assert.deepEqual(stationsOf("2020 | البداية | وصف\nمحطة بلا سنة"), [{ year: "2020", title: "البداية", text: "وصف" }, { year: "", title: "محطة بلا سنة", text: "" }]);
  assert.equal(buildRowad("journey", SAMPLE, ROWAD).slides.length, 7);
});

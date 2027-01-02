import assert from "node:assert/strict";
import { test } from "node:test";
import { buildRowad, ROWAD, SAMPLE, SAMPLES, sections, stationsOf, TEMPLATES } from "./rowad.ts";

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

const LOGOS = [{ id: "a", name: "أ", src: "m-a", ratio: 3 }, { id: "b", name: "ب", src: "m-b", ratio: 1 }, { id: "c", name: "ج", src: "m-c", ratio: 2 }];

test("الشعارات المختارة تظهر في كل قالب دون أن تغطي النص", () => {
  for (const t of TEMPLATES)
    for (const size of ["portrait", "square"] as const)
      for (const kind of ["image", "slides"] as const)
        for (const selected of [["a"], ["a", "b", "c"]]) {
          const slides = buildRowad(t.id, { ...SAMPLE, kind }, ROWAD, size, "light", { hideOrg: false, selected, on: "all" }, LOGOS).slides;
          slides.forEach((s, i) => {
            const added = s.els.filter((e) => e.type === "image" && e.src?.startsWith("m-"));
            assert.equal(added.length, selected.length, `${t.id} ${size} ${kind} ${i}`);
            for (const a of added)
              for (const e of s.els)
                if (e.type === "text") assert.ok(a.x >= e.x + e.w || a.x + a.w <= e.x || a.y >= e.y + e.h || a.y + a.h <= e.y, `${t.id} ${size} ${i} ${e.text}`);
          });
        }
});

test("شعار الجهة يمكن إخفاؤه، والإضافات على الغلاف والخاتمة فقط", () => {
  for (const t of TEMPLATES) {
    const slides = buildRowad(t.id, SAMPLE, ROWAD, "portrait", "light", { hideOrg: true, selected: ["a"], on: "ends" }, LOGOS).slides;
    slides.forEach((s, i) => {
      assert.ok(!s.els.some((e) => e.src === "logo" || e.src === ROWAD.logo || e.src === ROWAD.logoLight), t.id);
      assert.equal(s.els.some((e) => e.src === "m-a"), i === 0 || i === slides.length - 1, `${t.id} ${i}`);
    });
  }
});

test("مادة بعنوان بدون متن تنبني في كل القوالب", () => {
  for (const t of TEMPLATES) for (const kind of ["image", "slides"] as const)
    for (const body of ["", "> خاتمة فقط", "سطر واحد"]) assert.ok(buildRowad(t.id, { ...SAMPLES[t.cat], kind, title: "قهوة", body }, ROWAD).slides.length, `${t.id} ${kind} ${body}`);
});

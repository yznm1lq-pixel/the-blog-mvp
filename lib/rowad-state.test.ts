import assert from "node:assert/strict";
import { test } from "node:test";
import { applyMarks, NO_MARKS } from "./logos.ts";
import { readState } from "./rowad-state.ts";
import { buildRowad, ROWAD, SAMPLE, SAMPLES, TEMPLATES } from "./rowad.ts";

test("المحفوظ القديم ينتقل إلى قسمه دون ضياع", () => {
  const design = buildRowad("points", SAMPLE, ROWAD);
  const s = readState({ identity: ROWAD, content: { ...SAMPLE, title: "عنواني" }, design });
  assert.equal(s.cat, "knowledge");
  assert.equal(s.contents.workshop.title, "عنواني");
  assert.equal(s.designs.knowledge?.family, "points");
  assert.equal(readState(null).contents.workshop.title, SAMPLES.workshop.title);
});

test("توزيع الشعارات على تصميم مفتوح يمكن التراجع عنه", () => {
  const logos = [{ id: "a", name: "أ", src: "m-a", ratio: 3 }];
  const srcs = ["logo", ROWAD.logo, ROWAD.logoLight];
  for (const t of TEMPLATES) {
    const plain = buildRowad(t.id, SAMPLE, ROWAD).slides;
    const marked = applyMarks(plain, { hideOrg: true, selected: ["a"], on: "all" }, logos, srcs, 1350);
    assert.ok(marked.every((s) => s.els.some((e) => e.src === "m-a")), t.id);
    const back = applyMarks(marked, NO_MARKS, logos, srcs, 1350);
    back.forEach((s, i) => {
      assert.equal(s.els.length, plain[i].els.length, t.id);
      for (const e of plain[i].els) {
        const r = s.els.find((x) => x.id === e.id)!;
        assert.ok(r && Math.abs(r.y - e.y) <= 2 && Math.abs(r.h - e.h) <= 2, `${t.id} ${i}`);
      }
    });
  }
});

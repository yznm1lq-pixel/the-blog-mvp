import assert from "node:assert/strict";
import test from "node:test";
import { draftFromIdea, move, trackDraft } from "./flow.ts";
import { saying, SAYINGS } from "./sayings.ts";
import { checks, mark, outline, STARTERS } from "./writing.ts";

test("الفكرة تصير نصاً ثم بطاقة واحدة في المسار", () => {
  const d = draftFromIdea({ id: "i1", text: "كيف تسعّر", by: "أ", note: "للمبتدئين" }, "ب", "d1", "2027-01-02");
  assert.equal(d.body, "للمبتدئين");
  let plan = trackDraft([], d, "writing", "t1", "ب");
  plan = trackDraft(plan, d, "review", "t2", "ب");
  assert.equal(plan.length, 1);
  assert.equal(trackDraft(plan, d, "design", "t3", "ب")[0].status, "review");
});
test("الاعتماد للمدير فقط", () => {
  const plan = [{ id: "a", title: "x", date: "", status: "review" as const }];
  assert.equal(move(plan, "a", "ready", false)[0].status, "review");
  assert.equal(move(plan, "a", "ready", true)[0].status, "ready");
});
test("توزيع النص وفحصه", () => {
  const o = outline("مقدمة\n## أول\nشرح\n> ختام");
  assert.deepEqual([o.intro, o.slides, o.close], [["مقدمة"], [{ title: "أول", lines: ["شرح"] }], "ختام"]);
  assert.ok(checks("عنوان", "مقدمة\n## أ\nب\n## ج\nد\n> هـ").every((c) => c.ok));
  assert.ok(checks("", "").every((c) => !c.ok));
  assert.ok(STARTERS.every((s) => outline(s.body).slides.length >= 2));
});
test("علامة السطر تتبدّل وتنزال", () => {
  assert.equal(mark("أ\nب", 3, "## ").body, "أ\n## ب");
  assert.equal(mark("## ب", 4, "- ").body, "- ب");
  assert.equal(mark("- ب", 3, "- ").body, "ب");
});
test("عبارة تتغير كل يوم", () => {
  assert.notEqual(saying("2027-01-02"), saying("2027-01-03"));
  assert.ok(SAYINGS.includes(saying("2027-01-02")));
});

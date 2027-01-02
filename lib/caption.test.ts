import assert from "node:assert/strict";
import test from "node:test";
import { caption } from "./caption.ts";
import { ROWAD, SAMPLES } from "./rowad.ts";

test("نص المنشور يأخذ العنوان والنقاط والموعد والوسم", () => {
  const text = caption(SAMPLES.workshop, ROWAD, "workshop");
  assert.ok(text.startsWith(SAMPLES.workshop.title));
  assert.ok(text.includes("• فهم العميل"));
  assert.ok(text.includes("📅"));
  assert.ok(text.includes(ROWAD.hashtag));
});

test("المحتوى المعرفي بلا موعد", () => {
  assert.ok(!caption(SAMPLES.knowledge, ROWAD, "knowledge").includes("📅"));
});

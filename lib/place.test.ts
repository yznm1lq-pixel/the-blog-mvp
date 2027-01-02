import assert from "node:assert/strict";
import { test } from "node:test";
import { answers } from "./brief.ts";
import { placeLink, placeName } from "./place.ts";

test("البلاغ يحمل الصفحة والقسم", () => {
  assert.equal(placeName("/maz", "#write", { maz: { name: "MAZ ستديو" } }), "MAZ ستديو، المحبرة");
  assert.equal(placeName("/maz", "", { maz: { name: "MAZ ستديو" } }), "MAZ ستديو، مكتبي");
  assert.equal(placeLink("MAZ ستديو، المحبرة (/maz#write)"), "/maz#write");
  assert.equal(placeLink("x (//evil.com)"), undefined);
  assert.equal(placeLink("x (javascript:alert)"), undefined);
});
test("الإجابات الفارغة لا تُرسل", () => {
  assert.deepEqual(Object.values(answers({ mood: ["هادئ", "فاخر"], audience: "  " })), ["هادئ، فاخر"]);
});

import assert from "node:assert/strict";
import test from "node:test";
import { reconcile } from "./reconcile.ts";

const state = (...ideas: string[]) => JSON.stringify({ state: { ideas: ideas.map((id) => ({ id })) } });
const ids = (s: string) => JSON.parse(s).state.ideas.map((i: { id: string }) => i.id).sort();

test("فكرة لم تُرفع تبقى ولو سبقنا جهاز آخر", () => {
  assert.deepEqual(ids(reconcile({ version: 1, base: state("a") }, state("b", "a"), state("c", "a"), 2)), ["a", "b", "c"]);
});
test("بدون تعديل محلي نأخذ نسخة القاعدة، وحذف زميلي يبقى", () => {
  assert.deepEqual(ids(reconcile({ version: 1, base: state("a", "b") }, state("a", "b"), state("a"), 2)), ["a"]);
});
test("العلامة القديمة مع تعديل معلّق على نسخة أقدم تدمج ولا تمسح", () => {
  assert.deepEqual(ids(reconcile({ version: 1, dirty: true }, state("b"), state("c"), 2)), ["b", "c"]);
});

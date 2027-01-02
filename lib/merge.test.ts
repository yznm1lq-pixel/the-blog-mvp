import assert from "node:assert/strict";
import test from "node:test";
import { merge } from "./merge.ts";

const item = (id: string, v: string) => ({ id, v });

test("إضافة كل طرف تبقى، وحذفي يُحترم، وتعديل زميلي لا يضيع", () => {
  const base = { plan: [item("1", "a"), item("2", "b")], name: "x" };
  const mine = { plan: [item("2", "b"), item("3", "mine")], name: "x" };
  const theirs = { plan: [item("1", "a"), item("2", "edited"), item("4", "theirs")], name: "y" };
  assert.deepEqual(merge(base, mine, theirs), { plan: [item("3", "mine"), item("2", "edited"), item("4", "theirs")], name: "y" });
});

test("حذف زميلي يبقى محذوفاً ولو ما لمسته", () => {
  const base = [item("1", "a")];
  assert.deepEqual(merge(base, [item("1", "a"), item("2", "n")], []), [item("2", "n")]);
});

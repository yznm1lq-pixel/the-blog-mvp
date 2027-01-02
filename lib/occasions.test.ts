import assert from "node:assert/strict";
import test from "node:test";
import { eventsIn, monthCells, upcoming } from "./occasions.ts";

test("يناير 2027 يبدأ الجمعة وفيه 31 يوماً", () => {
  const cells = monthCells(2027, 0);
  assert.equal(cells.indexOf("2027-01-01"), 5);
  assert.equal(cells.at(-1), "2027-01-31");
});

test("المناسبة السنوية تتكرر من سنتها، وغيرها مرة واحدة", () => {
  const own = [{ id: "a", date: "2027-04-01", name: "ذكرى التأسيس", yearly: true }, { id: "b", date: "2027-04-02", name: "معرض", yearly: false }];
  assert.deepEqual(eventsIn(2028, own).map((e) => e.date), ["2028-04-01"]);
  assert.equal(eventsIn(2026, own).length, 0);
  assert.equal(upcoming("2027-04-02", own)[0].name, "معرض");
});

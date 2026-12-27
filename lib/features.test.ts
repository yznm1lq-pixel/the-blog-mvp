import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyLive, readiness, stat } from "./live.ts";
import { buildReport } from "./report.ts";
import { merge } from "./sync.ts";
import { seed } from "./seed.ts";
import { workbook } from "./xlsx.ts";

const reading = (date: string, followers: number) => ({ id: date, account: "a", date, followers, views: 1000, interactions: 30, posts: 5 });

test("آخر قراءة والفرق ونسبة التفاعل", () => {
  const live = { ...emptyLive(), readings: [reading("2026-12-20", 120), reading("2026-12-10", 100)] };
  assert.deepEqual(stat(live, "a", "followers"), { value: 120, delta: 20, date: "2026-12-20" });
  assert.equal(stat(live, "a", "engagement")!.value, 3);
  assert.equal(stat(live, "x", "followers"), null);
  assert.equal(readiness(live, { id: "a", platform: "إكس", handle: "@x", hasBio: true, hasLink: true }, { logo: true, about: true }, "2026-12-22").score, 100);
});

test("التقرير يحسب الفترة المحددة فقط", () => {
  const s = seed();
  const r = buildReport(s.items, s.members, ["idea", "published"], "2000-01-01", "2000-01-31", "2026-12-28");
  assert.equal(r.rows.length, 0);
  const all = buildReport(s.items, s.members, ["idea", "published"], "2000-01-01", "2100-01-01", "2026-12-28");
  assert.equal(all.rows.length, s.items.length);
  assert.equal(all.summary[1][1], s.items.filter((i) => i.publishedAt).length);
});

test("دمج «مباشر»: تعديلي يغلب وإلا فالبعيد", () => {
  const base = { items: [], log: [], brand: seed().brand, live: emptyLive() };
  const remote = { ...base, live: { ...emptyLive(), pins: ["a:followers"] } };
  assert.deepEqual(merge(base, base, remote).live?.pins, ["a:followers"]);
  const local = { ...base, live: { ...emptyLive(), pins: ["b:views"] } };
  assert.deepEqual(merge(base, local, remote).live?.pins, ["b:views"]);
});

test("ملف Excel يُبنى", async () => {
  const bytes = await workbook([{ name: "ملخص", rows: [["=1+1", 2]] }]);
  assert.equal(bytes[0], 0x50);
});

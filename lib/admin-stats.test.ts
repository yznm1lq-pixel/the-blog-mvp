import assert from "node:assert/strict";
import test from "node:test";
import { perDay, ratings } from "./admin-stats.ts";

test("الأحداث تتوزع على أيامها وما قبل المدة يُهمل", () => {
  const now = new Date("2027-01-10T12:00:00");
  const out = perDay([[{ created_at: "2027-01-10T09:00:00" }], [{ created_at: "2027-01-10T10:00:00" }, { created_at: "2027-01-09T10:00:00" }, { created_at: "2026-12-01T10:00:00" }]], 3, now);
  assert.deepEqual(out.map((x) => x.n), [0, 1, 2]);
});
test("توزيع التقييمات", () => {
  assert.deepEqual(ratings([{ rating: 5 }, { rating: 5 }, { rating: 2 }]).map((x) => x.n), [2, 0, 0, 1, 0]);
});

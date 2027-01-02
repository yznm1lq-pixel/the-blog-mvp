import assert from "node:assert/strict";
import { test } from "node:test";
import { hello, invite } from "./messages.ts";

test("الرسالة تخاطب الاسم الأول وتذكر ما يتعبه فقط", () => {
  const p = { name: "سارة محمد", email: "s@x.co", needs: "أصمّمه" };
  assert.match(hello(p), /^أهلاً سارة 👋/);
  assert.match(invite(p, "https://x/y"), /https:\/\/x\/y\n2\. .*s@x\.co/s);
  assert.match(hello(p), /المصمم/);
  assert.doesNotMatch(hello(p), /بنك الأفكار/);
  assert.match(hello({ ...p, needs: "" }), /بنك الأفكار/);
});

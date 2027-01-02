import assert from "node:assert/strict";
import { test } from "node:test";
import { phone } from "./phone.ts";

test("الصيغ الشائعة للجوال السعودي تتوحّد", () => {
  for (const v of ["0501234567", "501234567", "+966 50 123 4567", "00966501234567", "966501234567", "٠٥٠١٢٣٤٥٦٧"]) assert.equal(phone(v), "+966501234567");
});
test("رقم دولي يُقبل، والناقص يُرفض", () => {
  assert.equal(phone("+971501234567"), "+971501234567");
  for (const v of ["050123", "abc", "", "+9660501234567", "1234567890"]) assert.equal(phone(v), "");
});

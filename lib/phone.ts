/** يحوّل الرقم إلى الصيغة الدولية، ويقبل الأرقام العربية. يعيد فارغاً إذا ما كان رقماً صالحاً */
export function phone(raw: string): string {
  let v = raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[\s\-()]/g, "");
  if (v.startsWith("00")) v = `+${v.slice(2)}`;
  else if (/^05\d{8}$/.test(v)) v = `+966${v.slice(1)}`;
  else if (/^5\d{8}$/.test(v)) v = `+966${v}`;
  else if (/^9665\d{8}$/.test(v)) v = `+${v}`;
  if (v.startsWith("+966")) return /^\+9665\d{8}$/.test(v) ? v : "";
  return /^\+[1-9]\d{8,14}$/.test(v) ? v : "";
}

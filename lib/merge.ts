// دمج ثلاثي: ما غيّرته أنا منذ آخر مزامنة يُطبَّق فوق ما حفظه زميلي
type Json = unknown;
type Item = { id: string };

const sorted = (_: string, v: Json) => (isObject(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v);
const same = (a: Json, b: Json) => JSON.stringify(a, sorted) === JSON.stringify(b, sorted);
const isObject = (v: Json): v is Record<string, Json> => !!v && typeof v === "object" && !Array.isArray(v);
const isList = (v: Json): v is Item[] => Array.isArray(v) && v.every((x) => isObject(x) && typeof x.id === "string");

export function merge(base: Json, mine: Json, theirs: Json): Json {
  if (same(mine, base)) return theirs;
  if (same(theirs, base)) return mine;
  if (isList(mine) && isList(theirs)) {
    const was = new Map((isList(base) ? base : []).map((x) => [x.id, x]));
    const now = new Map(mine.map((x) => [x.id, x]));
    const other = new Map(theirs.map((x) => [x.id, x]));
    const added = mine.filter((x) => !was.has(x.id) && !other.has(x.id));
    const kept = theirs.flatMap((t) => {
      const m = now.get(t.id), b = was.get(t.id);
      if (!m) return b ? [] : [t]; // حذفته أنا
      return [merge(b, m, t) as Item];
    });
    return [...added, ...kept];
  }
  if (isObject(mine) && isObject(theirs)) {
    const b = isObject(base) ? base : {};
    const keys = new Set([...Object.keys(mine), ...Object.keys(theirs)]);
    return Object.fromEntries([...keys].map((k) => [k, merge(b[k], mine[k], theirs[k])]).filter(([, v]) => v !== undefined));
  }
  return mine; // تعارض على القيمة نفسها: الأحدث محلياً
}

// حسابات لوحة الإدارة
type Dated = { created_at: string };
const key = (d: Date) => d.toLocaleDateString("en-CA");

/** عدد الأحداث لكل يوم، من الأقدم إلى اليوم */
export function perDay(lists: Dated[][], days: number, now: Date) {
  const out = Array.from({ length: days }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (days - 1 - i));
    return { day: key(d), n: 0 };
  });
  const at = new Map(out.map((x) => [x.day, x]));
  for (const item of lists.flat()) {
    const slot = at.get(key(new Date(item.created_at)));
    if (slot) slot.n++;
  }
  return out;
}

/** كم مرة تكرر كل تقييم من ١ إلى ٥ */
export const ratings = (list: { rating: number }[]) => [5, 4, 3, 2, 1].map((stars) => ({ stars, n: list.filter((x) => x.rating === stars).length }));

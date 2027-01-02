import type { Occasion } from "./rowad-state.ts";

export type Event = { date: string; name: string; tip: string; approx: boolean; own?: string };

/** مناسبات سعودية. التواريخ الهجرية تقديرية حتى يثبت الهلال */
export const OCCASIONS: Event[] = [
  { date: "2027-02-08", name: "أول رمضان", tip: "جدول محتوى الشهر قبل ما يبدأ.", approx: true },
  { date: "2027-02-22", name: "يوم التأسيس", tip: "قصة بداية جهتكم، بنفس روح اليوم.", approx: false },
  { date: "2027-03-10", name: "عيد الفطر", tip: "معايدة من الفريق.", approx: true },
  { date: "2027-03-11", name: "يوم العلم", tip: "منشور قصير بهوية خضراء.", approx: false },
  { date: "2027-05-16", name: "عيد الأضحى", tip: "معايدة وخبر الإجازة.", approx: true },
  { date: "2027-09-23", name: "اليوم الوطني", tip: "إنجازات السنة بأرقامها.", approx: false },
  { date: "2027-10-05", name: "يوم المعلم", tip: "شكر لمن درّب وعلّم.", approx: false },
];

/** العامة مع مناسبات الجهة في سنة معيّنة، مرتبة. المتكررة تظهر من سنتها فصاعداً */
export function eventsIn(year: number, own: Occasion[]): Event[] {
  const mine = own
    .filter((o) => (o.yearly ? Number(o.date.slice(0, 4)) <= year : o.date.startsWith(`${year}-`)))
    .map((o) => ({ date: `${year}${o.date.slice(4)}`, name: o.name, tip: o.yearly ? "مناسبتكم السنوية." : "مناسبة أضفتوها.", approx: false, own: o.id }));
  return [...OCCASIONS.filter((o) => o.date.startsWith(`${year}-`)), ...mine].sort((a, b) => a.date.localeCompare(b.date));
}

export const upcoming = (today: string, own: Occasion[] = []) => {
  const year = Number(today.slice(0, 4));
  return [...eventsIn(year, own), ...eventsIn(year + 1, own)].filter((o) => o.date >= today);
};

/** أيام الشهر مسبوقة بفراغات حتى يبدأ الأسبوع من الأحد */
export function monthCells(year: number, month: number): (string | null)[] {
  const blanks = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return [...Array<null>(blanks).fill(null), ...Array.from({ length: days }, (_, i) => `${year}-${String(month + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`)];
}

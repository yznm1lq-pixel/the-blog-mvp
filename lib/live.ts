// «مباشر»: حسابات الجهة وقراءاتها. الأرقام يدخلها الفريق إلى أن يُربط السحب التلقائي من المنصات.
export const PLATFORMS = ["إنستقرام", "إكس", "لينكدإن", "تيك توك", "يوتيوب", "سناب شات", "الموقع"] as const;

export type Account = { id: string; platform: string; handle: string; hasBio?: boolean; hasLink?: boolean };
export type Reading = {
  id: string; account: string; date: string;
  followers: number; views: number; interactions: number; posts: number;
  female?: number; age?: string; city?: string; comments?: string;
};
export type Live = { accounts: Account[]; readings: Reading[]; pins: string[] };
export const emptyLive = (): Live => ({ accounts: [], readings: [], pins: [] });

export const METRICS = [
  ["followers", "المتابعون"], ["views", "المشاهدات"], ["interactions", "التفاعلات"], ["posts", "المنشورات"], ["engagement", "نسبة التفاعل"],
] as const;
export type Metric = (typeof METRICS)[number][0];

export const history = (live: Live, account: string) => live.readings.filter((r) => r.account === account).sort((a, b) => a.date.localeCompare(b.date));

export function valueOf(r: Reading, m: Metric): number {
  return m === "engagement" ? (r.views ? Math.round((r.interactions / r.views) * 1000) / 10 : 0) : r[m];
}

/** آخر قيمة والفرق عن القراءة التي قبلها */
export function stat(live: Live, account: string, m: Metric) {
  const list = history(live, account);
  const last = list[list.length - 1], prev = list[list.length - 2];
  if (!last) return null;
  const value = valueOf(last, m);
  return { value, delta: prev ? Math.round((value - valueOf(prev, m)) * 10) / 10 : null, date: last.date };
}

export type Check = { ok: boolean; label: string; tip: string };

/** جاهزية الحساب من بنود يمكن التحقق منها، لا من تخمين */
export function readiness(live: Live, account: Account, identity: { logo: boolean; about: boolean }, today: string): { score: number; checks: Check[] } {
  const list = history(live, account.id);
  const last = list[list.length - 1];
  const age = last ? (Date.parse(today) - Date.parse(last.date)) / 86_400_000 : Infinity;
  const checks: Check[] = [
    { ok: identity.logo, label: "شعار الجهة مرفوع", tip: "ارفع الشعار من «هويتنا» ليتوحد شكل المنشورات." },
    { ok: identity.about, label: "تعريف الجهة مكتوب", tip: "اكتب «وش تقدمون» في «هويتنا»." },
    { ok: !!account.hasBio, label: "الحساب فيه نبذة واضحة", tip: "اكتب في نبذة الحساب ماذا تقدمون ولمن." },
    { ok: !!account.hasLink, label: "الحساب فيه رابط", tip: "ضع رابط الموقع أو صفحة النشرات في النبذة." },
    { ok: age <= 10, label: "القراءة حديثة", tip: "سجّل أرقام هذا الأسبوع." },
    { ok: !!last && last.posts >= 4, label: "أربعة منشورات أو أكثر في الفترة", tip: "ثبّتوا موعداً أسبوعياً في المسار." },
    { ok: !!last && valueOf(last, "engagement") >= 2, label: "نسبة التفاعل 2% فأكثر", tip: "جرّبوا سؤالاً مباشراً في آخر المنشور، وقارنوا النتيجة." },
  ];
  return { score: Math.round((checks.filter((c) => c.ok).length / checks.length) * 100), checks };
}

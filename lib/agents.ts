// وكلاء «الفزعة»: لكل وكيل مهمة واحدة، ويقرأ من هوية الجهة.
// النسخة التجريبية تعمل بقواعد محلية بدون نموذج ذكاء اصطناعي.
import type { AgentKey, Brand } from "./types.ts";

export type Review = { notes: string[]; text: string };
type Profile = { name: string; title: string; can: string[]; cannot: string[]; action: string };

export const AGENTS: Record<AgentKey, Profile> = {
  ideator: { name: "شرارة", title: "المفكر الإبداعي", action: "ولّد أفكاراً", can: ["يقترح عناوين وزوايا", "يضيف الفكرة إلى المسار"], cannot: ["لا يكتب نصاً", "لا يغيّر مادة قائمة"] },
  researcher: { name: "المنقّب", title: "الباحث", action: "استخرج ما يحتاج مصدراً", can: ["يحدد الجمل التي تحتاج دليلاً", "يفتح لك البحث عنها"], cannot: ["لا يخترع مصدراً", "لا يعدّل النص"] },
  writer: { name: "حِبر", title: "الكاتب", action: "ابنِ المسودة", can: ["يكتب مسودة من الفكرة والملاحظات"], cannot: ["لا يعتمد ولا ينشر", "لا يمسح ما كتبته"] },
  linguist: { name: "سيبويه", title: "المدقق اللغوي", action: "دقّق النص", can: ["يصحح الأخطاء وعلامات الترقيم", "ينبه للكلمات الممنوعة عندكم"], cannot: ["لا يضيف أفكاراً", "لا يغيّر المعنى"] },
  designer: { name: "ريشة", title: "المصمم", action: "صمّم الشرائح", can: ["يحوّل النص إلى شرائح بهويتكم"], cannot: ["لا يعدّل نص النشرة"] },
  publisher: { name: "مِرسال", title: "الناشر", action: "جهّز للنشر", can: ["ينشر المادة المعتمدة فقط"], cannot: ["لا ينشر قبل الاعتماد", "لا يعدّل المحتوى"] },
};

export function ideas(b: Brand, existing: string[] = []): string[] {
  const field = b.field && b.field !== "أخرى" ? b.field : "مجالكم";
  const who = b.audience.trim().split(/[\n.،,]/)[0] || "جمهوركم";
  return [
    `خمسة أسئلة يسألها ${who} عن ${field}`,
    `خطأ شائع في ${field} وكيف تتجنبه`,
    `من داخل ${b.name}: كيف نشتغل`,
    `دليل البداية في ${field}: أول ثلاث خطوات`,
    `قصة واحدة من ${who} وما تعلمناه منها`,
    `ما الذي تغيّر في ${field} هذه السنة؟`,
  ].filter((t) => !existing.includes(t));
}

/** الجمل التي فيها رقم أو ادعاء عام */
export function claims(body: string): string[] {
  return body
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .split(/(?<=[.!؟])\s+|\n+/)
    .map((s) => s.replace(/^[#>\- ]+/, "").trim())
    .filter((s) => s.split(/\s+/).length > 3 && /[0-9٠-٩]|٪|%|دراس|أبحاث|إحصا|نسبة|معظم|أغلب|أكثر|ثبت/.test(s));
}

export function draft(title: string, notes: string, b: Brand): string {
  const points = notes.split(/[\n،,]+/).map((s) => s.trim()).filter(Boolean);
  const list = (points.length ? points : ["النقطة الأولى", "النقطة الثانية", "النقطة الثالثة"]).map((p) => `- ${p}`).join("\n");
  const who = b.audience.trim() || "القارئ";
  const tone = b.tone.length ? `، بنبرة ${b.tone.join(" و")}` : "";
  return `[افتتاحية موجّهة إلى ${who}${tone}: موقف أو سؤال حول «${title}»]

## لماذا يهم الموضوع
[المشكلة كما يعيشها ${who}، في ثلاثة أسطر]

## أهم النقاط
${list}

## خطوة تبدأ بها اليوم
[إجراء واحد واضح]`;
}

const COMMON: [string, string][] = [
  ["انشاء الله", "إن شاء الله"], ["إنشاء الله", "إن شاء الله"], ["لاكن", "لكن"], ["هاذا", "هذا"],
  ["هاذه", "هذه"], ["ذالك", "ذلك"], ["الاسبوع", "الأسبوع"], ["الى", "إلى"],
];

/** تدقيق إملائي وترقيمي محدود بأخطاء واضحة، مع ملاحظات على الطول */
export function proofread(body: string, avoid = ""): Review {
  const notes: string[] = [];
  let text = body;
  const apply = (re: RegExp, to: string, label: string) => {
    const n = text.match(re)?.length ?? 0;
    if (!n) return;
    text = text.replace(re, to);
    notes.push(`${label} (${n})`);
  };
  for (const [wrong, right] of COMMON) apply(new RegExp(`(?<![\\p{L}\\p{M}])${wrong}(?![\\p{L}\\p{M}])`, "gu"), right, `«${wrong}» ← «${right}»`);
  apply(/(?<=\S)[ \t]{2,}/g, " ", "مسافات مكررة");
  apply(/(?<=[\p{Script=Arabic}\p{M}])[ \t]+(?=[،؛؟,;?!.:])/gu, "", "مسافة قبل علامة الترقيم");
  apply(/(?<=\p{Script=Arabic}),/gu, "،", "فاصلة لاتينية");
  apply(/(?<=\p{Script=Arabic});/gu, "؛", "فاصلة منقوطة لاتينية");
  apply(/(?<=\p{Script=Arabic})\?/gu, "؟", "علامة استفهام لاتينية");

  const repeated = text.match(/(?<![\p{L}\p{M}])([\p{L}\p{M}]{2,}) \1(?![\p{L}\p{M}])/gu);
  if (repeated) notes.push(`تأكد من التكرار: ${repeated.slice(0, 3).join("، ")}`);
  const banned = avoid.split(/[\n،,]+/).map((s) => s.trim()).filter((s) => s && text.includes(s));
  if (banned.length) notes.push(`كلمات تتجنبها جهتكم: ${banned.join("، ")}`);
  const long = text.split(/[.!؟\n]+/).filter((s) => s.trim().split(/\s+/).length > 30).length;
  if (long) notes.push(`${long} جملة تتجاوز 30 كلمة. قصّرها.`);
  if (!notes.length) notes.push("لم أجد أخطاء من القائمة التي أفحصها.");
  return { notes, text };
}

/** نص المنشور المرافق */
export function caption(title: string, body: string, field: string): string {
  const first = body.split(/\n+/).map((s) => s.trim()).find((s) => s && !/^[#>\-[!\u200b]/.test(s)) ?? "";
  const hook = first.split(/(?<=[.!؟])\s+/)[0] ?? "";
  const tag = (s: string) => "#" + s.trim().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_|_$/g, "");
  return [title, hook, [field, "صناعة المحتوى"].filter(Boolean).map(tag).join(" ")].filter(Boolean).join("\n\n");
}

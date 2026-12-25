// وكلاء «فزعة الفريق» — النسخة التجريبية تعمل بقواعد محلية، بدون نموذج ذكاء اصطناعي.
// لربط نموذج لاحقاً: استبدل هذه الدوال بطلب إلى مسار خادم محمي بتسجيل دخول.

export type Review = { notes: string[]; text: string };

/** يبني هيكل مسودة من العنوان والملاحظات */
export function draftOutline(title: string, notes: string): string {
  const points = notes.split(/[\n،,]+/).map((s) => s.trim()).filter(Boolean);
  const list = (points.length ? points : ["النقطة الأولى", "النقطة الثانية", "النقطة الثالثة"]).map((p) => `- ${p}`).join("\n");
  return `[افتتاحية: موقف أو سؤال يلمس القارئ حول «${title}»]

## لماذا يهم الموضوع
[المشكلة كما يعيشها القارئ، في ثلاثة أسطر]

## أهم النقاط
${list}

## خطوة تبدأ بها اليوم
[إجراء واحد واضح]`;
}

/** مراجعة البناء. يقترح ملاحظات ويقسم الفقرات الطويلة فقط. */
export function editReview(body: string): Review {
  const notes: string[] = [];
  const paragraphs = body.split(/\n{2,}/);
  const words = body.replace(/!\[[^\]]*\]\([^)]*\)/g, "").split(/\s+/).filter(Boolean).length;
  if (words < 80) notes.push(`النص ${words} كلمة، وهذا قصير لنشرة. أضف مثالاً أو قصة.`);
  if (words > 150 && !/^##\s/m.test(body)) notes.push("لا توجد عناوين فرعية. أضف «## عنوان» قبل كل فكرة.");

  let split = 0;
  const out = paragraphs.map((p) => {
    if (/^(#|- |> )/.test(p.trim()) || p.split(/\s+/).length <= 70) return p;
    const sentences = p.split(/(?<=[.!؟])\s+/);
    if (sentences.length < 2) return p;
    split++;
    const mid = Math.ceil(sentences.length / 2);
    return `${sentences.slice(0, mid).join(" ")}\n\n${sentences.slice(mid).join(" ")}`;
  });
  if (split) notes.push(`قسمت ${split} فقرة طويلة إلى فقرتين.`);

  const long = body.split(/[.!؟\n]+/).filter((s) => s.trim().split(/\s+/).length > 30).length;
  if (long) notes.push(`${long} جملة تتجاوز 30 كلمة. قصّرها.`);
  if (!notes.length) notes.push("البناء متماسك، لا ملاحظات على الطول أو التقسيم.");
  return { notes, text: out.join("\n\n") };
}

const COMMON: [string, string][] = [
  ["انشاء الله", "إن شاء الله"],
  ["إنشاء الله", "إن شاء الله"],
  ["لاكن", "لكن"],
  ["هاذا", "هذا"],
  ["هاذه", "هذه"],
  ["ذالك", "ذلك"],
  ["الاسبوع", "الأسبوع"],
  ["الى", "إلى"],
];

/** تدقيق إملائي وترقيمي محدود بأخطاء شائعة واضحة */
export function proofread(body: string): Review {
  const notes: string[] = [];
  let text = body;
  const apply = (re: RegExp, to: string, label: string) => {
    const n = text.match(re)?.length ?? 0;
    if (!n) return;
    text = text.replace(re, to);
    notes.push(`${label} (${n})`);
  };
  for (const [wrong, right] of COMMON) {
    apply(new RegExp(`(?<![\\p{L}\\p{M}])${wrong}(?![\\p{L}\\p{M}])`, "gu"), right, `«${wrong}» ← «${right}»`);
  }
  apply(/(?<=\S)[ \t]{2,}/g, " ", "مسافات مكررة");
  apply(/(?<=[\p{Script=Arabic}\p{M}])[ \t]+(?=[،؛؟,;?!.:])/gu, "", "مسافة قبل علامة الترقيم");
  apply(/(?<=\p{Script=Arabic}),/gu, "،", "فاصلة لاتينية");
  apply(/(?<=\p{Script=Arabic});/gu, "؛", "فاصلة منقوطة لاتينية");
  apply(/(?<=\p{Script=Arabic})\?/gu, "؟", "علامة استفهام لاتينية");

  const repeated = text.match(/(?<![\p{L}\p{M}])([\p{L}\p{M}]{2,}) \1(?![\p{L}\p{M}])/gu);
  if (repeated) notes.push(`تأكد من التكرار: ${repeated.slice(0, 3).join("، ")}`);
  if (!notes.length) notes.push("لم أجد أخطاء من القائمة التي أفحصها.");
  return { notes, text };
}

/** نص المنشور المرافق */
export function caption(title: string, body: string, field: string): string {
  const first = body.split(/\n+/).map((s) => s.trim()).find((s) => s && !/^[#>\-[!\u200b]/.test(s)) ?? "";
  const hook = first.split(/(?<=[.!؟])\s+/)[0] ?? "";
  const tag = (s: string) => "#" + s.trim().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_|_$/g, "");
  return [title, hook, "اسحب للتفاصيل ←", [field, "صناعة المحتوى"].filter(Boolean).map(tag).join(" ")].filter(Boolean).join("\n\n");
}

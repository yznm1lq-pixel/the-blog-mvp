// مساعد المحبرة: قوالب بداية، توزيع النص على الشرائح، وفحص قبل الإرسال. قواعد ثابتة بلا ذكاء اصطناعي
export const STARTERS = [
  { name: "خطوات", body: "اكتب هنا ليش يهم القارئ.\n\n## الخطوة الأولى\n\n## الخطوة الثانية\n\n## الخطوة الثالثة\n\n> الخلاصة في سطر" },
  { name: "قصة", body: "ابدأ من لحظة صارت فعلاً.\n\n## وش كانت المشكلة\n\n## وش سوينا\n\n## وش طلع لنا\n\n> الدرس في سطر" },
  { name: "خطأ وتصحيحه", body: "الغلط اللي يتكرر كثير:\n\n## ليش نوقع فيه\n\n## وش الصح\n\n## كيف تبدأ اليوم\n\n> جملة تنحفظ" },
  { name: "سؤال وجواب", body: "سؤال يوصلنا دايم.\n\n## الجواب المختصر\n\n## مثال\n\n## متى ما ينطبق\n\n> وش رأيك أنت؟" },
  { name: "إعلان", body: "وش عندنا ولمين.\n\n## وش بتطلع فيه\n- \n- \n\n## متى ووين\n\n> سجّل قبل ما تمتلئ المقاعد" },
];
export const HOOKS = ["ما أحد قال لك إن…", "قبل تسوي هذا، اعرف…", "ثلاث أشياء تعلمناها من…", "لو بنبدأ من جديد، كان…", "السؤال اللي يتكرر علينا:"];

export type Slide = { title: string; lines: string[] };
/** كل عنوان ## شريحة، وما قبله افتتاحية، وسطر > خاتمة */
export function outline(body: string): { intro: string[]; slides: Slide[]; close: string } {
  const intro: string[] = [], slides: Slide[] = [];
  let close = "";
  for (const raw of body.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("## ") || line === "##") slides.push({ title: line.slice(2).trim(), lines: [] });
    else if (line.startsWith(">")) close = line.slice(1).trim();
    else (slides.at(-1)?.lines ?? intro).push(line);
  }
  return { intro, slides, close };
}

export function checks(title: string, body: string): { ok: boolean; text: string }[] {
  const { intro, slides, close } = outline(body);
  const t = title.trim();
  return [
    { ok: t.length > 0 && t.split(/\s+/).length <= 9, text: "العنوان قصير (تسع كلمات أو أقل)" },
    { ok: intro.length > 0, text: "افتتاحية قبل أول عنوان" },
    { ok: slides.length >= 2, text: "مقسّم بعناوين ##" },
    { ok: slides.length > 0 && slides.every((s) => s.title && s.lines.some((l) => l !== "-")), text: "كل عنوان تحته كلام" },
    { ok: body.trim().length > 0 && body.split("\n").every((l) => l.length <= 220), text: "ما فيه فقرة طويلة تتعب القارئ" },
    { ok: close.length > 0, text: "خاتمة تبدأ بـ >" },
  ];
}

/** يضيف أو يزيل علامة في أول السطر الذي فيه المؤشر */
export function mark(body: string, at: number, sign: "## " | "- " | "> "): { body: string; at: number } {
  const start = body.lastIndexOf("\n", at - 1) + 1;
  const end = body.indexOf("\n", start);
  const line = body.slice(start, end < 0 ? body.length : end);
  const old = /^(## |- |> )/.exec(line)?.[0] ?? "";
  const next = (old === sign ? "" : sign) + line.slice(old.length);
  return { body: body.slice(0, start) + next + body.slice(start + line.length), at: Math.max(start, at + next.length - line.length) };
}

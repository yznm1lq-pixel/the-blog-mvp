// أسئلة طلب القالب: أقل ما يحتاجه المصمم ليبني قالباً صحيحاً من أول مرة
export const MAX_FILES = 6, FILE_LIMIT = 4_000_000, ANSWER_LIMIT = 8000;

export type Question = { key: string; label: string; options?: string[]; one?: boolean; hint?: string; rows?: number };
export const QUESTIONS: Question[] = [
  { key: "type", label: "نوع المحتوى", options: ["إعلان ورشة أو فعالية", "جلسة حوارية", "محتوى معرفي", "تهنئة ومناسبة", "إعلان منتج أو خدمة", "نتائج وإنجازات"] },
  { key: "size", label: "وين بينشر وبأي مقاس؟", options: ["طولي 4:5", "مربع", "ستوري 9:16", "عرضي", "للطباعة"] },
  { key: "shape", label: "صورة وحدة ولا شرائح؟", options: ["صورة", "شرائح"] },
  { key: "fields", label: "وش لازم يظهر في كل مرة؟", options: ["عنوان", "تاريخ ووقت", "مكان أو رابط", "اسم المقدّم", "صورة شخص", "صورة منتج أو مكان", "شعارات شركاء", "سعر", "رمز QR"] },
  { key: "mood", label: "الإحساس اللي تبونه", options: ["رسمي", "شبابي", "هادئ", "جريء", "فاخر", "مرح", "بسيط"] },
  { key: "audience", label: "مين جمهوركم؟", hint: "مثال: رواد أعمال مبتدئين، 20 إلى 35 سنة" },
  { key: "sample", label: "اكتب مثال حقيقي للنص اللي بيدخل القالب", hint: "العنوان والتفاصيل كما ستنشرونها", rows: 4 },
  { key: "like", label: "حسابات أو تصاميم تعجبكم، وليش؟", hint: "روابط، أو وصف للي يعجبكم فيها" },
  { key: "avoid", label: "وش ما تبونه أبداً؟", hint: "ألوان، أساليب، عناصر" },
  { key: "when", label: "متى تحتاجونه؟ وكم مرة بتستخدمونه؟", hint: "مثال: قبل 15 فبراير، ومرة كل أسبوع" },
];

export type Answers = Record<string, string | string[]>;
/** السؤال نفسه مفتاحاً للإجابة، والفارغ لا يُرسل */
export const answers = (picked: Answers): Record<string, string> =>
  Object.fromEntries(QUESTIONS.map((q) => { const v = picked[q.key]; return [q.label, (Array.isArray(v) ? v.join("، ") : v ?? "").trim()]; }).filter(([, v]) => v));

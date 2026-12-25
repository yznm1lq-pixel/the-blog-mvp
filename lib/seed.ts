import type { Brand, Item, Member, Stage, State } from "./types";

const day = 86_400_000;
const iso = (offset: number) => new Date(Date.now() + offset * day).toISOString();
const ymd = (offset: number) => iso(offset).slice(0, 10);

export const defaultBrand = (): Brand => ({
  name: "المدونة", field: "الإعلام وصناعة المحتوى", handle: "@almodawana", website: "", tagline: "من الفكرة إلى النشر",
  about: "", audience: "", tone: [], avoid: "", logo: "", palette: ["#0f4c6e", "#0f8b8d", "#7fd1cf", "#0b2a3c"],
  roles: { primary: "#0f4c6e", secondary: "#0f8b8d", accent: "#7fd1cf", ink: "#0b2a3c", bg: "#f7fbfb", soft: "#dcefee" },
  headFont: "Alexandria", bodyFont: "IBM Plex Sans Arabic", samples: [], configured: false,
});

export function seed(): State {
  const agents: Member[] = [
    { id: "a-writer", name: "الكاتب", role: "يبني مسودة أولى من الفكرة", kind: "agent", agent: "writer", dept: "editorial", present: true },
    { id: "a-editor", name: "المحرر", role: "يراجع البناء والإيقاع", kind: "agent", agent: "editor", dept: "editorial", present: true },
    { id: "a-proof", name: "المدقق", role: "يصحح الأخطاء الشائعة وعلامات الترقيم", kind: "agent", agent: "proofreader", dept: "editorial", present: true },
    { id: "a-design", name: "المصمم", role: "يحوّل النص إلى شرائح", kind: "agent", agent: "designer", dept: "studio", present: true },
    { id: "a-publish", name: "الناشر", role: "يجهّز نص المنشور ويعتمد النشر", kind: "agent", agent: "publisher", dept: "studio", present: true },
  ];
  const humans: Member[] = [
    { id: "me", name: "أنت", role: "مدير المحتوى", kind: "human", dept: "admin", present: true },
    { id: "h-sara", name: "سارة", role: "كاتبة", kind: "human", dept: "editorial", present: true },
    { id: "h-fahad", name: "فهد", role: "مصمم", kind: "human", dept: "studio", present: false },
  ];

  const item = (n: number, title: string, stage: Stage, assignee: string, due: number | null, extra: Partial<Item> = {}): Item => ({
    id: `s${n}`, title, stage, assignee,
    notes: "", body: "", channel: "النشرة البريدية",
    due: due === null ? "" : ymd(due),
    startedAt: stage === "idea" ? "" : ymd(-12 + n),
    createdAt: iso(-30 + n), publishedAt: "", ...extra,
  });

  const sample = `كل جهة عندها قصص، لكن القليل منها يصل للناس بانتظام. المشكلة ليست في الأفكار، المشكلة في الطريق بين الفكرة والنشر.

## لماذا تتعطل الأفكار
- لا أحد يملك الخطوة التالية
- المسودات موزعة بين المحادثات
- التصميم يبدأ متأخراً

## طريق واضح من سبع محطات
نبدأ بالفكرة، ثم البحث، ثم الكتابة والتحرير، ثم التصميم والاعتماد والنشر. كل محطة لها صاحب وموعد.

> ما لا يظهر في اللوحة لا يتحرك.`;

  return {
    plan: "team",
    brand: defaultBrand(),
    members: [...humans, ...agents],
    items: [
      item(1, "كيف تبني تقويم محتوى يصمد", "idea", "h-sara", null, { notes: "أمثلة من ثلاث جهات" }),
      item(2, "مقابلة مع رائد أعمال محلي", "research", "h-sara", 9),
      item(3, "من الفكرة إلى النشر في أسبوع", "writing", "h-sara", 3, { body: sample }),
      item(4, "دليل نبرة الصوت للجهة", "editing", "me", -1, { body: "انشاء الله ننشر الدليل هذا الاسبوع , لاكن قبل ذلك نحتاج مراجعة ؟\n\nالنبرة هي  الطريقة التي تتكلم بها الجهة مع جمهورها." }),
      item(5, "خمسة أخطاء في النشرات البريدية", "design", "h-fahad", 2, { channel: "لينكدإن" }),
      item(6, "حصاد الربع الأخير", "approved", "me", 4, { channel: "إكس" }),
      item(7, "لماذا نكتب؟", "published", "h-sara", null, { publishedAt: iso(-4) }),
      item(8, "أدوات الكاتب اليومية", "published", "me", null, { publishedAt: iso(-12), channel: "لينكدإن" }),
      item(9, "قصة أول مئة مشترك", "published", "h-sara", null, { publishedAt: iso(-20) }),
      item(10, "كيف نختار العناوين", "published", "h-sara", null, { publishedAt: iso(-34) }),
    ],
    log: [
      { id: "l1", who: "سارة", text: "بدأت كتابة «من الفكرة إلى النشر في أسبوع»", at: iso(-0.1) },
      { id: "l2", who: "أنت", text: "اعتمدت «حصاد الربع الأخير»", at: iso(-1) },
    ],
  };
}

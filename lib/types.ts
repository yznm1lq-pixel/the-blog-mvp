import type { SampleInfo } from "./analyze";
import type { Design } from "./design";
import type { Style } from "./style";
import type { Live } from "./live";
export const STAGES = [
  { id: "idea", label: "أفكار", color: "color-mix(in srgb, var(--a2) 80%, var(--p))" },
  { id: "research", label: "قيد البحث", color: "color-mix(in srgb, var(--a2) 55%, var(--p))" },
  { id: "writing", label: "قيد الكتابة", color: "color-mix(in srgb, var(--a2) 30%, var(--p))" },
  { id: "editing", label: "تحت التحرير", color: "var(--p)" },
  { id: "design", label: "تصميم", color: "color-mix(in srgb, var(--p) 65%, var(--ink))" },
  { id: "approved", label: "معتمد", color: "color-mix(in srgb, var(--p) 35%, var(--ink))" },
  { id: "published", label: "منشور", color: "var(--ink)" },
] as const;

export type Stage = (typeof STAGES)[number]["id"];

export type Item = {
  id: string;
  title: string;
  stage: Stage;
  notes: string;
  body: string;
  channel: string;
  assignee: string;
  startedAt: string; // تاريخ بدء العمل YYYY-MM-DD
  due: string; // موعد النشر المتوقع YYYY-MM-DD
  design?: Design;
  createdAt: string;
  publishedAt: string;
  scheduledAt?: string; // نشر مجدول في النشرات
};

export type AgentKey = "ideator" | "researcher" | "writer" | "linguist" | "designer" | "publisher";
export type Dept = "admin" | "editorial" | "studio";

export const DEPTS: { id: Dept; name: string; color: string }[] = [
  { id: "editorial", name: "غرفة التحرير", color: "var(--p)" },
  { id: "studio", name: "استوديو التصميم والنشر", color: "var(--a2)" },
  { id: "admin", name: "مكتب الإدارة", color: "var(--ink)" },
];

export type Member = {
  id: string;
  name: string;
  role: string;
  kind: "human" | "agent";
  agent?: AgentKey;
  dept: Dept;
  present: boolean;
  bio?: string;
  photo?: string;
  unit?: string; // القسم
};

export type Roles = { primary: string; secondary: string; accent: string; ink: string; bg: string; soft: string };

export type Brand = {
  name: string;
  field: string;
  handle: string;
  website: string;
  tagline: string;
  about: string;
  audience: string;
  tone: string[];
  avoid: string;
  logo: string;
  palette: string[];
  roles: Roles;
  headFont: string;
  bodyFont: string;
  samples: string[]; // معرّفات صور تصاميم سابقة
  sampleInfo: Record<string, SampleInfo>;
  styles?: Style[]; // قوالب خاصة من ملفات مرفوعة
  theme: "house" | "brand"; // ألوان واجهة المنصة
  configured: boolean;
  departments?: string[];
  manager?: string;
  designLink?: string; // مجلد أو أداة التصميم الخاصة بالجهة
};

export type PlanId = "solo" | "team" | "org";

const ALL_AGENTS: AgentKey[] = ["ideator", "researcher", "writer", "linguist", "designer", "publisher"];

export const PLANS: {
  id: PlanId;
  name: string;
  price: string;
  seats: number;
  agents: AgentKey[];
  features: string[];
}[] = [
  { id: "solo", name: "الكاتب", price: "مجاناً", seats: 1, agents: ["ideator", "linguist", "designer"], features: ["المسار والمحبرة", "مصمم الشرائح بهويتك", "شرارة وسيبويه وريشة"] },
  { id: "team", name: "الفريق", price: "49 ر.س / شهرياً", seats: 5, agents: ALL_AGENTS, features: ["حتى 5 أعضاء", "المكتب الافتراضي", "الوكلاء الستة"] },
  { id: "org", name: "الجهة", price: "149 ر.س / شهرياً", seats: Infinity, agents: ALL_AGENTS, features: ["أعضاء بلا حد", "الوكلاء الستة", "المنصة كلها بألوان جهتكم"] },
];

export type Activity = { id: string; who: string; text: string; at: string };

export type State = {
  items: Item[];
  members: Member[];
  brand: Brand;
  plan: PlanId;
  log: Activity[];
  live?: Live;
};

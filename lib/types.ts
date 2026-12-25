import type { Design } from "./design";
export const STAGES = [
  { id: "idea", label: "أفكار", color: "#6b7fa8" },
  { id: "research", label: "قيد البحث", color: "#3d6fa5" },
  { id: "writing", label: "قيد الكتابة", color: "#0f7f99" },
  { id: "editing", label: "تحت التحرير", color: "#0f8b8d" },
  { id: "design", label: "تصميم", color: "#2a9d8f" },
  { id: "approved", label: "معتمد", color: "#1f6f8b" },
  { id: "published", label: "منشور", color: "#2e7d5b" },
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
};

export type AgentKey = "writer" | "editor" | "proofreader" | "designer" | "publisher";
export type Dept = "admin" | "editorial" | "studio";

export const DEPTS: { id: Dept; name: string; color: string }[] = [
  { id: "editorial", name: "غرفة التحرير", color: "#6b7fa8" },
  { id: "studio", name: "استوديو التصميم والنشر", color: "#2a9d8f" },
  { id: "admin", name: "مكتب الإدارة", color: "#0f7f99" },
];

export type Member = {
  id: string;
  name: string;
  role: string;
  kind: "human" | "agent";
  agent?: AgentKey;
  dept: Dept;
  present: boolean;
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
  configured: boolean;
};

export type PlanId = "solo" | "team" | "org";

export const PLANS: {
  id: PlanId;
  name: string;
  price: string;
  seats: number;
  agents: AgentKey[];
  features: string[];
}[] = [
  { id: "solo", name: "الكاتب", price: "مجاناً", seats: 1, agents: ["proofreader", "designer"], features: ["لوحة المتابعة والكتابة", "شرائح بهويتك", "المدقق والمصمم"] },
  { id: "team", name: "الفريق", price: "149 ر.س / شهرياً", seats: 6, agents: ["writer", "editor", "proofreader", "designer", "publisher"], features: ["حتى 6 أعضاء", "المكتب الافتراضي", "فزعة الفريق كاملة (5 وكلاء)"] },
  { id: "org", name: "الجهة", price: "499 ر.س / شهرياً", seats: Infinity, agents: ["writer", "editor", "proofreader", "designer", "publisher"], features: ["أعضاء بلا حد", "فزعة الفريق كاملة", "هوية الجهة على كل المخرجات"] },
];

export type Activity = { id: string; who: string; text: string; at: string };

export type State = {
  items: Item[];
  members: Member[];
  brand: Brand;
  plan: PlanId;
  log: Activity[];
};

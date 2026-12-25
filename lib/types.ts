export const STAGES = [
  { id: "idea", label: "أفكار", color: "#8b6cff" },
  { id: "research", label: "قيد البحث", color: "#3f7bff" },
  { id: "writing", label: "قيد الكتابة", color: "#00b8cc" },
  { id: "editing", label: "تحت التحرير", color: "#ffab00" },
  { id: "design", label: "تصميم", color: "#ff5c8a" },
  { id: "approved", label: "معتمد", color: "#ff7a3d" },
  { id: "published", label: "منشور", color: "#14b86a" },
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
  due: string; // YYYY-MM-DD أو فارغ
  createdAt: string;
  publishedAt: string;
};

export type AgentKey = "writer" | "editor" | "proofreader" | "designer" | "publisher";
export type Dept = "admin" | "editorial" | "studio";

export const DEPTS: { id: Dept; name: string; color: string }[] = [
  { id: "editorial", name: "غرفة التحرير", color: "#8b6cff" },
  { id: "studio", name: "استوديو التصميم والنشر", color: "#ff5c8a" },
  { id: "admin", name: "مكتب الإدارة", color: "#00b8cc" },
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

export type Brand = {
  name: string;
  field: string;
  handle: string;
  primary: string;
  secondary: string;
  accent: string;
  logo: string;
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
  { id: "solo", name: "الكاتب", price: "مجاناً", seats: 1, agents: ["proofreader", "designer"], features: ["لوحة المتابعة والكتابة", "كروسيل بهويتك", "المدقق والمصمم"] },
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

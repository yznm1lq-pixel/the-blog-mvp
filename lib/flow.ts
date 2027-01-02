// خيط المادة الواحد: فكرة ← نص في المحبرة ← تصميم ← المسار
import type { Draft, Idea, Planned } from "./rowad-state";

// المادة بطاقة واحدة في plan، يشوفها البنك والمسار والمحبرة والمصمم

export const draftOf = (card: Planned, drafts: Draft[]) => drafts.find((d) => d.id === card.draft) ?? drafts.find((d) => d.idea === card.id);

export const draftFromIdea = (card: Planned, by: string, id: string, at: string): Draft =>
  ({ id, idea: card.id, title: card.title.slice(0, 120), body: card.note ?? "", by, updated: at });

const cardOf = (plan: Planned[], d: Draft) => plan.find((p) => p.draft === d.id) ?? plan.find((p) => p.id === d.idea && !p.draft);
const newCard = (d: Draft, assignee?: string): Planned => ({ id: `p-${d.id}`, title: d.title, date: "", status: "writing", draft: d.id, ...(assignee ? { assignee } : {}) });

/** يربط النص ببطاقته ويبدأ الكتابة */
export const startDraft = (plan: Planned[], card: string, draft: string): Planned[] =>
  plan.map((p) => (p.id === card ? { ...p, draft, status: p.status === "idea" ? "writing" : p.status } : p));

/** المحبرة تغيّرت: عنوان البطاقة يتبعها، والنص الجديد يأخذ بطاقة أول ما يتعنون */
export function followDrafts(plan: Planned[], before: Draft[], after: Draft[]): Planned[] {
  let next = plan;
  for (const d of after) {
    const was = before.find((x) => x.id === d.id);
    if (!d.title.trim() || was?.title === d.title) continue;
    const card = cardOf(next, d);
    if (card) next = next.map((p) => (p === card ? { ...p, title: d.title, draft: d.id } : p));
    else if (!was?.title.trim()) next = [...next, newCard(d)];
  }
  return next;
}

/** المحفوظ قبل التوحيد: أفكار البنك تصير بطاقات، ومرة واحدة كل نص بلا بطاقة يأخذ واحدة */
export function unify(plan: Planned[], ideas: Idea[], drafts: Draft[], orphans: boolean) {
  let next = plan;
  for (const i of ideas) {
    if (next.some((p) => p.id === i.id)) continue;
    const d = drafts.find((x) => x.idea === i.id);
    const linked = d && next.some((p) => p.draft === d.id);
    if (linked) continue;
    next = [...next, { id: i.id, title: i.text, date: "", status: d ? "writing" : "idea", by: i.by, ...(i.note ? { note: i.note } : {}), ...(d ? { draft: d.id } : {}) }];
  }
  if (orphans) for (const d of drafts) {
    if (!d.title.trim() || next.some((p) => p.draft === d.id)) continue;
    const card = cardOf(next, d) ?? next.find((p) => !p.draft && p.title === d.title);
    next = card ? next.map((p) => (p === card ? { ...p, draft: d.id } : p)) : [...next, newCard(d)];
  }
  return { plan: next, drafts };
}

/** يضيف النص للمسار أو يحدّث بطاقته. المرحلة لا ترجع للخلف من التصميم */
export function trackDraft(plan: Planned[], draft: Draft, status: "writing" | "design" | "review", id: string, assignee: string): Planned[] {
  const title = draft.title || "بلا عنوان";
  const found = cardOf(plan, draft);
  if (!found) return [...plan, { id, title, date: "", status, draft: draft.id, assignee }];
  const done = found.status === "ready" || found.status === "published";
  const next = status === "design" && (done || found.status === "review") ? found.status : status;
  return plan.map((p) => (p === found ? { ...p, title, status: next, draft: draft.id, assignee: p.assignee ?? assignee } : p));
}

export const ORDER: Planned["status"][] = ["idea", "writing", "design", "review", "ready", "published"];

/** نقل بطاقة لمرحلة. الاعتماد من المدير وحده */
export function move(plan: Planned[], id: string, status: Planned["status"], manager: boolean): Planned[] {
  if (status === "ready" && !manager) return plan;
  return plan.map((p) => (p.id === id && p.status !== status ? { ...p, status } : p));
}

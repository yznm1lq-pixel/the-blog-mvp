// خيط المادة الواحد: فكرة ← نص في المحبرة ← تصميم ← المسار
import type { Draft, Idea, Planned } from "./rowad-state";

export const draftFromIdea = (idea: Idea, by: string, id: string, at: string): Draft =>
  ({ id, idea: idea.id, title: idea.text.slice(0, 120), body: idea.note ?? "", by, updated: at });

/** يضيف النص للمسار أو يحدّث بطاقته. المرحلة لا ترجع للخلف من التصميم */
export function trackDraft(plan: Planned[], draft: Draft, status: "writing" | "design" | "review", id: string, assignee: string): Planned[] {
  const title = draft.title || "بلا عنوان";
  const found = plan.find((p) => p.draft === draft.id);
  if (!found) return [...plan, { id, title, date: "", status, draft: draft.id, assignee }];
  const done = found.status === "ready" || found.status === "published";
  const next = status === "design" && (done || found.status === "review") ? found.status : status;
  return plan.map((p) => (p === found ? { ...p, title, status: next } : p));
}

export const ORDER: Planned["status"][] = ["idea", "writing", "design", "review", "ready", "published"];

/** نقل بطاقة لمرحلة. الاعتماد من المدير وحده */
export function move(plan: Planned[], id: string, status: Planned["status"], manager: boolean): Planned[] {
  if (status === "ready" && !manager) return plan;
  return plan.map((p) => (p.id === id && p.status !== status ? { ...p, status } : p));
}

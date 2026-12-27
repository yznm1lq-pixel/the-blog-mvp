// تقرير المدير: يُحسب من المواد وحدها لفترة محددة
import type { Item, Member, Stage } from "./types.ts";

export type Report = {
  summary: [string, number][];
  members: { name: string; role: string; created: number; published: number; open: number; late: number }[];
  channels: [string, number][];
  stages: [Stage, number][];
  rows: Item[];
};

export function buildReport(items: Item[], members: Member[], stages: Stage[], from: string, to: string, today: string): Report {
  const inside = (d: string) => !!d && d.slice(0, 10) >= from && d.slice(0, 10) <= to;
  const created = items.filter((i) => inside(i.createdAt));
  const published = items.filter((i) => inside(i.publishedAt));
  // مواد لها أثر في الفترة: أُنشئت أو نُشرت أو موعدها فيها
  const rows = items.filter((i) => inside(i.createdAt) || inside(i.publishedAt) || inside(i.due));
  const open = rows.filter((i) => i.stage !== "published");
  const late = open.filter((i) => i.due && i.due < today);
  const took = published.filter((i) => i.startedAt).map((i) => Math.max(0, Math.round((Date.parse(i.publishedAt.slice(0, 10)) - Date.parse(i.startedAt)) / 86_400_000)));
  return {
    summary: [
      ["مواد جديدة", created.length],
      ["مواد منشورة", published.length],
      ["تحت العمل", open.length],
      ["متأخرة", late.length],
      ["متوسط أيام الإنجاز", took.length ? Math.round(took.reduce((a, b) => a + b, 0) / took.length) : 0],
    ],
    members: members.filter((m) => m.kind === "human").map((m) => ({
      name: m.name, role: m.role,
      created: created.filter((i) => i.assignee === m.id).length,
      published: published.filter((i) => i.assignee === m.id).length,
      open: open.filter((i) => i.assignee === m.id).length,
      late: late.filter((i) => i.assignee === m.id).length,
    })),
    channels: [...new Set(published.map((i) => i.channel))].map((c) => [c, published.filter((i) => i.channel === c).length]),
    stages: stages.map((s) => [s, rows.filter((i) => i.stage === s).length]),
    rows,
  };
}

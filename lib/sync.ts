// تحويل ودمج حالة المساحة المشتركة. دوال نقية ليسهل اختبارها.
import type { Activity, Item, State } from "./types.ts";

export type Shared = Pick<State, "items" | "brand" | "log" | "live">;

/** في الواجهة "me" هو المستخدم الحالي، وفي القاعدة معرّفه الحقيقي */
export function toCloud(s: Shared, uid: string, name: string): Shared {
  return {
    brand: s.brand,
    ...(s.live ? { live: s.live } : {}),
    items: s.items.map((i) => (i.assignee === "me" ? { ...i, assignee: uid } : i)),
    log: s.log.map((a) => (a.who === "أنت" ? { ...a, who: name } : a)),
  };
}
export function fromCloud(s: Shared, uid: string): Shared {
  return { brand: s.brand, ...(s.live ? { live: s.live } : {}), log: s.log ?? [], items: (s.items ?? []).map((i) => (i.assignee === uid ? { ...i, assignee: "me" } : i)) };
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** دمج ثلاثي: ما غيّرته أنا منذ آخر مزامنة يغلب، والباقي من النسخة البعيدة */
export function merge(base: Shared, local: Shared, remote: Shared): Shared {
  const was = new Map(base.items.map((i) => [i.id, i]));
  const mine = new Map(local.items.map((i) => [i.id, i]));
  const theirs = new Set(remote.items.map((i) => i.id));
  const items: Item[] = [];
  for (const r of remote.items) {
    const b = was.get(r.id), l = mine.get(r.id);
    if (!l) { if (!b) items.push(r); continue; } // حذفتها أنا
    items.push(b && same(b, l) ? r : l);
  }
  // مواد أضفتها، أو عدّلتها وحذفها غيري
  const added = local.items.filter((l) => !theirs.has(l.id) && (!was.has(l.id) || !same(was.get(l.id), l)));
  const log = new Map<string, Activity>([...remote.log, ...local.log].map((a) => [a.id, a]));
  const live = same(base.live, local.live) ? remote.live : local.live;
  return {
    ...(live ? { live } : {}),
    items: [...added, ...items],
    brand: same(base.brand, local.brand) ? remote.brand : local.brand,
    log: [...log.values()].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 30),
  };
}

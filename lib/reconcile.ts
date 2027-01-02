// ماذا نفعل بنسخة المتصفح عند جلب نسخة القاعدة: لا يضيع تعديل لم يُرفع
import { merge } from "./merge.ts";

export type Sync = { version: number; base?: string; dirty?: boolean };

/** يرجع ما يبقى في المتصفح. sync غير موجود يعني أن هذا الجهاز لم يتزامن قبل */
export function reconcile(sync: Sync | undefined, mine: string, theirs: string, version: number): string {
  if (!sync) return theirs;
  if (sync.base !== undefined) return JSON.stringify(merge(JSON.parse(sync.base), JSON.parse(mine), JSON.parse(theirs)));
  // علامة بالشكل القديم، بدون نسخة أساس
  if (!sync.dirty) return theirs;
  return sync.version === version ? mine : JSON.stringify(merge({}, JSON.parse(mine), JSON.parse(theirs)));
}

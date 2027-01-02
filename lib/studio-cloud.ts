"use client";

// حفظ الصفحة الخاصة في قاعدة البيانات. المتصفح نسخة عمل، والقاعدة هي المرجع.
import { mediaData, put, localMedia } from "./media";
import { spaceKeys, type SpaceId } from "./spaces";
import { supabase } from "./supabase";

const PARTS = ["state", "logos", "wordmark"] as const;
type Bundle = Partial<Record<(typeof PARTS)[number], unknown>>;

const read = (key: string) => { try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? undefined; } catch { return undefined; } };
export const snapshot = (id: SpaceId) => JSON.stringify(Object.fromEntries(PARTS.map((p) => [p, read(spaceKeys(id)[p])])));
export const markSync = (id: SpaceId, version: number, dirty: boolean) => localStorage.setItem(spaceKeys(id).sync, JSON.stringify({ version, dirty }));

export async function isMember(id: SpaceId) {
  const { data, error } = await supabase.from("studio_members").select("slug").eq("slug", id).maybeSingle();
  if (error) throw error;
  return !!data;
}
export async function claim(id: SpaceId, code: string) {
  const { data, error } = await supabase.rpc("claim_studio", { p_slug: id, p_code: code });
  if (error) throw error;
  return data === true;
}

/** يجلب النسخة المحفوظة إلى المتصفح. تعديل لم يُرفع على النسخة نفسها يبقى.
    merged: شعارات كانت على هذا الجهاز قبل أول مزامنة وتنتظر الرفع */
export async function pull(id: SpaceId): Promise<{ version: number; merged: boolean }> {
  let merged = false;
  const { data, error } = await supabase.from("studio_states").select("data,version").eq("slug", id).maybeSingle();
  if (error) throw error;
  if (!data) return { version: 0, merged };
  const local = read(spaceKeys(id).sync) as { version: number; dirty: boolean } | undefined;
  if (!(local?.dirty && local.version === data.version)) {
    const mine = local ? [] : ((read(spaceKeys(id).logos) as { id: string }[] | undefined) ?? []);
    for (const p of PARTS) {
      const v = (data.data as Bundle)[p];
      if (v === undefined) localStorage.removeItem(spaceKeys(id)[p]);
      else localStorage.setItem(spaceKeys(id)[p], JSON.stringify(v));
    }
    const theirs = ((data.data as Bundle).logos as { id: string }[] | undefined) ?? [];
    const extra = mine.filter((l) => !theirs.some((t) => t.id === l.id));
    if (extra.length) { localStorage.setItem(spaceKeys(id).logos, JSON.stringify([...theirs, ...extra])); merged = true; }
    markSync(id, data.version, false);
  }
  return { version: data.version, merged };
}

let uploaded: Set<string> | undefined, fontSize = 0;

/** يرفع الصور التي لم تُرفع بعد، ثم الحالة. يعيد null إذا سبقنا جهاز آخر */
export async function push(id: SpaceId, body: string, version: number): Promise<number | null> {
  if (!uploaded) {
    const { data, error } = await supabase.from("studio_media").select("id").eq("slug", id);
    if (error) throw error;
    uploaded = new Set(data.map((r) => r.id));
  }
  for (const [, media] of body.matchAll(/"(m[a-z0-9]{6,10})"/g)) {
    if (uploaded.has(media)) continue;
    const data = await localMedia(media);
    if (!data) continue;
    const { error } = await supabase.from("studio_media").upsert({ slug: id, id: media, data });
    if (error) throw error;
    uploaded.add(media);
  }
  const key = spaceKeys(id).font;
  const font = body.includes('"UploadedFont"') ? await localMedia(key) : undefined;
  if (font && font.length !== fontSize) {
    const { error } = await supabase.from("studio_media").upsert({ slug: id, id: key, data: font });
    if (error) throw error;
    fontSize = font.length;
  }
  const data = JSON.parse(body) as Bundle;
  if (!version) {
    const { error } = await supabase.from("studio_states").insert({ slug: id, data });
    if (error) { if (error.code === "23505") return null; throw error; }
    return 1;
  }
  const { data: rows, error } = await supabase.from("studio_states").update({ data, version: version + 1, updated_at: new Date().toISOString() }).eq("slug", id).eq("version", version).select("version");
  if (error) throw error;
  return rows.length === 1 ? version + 1 : null;
}

/** الخط المرفوع يُجلب إلى المتصفح إن لم يكن فيه */
export async function ensureFont(id: SpaceId) {
  const key = spaceKeys(id).font;
  const data = await mediaData(key);
  if (data) await put(key, data);
}
export function forget() { uploaded = undefined; fontSize = 0; }

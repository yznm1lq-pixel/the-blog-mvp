"use client";

import { agentMembers } from "./seed";
import { supabase } from "./supabase";
import { fromCloud, type Shared } from "./sync";
import type { Member, PlanId } from "./types";

export type Role = "manager" | "editor" | "writer" | "designer";
export const ROLES: [Role, string][] = [["manager", "مدير"], ["editor", "محرر"], ["writer", "كاتب"], ["designer", "مصمم"]];
export const roleName = (r: Role) => ROLES.find(([k]) => k === r)![1];
export const canPublish = (r: Role) => r === "manager" || r === "editor";

export type Cloud = { ws: string; wsName: string; uid: string; name: string; role: Role; plan: PlanId };
export type Row = { user_id: string; name: string; role: Role; last_seen: string; title?: string; unit?: string; bio?: string; photo?: string };

export function toMembers(rows: Row[], uid: string): Member[] {
  const humans: Member[] = rows.map((r) => ({
    id: r.user_id === uid ? "me" : r.user_id,
    name: r.name,
    role: r.title || roleName(r.role),
    bio: r.bio, photo: r.photo, unit: r.unit,
    kind: "human",
    dept: r.role === "manager" ? "admin" : r.role === "designer" ? "studio" : "editorial",
    present: r.user_id === uid || Date.now() - Date.parse(r.last_seen) < 150_000,
  }));
  return [...humans, ...agentMembers()];
}

export async function currentUser() {
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

/** المساحة التي ينتمي إليها المستخدم، أو null */
export async function findWorkspace(uid: string): Promise<Cloud | null> {
  const { data, error } = await supabase.from("members").select("workspace_id,name,role,workspaces(name,plan)").eq("user_id", uid).order("joined_at", { ascending: false }).limit(1);
  if (error) throw error;
  const m = data?.[0];
  if (!m) return null;
  const w = m.workspaces as unknown as { name: string; plan: PlanId };
  return { ws: m.workspace_id, wsName: w.name, uid, name: m.name, role: m.role as Role, plan: w.plan };
}

export async function pull(c: Cloud): Promise<{ shared: Shared; version: number }> {
  const { data, error } = await supabase.from("states").select("data,version").eq("workspace_id", c.ws).single();
  if (error) throw error;
  return { shared: fromCloud(data.data as Shared, c.uid), version: data.version };
}

export async function members(ws: string): Promise<Row[]> {
  const { data, error } = await supabase.from("members").select("user_id,name,role,last_seen,title,unit,bio,photo").eq("workspace_id", ws).order("joined_at");
  if (error) throw error;
  return data as Row[];
}

/** يحفظ فقط إن لم يغيّر أحد النسخة منذ قرأناها */
export async function push(c: Cloud, data: Shared, version: number): Promise<boolean> {
  const { data: rows, error } = await supabase.from("states").update({ data, version: version + 1, updated_at: new Date().toISOString() }).eq("workspace_id", c.ws).eq("version", version).select("version");
  if (error) throw error;
  return rows.length === 1;
}

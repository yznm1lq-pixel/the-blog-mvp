"use client";

// بلا تسجيل دخول: تجربة محفوظة في المتصفح. بعد الدخول: مساحة الفريق المشتركة في Supabase.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { currentUser, findWorkspace, members as fetchMembers, pull, push, toMembers, type Cloud } from "./cloud";
import { setMediaWorkspace } from "./media";
import { supabase } from "./supabase";
import { merge, toCloud, type Shared } from "./sync";
import { agentMembers, defaultBrand, seed } from "./seed";
import type { Activity, Item, Stage, State } from "./types";

const KEY = "almodawana:v1";

/** يكمّل بيانات النسخة السابقة بالحقول الجديدة */
function migrate(s: State): State {
  const d = defaultBrand();
  return {
    ...s,
    brand:
      // من لم يرفع شعاراً وبقي على ألوان النسخة السابقة ينتقل لألوان المدونة الجديدة
      !s.brand?.logo && s.brand?.roles?.primary === "#0f4c6e"
        ? { ...d, ...s.brand, roles: d.roles, palette: d.palette }
        : { ...d, ...s.brand, roles: { ...d.roles, ...s.brand?.roles } },
    members: [...s.members.filter((m) => m.kind === "human"), ...agentMembers()],
    items: s.items.map((i) => ({ ...i, startedAt: i.startedAt ?? "" })),
  };
}
export const uid = () => Math.random().toString(36).slice(2, 9);

type Store = State & {
  set: (fn: (s: State) => State) => void;
  addItem: (partial: Partial<Item>) => string;
  updateItem: (id: string, patch: Partial<Item>) => void;
  removeItem: (id: string) => void;
  log: Activity[];
  note: (who: string, text: string) => void;
  reset: () => void;
  saveError: boolean;
  cloud: Cloud | null;
  refreshMembers: () => Promise<void>;
};

const Ctx = createContext<Store | null>(null);

export function withStage(item: Item, stage: Stage): Item {
  const publishedAt = stage === "published" ? item.publishedAt || new Date().toISOString() : "";
  const startedAt = item.startedAt || (stage === "idea" ? "" : new Date().toLocaleDateString("en-CA"));
  return { ...item, stage, publishedAt, startedAt };
}

const shared = (s: State): Shared => ({ items: s.items, brand: s.brand, log: s.log, ...(s.live ? { live: s.live } : {}) });

function local(): State {
  try {
    const raw = localStorage.getItem(KEY);
    const loaded = raw ? (JSON.parse(raw) as State) : null;
    if (loaded && Array.isArray(loaded.items) && Array.isArray(loaded.members)) return migrate(loaded);
  } catch {}
  return seed();
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State | null>(null);
  const [cloud, setCloud] = useState<Cloud | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const latest = useRef<State | null>(null);
  latest.current = state;
  const synced = useRef<{ base: Shared; version: number } | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const user = await currentUser();
      const c = user ? await findWorkspace(user.id) : null;
      if (!c) { if (live) setState(local()); return; }
      const [remote, rows] = await Promise.all([pull(c), fetchMembers(c.ws)]);
      if (!live) return;
      const d = defaultBrand();
      const next: State = { ...remote.shared, brand: { ...d, ...remote.shared.brand }, plan: c.plan, members: toMembers(rows, c.uid) };
      synced.current = { base: shared(next), version: remote.version };
      setMediaWorkspace(c.ws);
      setCloud(c);
      setState(next);
    })().catch(() => live && setLoadError(true));
    const { data } = supabase.auth.onAuthStateChange((event) => { if (event === "SIGNED_OUT") location.reload(); });
    // مزامنة بين تبويبات التجربة المحلية
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue && !synced.current) setState(migrate(JSON.parse(e.newValue) as State));
    };
    window.addEventListener("storage", onStorage);
    return () => { live = false; data.subscription.unsubscribe(); window.removeEventListener("storage", onStorage); };
  }, []);

  /* المزامنة السحابية: ارفع تغييراتي، واسحب تغييرات غيري */
  const sync = useCallback(async (c: Cloud) => {
    const mine = latest.current, last = synced.current;
    if (!mine || !last || busy.current) return;
    busy.current = true;
    try {
      const changed = JSON.stringify(shared(mine)) !== JSON.stringify(last.base);
      if (changed && (await push(c, toCloud(shared(mine), c.uid, c.name), last.version))) {
        synced.current = { base: shared(mine), version: last.version + 1 };
      } else {
        const remote = await pull(c);
        if (remote.version !== last.version) {
          synced.current = { base: remote.shared, version: remote.version };
          setState((s) => s && { ...s, ...merge(last.base, shared(s), remote.shared) });
        }
      }
      setSaveError(false);
    } catch {
      setSaveError(true);
    } finally {
      busy.current = false;
    }
  }, []);

  const refreshMembers = useCallback(async () => {
    if (!cloud) return;
    const rows = await fetchMembers(cloud.ws);
    setState((s) => s && { ...s, members: toMembers(rows, cloud.uid) });
  }, [cloud]);

  useEffect(() => {
    if (!cloud) return;
    const beat = () => {
      if (document.visibilityState !== "visible") return;
      supabase.rpc("touch", { ws: cloud.ws }).then(() => refreshMembers().catch(() => {}));
    };
    beat();
    const a = setInterval(() => document.visibilityState === "visible" && sync(cloud), 4000);
    const b = setInterval(beat, 60_000);
    return () => { clearInterval(a); clearInterval(b); };
  }, [cloud, sync, refreshMembers]);

  useEffect(() => {
    if (!state || cloud) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }, [state, cloud]);

  // حفظ سريع بعد التوقف عن الكتابة، وتحذير عند الإغلاق قبل الحفظ
  useEffect(() => {
    if (!cloud || !state) return;
    const t = setTimeout(() => sync(cloud), 900);
    const warn = (e: BeforeUnloadEvent) => {
      if (synced.current && latest.current && JSON.stringify(shared(latest.current)) !== JSON.stringify(synced.current.base)) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => { clearTimeout(t); window.removeEventListener("beforeunload", warn); };
  }, [state, cloud, sync]);

  const set = useCallback((fn: (s: State) => State) => setState((s) => (s ? fn(s) : s)), []);

  // المادة المجدولة تصير «منشور» حين يحين وقتها
  useEffect(() => {
    const due = (i: Item) => i.scheduledAt && i.stage === "approved" && Date.parse(i.scheduledAt) <= Date.now();
    const flip = () => setState((s) => (s?.items.some(due) ? { ...s, items: s.items.map((i) => (due(i) ? { ...i, stage: "published", publishedAt: i.scheduledAt!, scheduledAt: "" } : i)) } : s));
    flip();
    const t = setInterval(flip, 30_000);
    return () => clearInterval(t);
  }, [!!state]); // eslint-disable-line react-hooks/exhaustive-deps

  // تغيير الباقة في المساحة السحابية من صلاحية المدير
  useEffect(() => {
    if (cloud?.role !== "manager" || !state || state.plan === cloud.plan) return;
    supabase.from("workspaces").update({ plan: state.plan }).eq("id", cloud.ws).then(({ error }) => !error && setCloud({ ...cloud, plan: state.plan }));
  }, [state, cloud]);

  const value = useMemo<Store | null>(() => {
    if (!state) return null;
    return {
      ...state,
      set,
      saveError,
      cloud,
      refreshMembers,
      addItem: (partial) => {
        const id = uid();
        const item: Item = {
          id, title: "فكرة جديدة", stage: "idea", notes: "", body: "", channel: "النشرة البريدية",
          assignee: "me", due: "", startedAt: "", createdAt: new Date().toISOString(), publishedAt: "", ...partial,
        };
        set((s) => ({ ...s, items: [withStage(item, item.stage), ...s.items] }));
        return id;
      },
      updateItem: (id, patch) =>
        set((s) => ({
          ...s,
          items: s.items.map((i) => (i.id !== id ? i : patch.stage ? withStage({ ...i, ...patch }, patch.stage) : { ...i, ...patch })),
        })),
      removeItem: (id) => set((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) })),
      note: (who, text) => set((s) => ({ ...s, log: [{ id: uid(), who, text, at: new Date().toISOString() }, ...s.log].slice(0, 30) })),
      reset: () => { if (!cloud) set(() => seed()); },
    };
  }, [state, set, saveError, cloud, refreshMembers]);

  if (loadError) return <div className="boot" role="alert">تعذّر الاتصال بمساحتكم. تأكد من الإنترنت وحدّث الصفحة.</div>;
  if (!value) return <div className="boot" role="status">نجهّز مساحتك…</div>;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}

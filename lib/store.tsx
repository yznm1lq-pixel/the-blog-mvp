"use client";

// مخزن تجريبي يحفظ في متصفح المستخدم. عند ربط Supabase يُستبدل هذا الملف فقط.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { defaultBrand, seed } from "./seed";
import type { Activity, Item, Stage, State } from "./types";

const KEY = "almodawana:v1";

/** يكمّل بيانات النسخة السابقة بالحقول الجديدة */
function migrate(s: State): State {
  const d = defaultBrand();
  return {
    ...s,
    brand: { ...d, ...s.brand, roles: { ...d.roles, ...s.brand?.roles } },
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
};

const Ctx = createContext<Store | null>(null);

export function withStage(item: Item, stage: Stage): Item {
  const publishedAt = stage === "published" ? item.publishedAt || new Date().toISOString() : "";
  const startedAt = item.startedAt || (stage === "idea" ? "" : new Date().toLocaleDateString("en-CA"));
  return { ...item, stage, publishedAt, startedAt };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State | null>(null);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let loaded: State | null = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) loaded = JSON.parse(raw) as State;
    } catch {}
    setState(loaded && Array.isArray(loaded.items) && Array.isArray(loaded.members) ? migrate(loaded) : seed());
    // مزامنة بين التبويبات
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) setState(migrate(JSON.parse(e.newValue) as State));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!state) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }, [state]);

  const set = useCallback((fn: (s: State) => State) => setState((s) => (s ? fn(s) : s)), []);

  const value = useMemo<Store | null>(() => {
    if (!state) return null;
    return {
      ...state,
      set,
      saveError,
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
      reset: () => set(() => seed()),
    };
  }, [state, set, saveError]);

  if (!value) return <div className="boot" role="status">نجهّز مساحتك…</div>;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}

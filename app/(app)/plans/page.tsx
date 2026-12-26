"use client";

import { Plans } from "@/components/plans";
import { useStore } from "@/lib/store";

export default function PlansPage() {
  const { plan, set } = useStore();
  return (
    <>
      <div className="pagehead"><h1>الباقات</h1></div>
      <Plans current={plan} onPick={(id) => set((s) => ({ ...s, plan: id }))} />
      <p className="muted">الأسعار مقترحة، والدفع غير مفعّل. التبديل هنا للتجربة فقط.</p>
    </>
  );
}

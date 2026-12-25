"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { PLANS, type PlanId } from "@/lib/types";

const NAV = [
  ["/dashboard", "لوحة المؤشرات", "#0f4c6e"],
  ["/board", "المتابعة", "#3d6fa5"],
  ["/write", "الكتابة", "#0f7f99"],
  ["/office", "المكتب", "#0f8b8d"],
  ["/team", "فزعة الفريق", "#2a9d8f"],
  ["/brand", "هوية الجهة", "#2e7d5b"],
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { plan, set, reset, saveError, brand } = useStore();
  const router = useRouter();

  useEffect(() => {
    const wanted = new URLSearchParams(location.search).get("plan");
    if (PLANS.some((p) => p.id === wanted)) set((s) => ({ ...s, plan: wanted as PlanId }));
    // أول دخول: نبدأ بالهوية
    if (!brand.configured && path !== "/brand") router.replace("/brand?welcome=1");
  }, [path, brand.configured, router, set]);
  return (
    <div className="shell">
      <aside className="glass side">
        <Link className="brandmark" href="/"><span className="drop" />المدونة</Link>
        <nav className="nav" aria-label="أقسام المنصة">
          {NAV.map(([href, label, color]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
              <span className="dot" style={{ "--c": color } as React.CSSProperties} />{label}
            </Link>
          ))}
        </nav>
        <div className="foot stack">
          <label className="field">الباقة (للتجربة)
            <select value={plan} onChange={(e) => set((s) => ({ ...s, plan: e.target.value as PlanId }))}>
              {PLANS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <p>نسخة تجريبية، بياناتها محفوظة في هذا المتصفح فقط.</p>
          <button className="btn small" onClick={() => confirm("ستُحذف تعديلاتك وترجع البيانات التجريبية. متابعة؟") && reset()}>إعادة ضبط التجربة</button>
        </div>
      </aside>
      <main className="main stack">
        {saveError && <p className="notice" role="alert">مساحة المتصفح ممتلئة ولم تُحفظ آخر التعديلات. صغّر الشعار أو احذف محتوى قديماً.</p>}
        {children}
      </main>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { PLANS, type PlanId } from "@/lib/types";

const NAV = [
  ["/dashboard", "الداشبورد", "#6c4dff"],
  ["/board", "المتابعة", "#3f7bff"],
  ["/write", "الكتابة", "#00b8cc"],
  ["/office", "المكتب", "#ffab00"],
  ["/team", "فزعة الفريق", "#ff5c8a"],
  ["/brand", "هوية الجهة", "#14b86a"],
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { plan, set, reset, saveError } = useStore();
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

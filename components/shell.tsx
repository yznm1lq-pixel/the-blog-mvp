"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Support } from "@/components/support";
import { roleName } from "@/lib/cloud";
import { loadFonts } from "@/lib/fonts";
import { useStore } from "@/lib/store";
import { themeVars } from "@/lib/theme";
import { PLANS, type PlanId } from "@/lib/types";

const NAV: [string, [string, string][]][] = [
  ["الشغل", [["/dashboard", "النبض"], ["/live", "مباشر"], ["/board", "المسار"], ["/write", "المحبرة"], ["/slides", "مصمم الشرائح"], ["/nashrat", "النشرات"]]],
  ["الفريق", [["/team", "الفزعة"], ["/office", "المكتب"], ["/reports", "التقارير"]]],
  ["الحساب", [["/brand", "هويتنا"], ["/plans", "الباقات"], ["/account", "الحساب والفريق"]]],
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { plan, set, saveError, brand, cloud, members } = useStore();
  const router = useRouter();

  useEffect(() => {
    const wanted = new URLSearchParams(location.search).get("plan");
    if (!cloud && PLANS.some((p) => p.id === wanted)) set((s) => ({ ...s, plan: wanted as PlanId }));
    // أول دخول: نبدأ بالهوية
    if (!brand.configured && !["/start", "/brand", "/account"].includes(path)) router.replace(cloud ? "/brand?welcome=1" : "/start");
  }, [path, brand.configured, cloud, router, set]);

  // هوية الحساب تلوّن المنصة كلها
  const own = brand.theme === "brand";
  useEffect(() => {
    const root = document.documentElement.style;
    if (!own) return;
    const vars: Record<string, string> = { ...themeVars(brand.roles), "--head": `"${brand.headFont}", sans-serif`, "--body": `"${brand.bodyFont}", sans-serif` };
    loadFonts(brand.headFont, brand.bodyFont).catch(() => {});
    for (const [k, v] of Object.entries(vars)) root.setProperty(k, v);
    return () => Object.keys(vars).forEach((k) => root.removeProperty(k));
  }, [own, brand.roles, brand.headFont, brand.bodyFont]);

  const user = cloud?.name ?? members.find((m) => m.id === "me")?.name ?? "زائر";

  // البداية بلا قوائم
  if (path === "/start") return <main className="landing">{children}<Support user={user} plan={plan} /></main>;

  return (
    <div className="shell">
      <aside className="side">
        <Link className="brandmark" href="/">
          {own && brand.logo ? <img src={brand.logo} alt="" /> : <span className="drop" />}
          {own ? brand.name : "المدونة"}
        </Link>
        <nav className="nav" aria-label="أقسام المنصة">
          {NAV.map(([group, links]) => (
            <div key={group} className="group">
              <span className="group-name">{group}</span>
              {links.map(([href, label]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>)}
            </div>
          ))}
        </nav>
        <div className="foot stack">
          {cloud ? (
            <p>{cloud.name}، {roleName(cloud.role)}<br />{cloud.wsName}</p>
          ) : (
            <>
              <label className="field">الباقة (للتجربة)
                <select value={plan} onChange={(e) => set((s) => ({ ...s, plan: e.target.value as PlanId }))}>
                  {PLANS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <p>تجربة محفوظة في هذا المتصفح فقط.</p>
              <Link className="btn small" href="/account">سجّل دخولك</Link>
            </>
          )}
        </div>
      </aside>
      <main className="main stack">
        {saveError && <p className="notice" role="alert">{cloud ? "تعذّر الحفظ في السحابة. نعيد المحاولة، فلا تغلق الصفحة." : "مساحة المتصفح ممتلئة ولم تُحفظ آخر التعديلات. صغّر الشعار أو احذف محتوى قديماً."}</p>}
        {children}
      </main>
      <Support user={cloud ? `${cloud.name} (${cloud.wsName})` : user} plan={plan} />
    </div>
  );
}

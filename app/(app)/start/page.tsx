"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Plans } from "@/components/plans";
import { renderSlide, SIZES } from "@/lib/design";
import { loadFonts } from "@/lib/fonts";
import { useStore } from "@/lib/store";
import { buildDesign, FIELDS } from "@/lib/templates";
import { PLANS, type Brand, type PlanId, type Roles } from "@/lib/types";

const MOODS: { name: string; note: string; roles: Roles; tone: string; font: string }[] = [
  { name: "رصين", note: "كحلي وكريمي، للجهات والمؤسسات", font: "IBM Plex Sans Arabic", tone: "رسمية", roles: { primary: "#1f3a5f", secondary: "#c9b79c", accent: "#b9874a", ink: "#14233b", bg: "#f6f2ea", soft: "#eae2d3" } },
  { name: "حيوي", note: "مرجاني وداكن، للفعاليات والشباب", font: "Alexandria", tone: "مرحة", roles: { primary: "#c2412d", secondary: "#f2a65a", accent: "#e4572e", ink: "#231f20", bg: "#fff6f0", soft: "#fde3d3" } },
  { name: "طبيعي", note: "أخضر ورملي، للصحة والقطاع غير الربحي", font: "Readex Pro", tone: "ودّية", roles: { primary: "#1f5c48", secondary: "#d9c7a3", accent: "#7fa46b", ink: "#14322a", bg: "#f7f4ec", soft: "#e8e6d6" } },
  { name: "معرفي", note: "بنفسجي هادئ، للتعليم والمعرفة", font: "Cairo", tone: "تعليمية", roles: { primary: "#4b3f8f", secondary: "#b7a8e0", accent: "#e0a43b", ink: "#1f1a3d", bg: "#f6f4fb", soft: "#e9e5f6" } },
];

function Sample({ brand }: { brand: Brand }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    loadFonts(brand.headFont, brand.bodyFont).then(() => {
      const cv = ref.current, c = cv?.getContext("2d");
      if (!cv || !c) return;
      const d = buildDesign("card", brand.tagline || "أول منشور بهويتكم", "نص", brand);
      const { w, h } = SIZES[d.size];
      cv.width = w * 0.3; cv.height = h * 0.3; c.scale(0.3, 0.3);
      renderSlide(c, d.slides[0], { brand, mode: d.mode, w, h, images: {} });
    });
  }, [brand]);
  return <canvas ref={ref} className="start-preview" aria-label="معاينة منشور بالهوية" />;
}

export default function Start() {
  const { brand, plan, set, cloud } = useStore();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [person, setPerson] = useState("");
  const [org, setOrg] = useState("");
  const [manager, setManager] = useState("");
  const [field, setField] = useState(brand.field);
  const [depts, setDepts] = useState<string[]>([""]);
  const [mood, setMood] = useState(0);
  const solo = plan === "solo";

  useEffect(() => {
    if (cloud) router.replace("/dashboard");
    const wanted = new URLSearchParams(location.search).get("plan");
    if (PLANS.some((p) => p.id === wanted)) { set((s) => ({ ...s, plan: wanted as PlanId })); setStep(2); }
  }, [cloud, router, set]);

  function register(e: React.FormEvent) {
    e.preventDefault();
    const name = solo ? person.trim() : org.trim();
    const boss = manager.trim() || person.trim();
    set((s) => ({
      ...s,
      brand: { ...s.brand, name, field, manager: solo ? "" : boss, departments: plan === "org" ? depts.map((d) => d.trim()).filter(Boolean) : [], handle: s.brand.handle === "@almodawana" ? "" : s.brand.handle },
      members: s.members.map((m) => (m.id === "me" ? { ...m, name: person.trim(), role: solo ? "صاحب المساحة" : boss === person.trim() ? "المدير" : "عضو" } : m)),
    }));
    setStep(3);
  }

  const done = (patch: Partial<Brand>, to = "/dashboard") => {
    set((s) => ({ ...s, brand: { ...s.brand, ...patch, configured: true } }));
    router.push(to);
  };
  const m = MOODS[mood];
  const trial: Brand = { ...brand, roles: m.roles, headFont: m.font, bodyFont: "IBM Plex Sans Arabic" };

  return (
    <>
      <nav className="glass row between">
        <Link className="brandmark" style={{ padding: 0 }} href="/"><span className="drop" />المدونة</Link>
        <span className="muted">خطوة {Math.min(step, 3)} من 3</span>
      </nav>

      {step === 1 && (
        <section className="stack">
          <h1>من أنتم؟ اختر الباقة اللي تجربها</h1>
          <Plans current={undefined} onPick={(id) => { set((s) => ({ ...s, plan: id })); setStep(2); }} />
          <p className="muted">التجربة مجانية ومحفوظة في متصفحك. عندك حساب؟ <Link href="/account"><u>ادخل</u></Link></p>
        </section>
      )}

      {step === 2 && (
        <form className="glass pad stack narrow" onSubmit={register}>
          <h1>عرّفنا عليكم</h1>
          <label className="field">اسمك<input required maxLength={40} value={person} onChange={(e) => setPerson(e.target.value)} /></label>
          {!solo && <label className="field">اسم الجهة<input required maxLength={80} value={org} onChange={(e) => setOrg(e.target.value)} /></label>}
          {!solo && <label className="field">اسم المدير<input maxLength={40} placeholder="اتركه فارغاً إن كنت أنت المدير" value={manager} onChange={(e) => setManager(e.target.value)} /></label>}
          <label className="field">المجال<select value={field} onChange={(e) => setField(e.target.value)}>{FIELDS.map((f) => <option key={f}>{f}</option>)}</select></label>
          {plan === "org" && (
            <fieldset className="stack">
              <legend>أقسامكم (اختياري)</legend>
              {depts.map((d, i) => <input key={i} aria-label={`القسم ${i + 1}`} maxLength={60} value={d} placeholder={i ? "" : "مثال: الإعلام"} onChange={(e) => setDepts(depts.map((x, k) => (k === i ? e.target.value : x)))} />)}
              {depts.length < 12 && <button type="button" className="btn small" onClick={() => setDepts([...depts, ""])}>+ قسم</button>}
            </fieldset>
          )}
          <div className="row between"><button type="button" className="btn" onClick={() => setStep(1)}>رجوع</button><button className="btn primary">التالي</button></div>
        </form>
      )}

      {step === 3 && (
        <section className="glass pad stack narrow">
          <h1>عندكم هوية بصرية؟</h1>
          <button className="btn primary" onClick={() => done({}, "/brand?welcome=1")}>نعم، بنضيفها</button>
          <button className="btn" onClick={() => setStep(4)}>لا، نطورها معكم</button>
          <button className="btn small" onClick={() => done({})}>تخطَّ الآن</button>
        </section>
      )}

      {step === 4 && (
        <section className="glass pad stack">
          <h1>وش الطابع اللي يشبهكم؟</h1>
          <div className="moods">
            {MOODS.map((x, i) => (
              <button key={x.name} className="mood" aria-pressed={mood === i} onClick={() => setMood(i)}>
                <span className="dots">{[x.roles.primary, x.roles.accent, x.roles.secondary, x.roles.bg].map((c) => <i key={c} style={{ background: c }} />)}</span>
                <b>{x.name}</b><span className="muted">{x.note}</span>
              </button>
            ))}
          </div>
          <label className="field">عبارة تعرّف بكم (تظهر على منشوراتكم)<input maxLength={70} value={brand.tagline} onChange={(e) => set((s) => ({ ...s, brand: { ...s.brand, tagline: e.target.value } }))} /></label>
          <Sample brand={trial} />
          <p className="muted">هذه نقطة بداية: ألوان وخط ونبرة. تعدلونها أو تضيفون الشعار لاحقاً من «هويتنا».</p>
          <div className="row between">
            <button className="btn" onClick={() => setStep(3)}>رجوع</button>
            <button className="btn primary" onClick={() => done({ roles: m.roles, palette: [m.roles.primary, m.roles.accent, m.roles.ink], headFont: m.font, tone: [m.tone], theme: "brand" })}>اعتمدوا هذي</button>
          </div>
        </section>
      )}
    </>
  );
}

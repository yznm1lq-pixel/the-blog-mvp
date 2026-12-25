import Link from "next/link";
import { PLANS, STAGES } from "@/lib/types";

export default function Landing() {
  return (
    <main className="landing">
      <nav className="glass row between">
        <span className="brandmark" style={{ padding: 0 }}><span className="drop" />المدونة</span>
        <span className="row">
          <a className="btn small" href="#plans">الباقات</a>
          <Link className="btn primary small" href="/dashboard">جرّب المنصة</Link>
        </span>
      </nav>

      <header className="hero">
        <h1>محتواك يمشي من الفكرة إلى النشر في مكان واحد</h1>
        <p>لوحة متابعة، مساحة كتابة تحوّل نشرتك إلى شرائح بهوية جهتك، ومكتب يجمع فريقك مع وكلاء يساعدونه.</p>
        <Link className="btn primary" href="/dashboard">افتح النسخة التجريبية</Link>
      </header>

      <div className="glass channel" aria-label="مراحل المحتوى">
        {STAGES.map((s, i) => (
          <a key={s.id} href="/board" style={{ "--c": s.color } as React.CSSProperties}>
            <b>{i + 1}</b><span>{s.label}</span>
          </a>
        ))}
      </div>

      <section className="stack" id="plans">
        <h2>الباقات</h2>
        <div className="plans">
          {PLANS.map((p) => (
            <article key={p.id} className="glass pad plan">
              <h3>{p.name}</h3>
              <div className="price">{p.price}</div>
              <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
              <Link className="btn" href={`/dashboard?plan=${p.id}`}>{p.id === "solo" ? "ابدأ ككاتب مجاناً" : `جرّب باقة ${p.name}`}</Link>
            </article>
          ))}
        </div>
        <p className="muted">الأسعار مقترحة للتجربة، والدفع غير مفعّل.</p>
      </section>
    </main>
  );
}

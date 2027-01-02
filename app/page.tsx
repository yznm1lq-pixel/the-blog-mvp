import Link from "next/link";
import { Plans } from "@/components/plans";
import { Support } from "@/components/support";
import { AGENTS } from "@/lib/agents";
import { STAGES } from "@/lib/types";

const FEATURES = [
  { shot: "board", title: "كل مادة لها مكان وصاحب وموعد", text: "المسار يبيّن أين وقفت كل فكرة، ومن يشتغل عليها، ومتى تُنشر.", points: ["سبع مراحل من الفكرة إلى النشر", "تاريخ البدء يتسجل تلقائياً وموعد النشر تحدده", "تقارير للمدير تتصدر إلى Excel"] },
  { shot: "slides", title: "من النص إلى منشور بهويتكم", text: "قوالب هادئة، وقالب خاص يُستخرج من محتواكم السابق أو من صورة تلهمكم.", points: ["كل عنصر قابل للتعديل", "تصدير PDF وصور، وPPTX يُستورد في كانفا", "ألوانكم وخطكم وشعاركم في كل شريحة"] },
  { shot: "dashboard", title: "أرقامكم في شاشة واحدة", text: "سجّلوا إحصاءات حساباتكم في «مباشر»، وثبّتوا ما يهمكم في لوحة المؤشرات.", points: ["المتابعون والمشاهدات والتفاعل", "جاهزية الحساب ومقترحات تحسينه", "إنتاج الفريق خلال ثمانية أسابيع"] },
];

const FAQ = [
  ["هل أحتاج حساباً لأجرّب؟", "لا. التجربة تعمل في متصفحك. الحساب مطلوب لمشاركة المساحة مع الفريق والنشر."],
  ["هل الوكلاء ذكاء اصطناعي؟", "ليس بعد. يعملون حالياً بقواعد ثابتة داخل المنصة، وربط نموذج ذكاء اصطناعي خطوة قادمة."],
  ["هل تنشر المنصة في حسابات التواصل تلقائياً؟", "النشر التلقائي في صفحة النشرات فقط، مع الجدولة. الشبكات الأخرى نجهز لكم النص ونفتح المحرر."],
  ["هل الدفع مفعّل؟", "لا. الأسعار المعروضة مقترحة للتجربة."],
];

export default function Landing() {
  return (
    <main className="landing">
      <nav className="glass row between">
        <span className="brandmark" style={{ padding: 0 }}><span className="drop" />المدونة</span>
        <span className="row">
          <a className="btn small" href="#features">المميزات</a>
          <a className="btn small" href="#plans">الباقات</a>
          <Link className="btn small" href="/nashrat">النشرات</Link>
          <details className="menu">
            <summary className="btn small">دخول</summary>
            <div className="glass">
              <Link href="/account">المنصة</Link>
              <Link href="/private">حساب خاص</Link>
            </div>
          </details>
          <Link className="btn primary small" href="/start">ابدأ التجربة</Link>
        </span>
      </nav>

      <header className="hero">
        <h1>محتواك يمشي من الفكرة إلى النشر في مكان واحد</h1>
        <p>مساحة لفريق المحتوى: يخطط ويكتب ويصمم بهوية جهته، وينشر نشرته، ويتابع أرقامه.</p>
        <span className="actions">
          <Link className="btn primary" href="/start">ابدأ التجربة المجانية</Link>
          <a className="btn" href="#features">شوف كيف تشتغل</a>
        </span>
      </header>

      <img className="shot" src="/shots/board.jpg" alt="صفحة المسار في المدونة" width={1360} height={850} />

      <div className="glass channel" aria-label="مراحل المحتوى">
        {STAGES.map((s, i) => (
          <a key={s.id} href="#features" style={{ "--c": s.color } as React.CSSProperties}>
            <b>{i + 1}</b><span>{s.label}</span>
          </a>
        ))}
      </div>

      <div className="stack" id="features" style={{ gap: 48 }}>
        {FEATURES.slice(1).concat(FEATURES[0]).map((f) => (
          <section key={f.shot} className="feature">
            <div><h2>{f.title}</h2><p>{f.text}</p><ul>{f.points.map((p) => <li key={p}>{p}</li>)}</ul></div>
            <img className="shot" src={`/shots/${f.shot}.jpg`} alt={f.title} width={1360} height={850} loading="lazy" />
          </section>
        ))}
      </div>

      <section className="stack">
        <h2>ستة وكلاء، لكل واحد مهمة</h2>
        <div className="crew">{Object.values(AGENTS).map((a) => <div key={a.name}><h3>{a.name}</h3><p className="muted">{a.title}. {a.can[0]}</p></div>)}</div>
      </section>

      <section className="stack" id="plans">
        <h2>الباقات</h2>
        <Plans />
        <p className="muted">الأسعار مقترحة للتجربة، والدفع غير مفعّل.</p>
      </section>

      <section className="glass pad faq">
        <h2>أسئلة متكررة</h2>
        {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </section>

      <footer className="site-foot">
        <span>المدونة، منصة صناعة المحتوى</span>
        <span className="row"><Link href="/start">ابدأ</Link><Link href="/nashrat">النشرات</Link><Link href="/account">دخول المنصة</Link><Link href="/private">حساب خاص</Link></span>
      </footer>
      <Support />
    </main>
  );
}

import Link from "next/link";
import { EarlyAccess } from "@/components/early-access";
import { Support } from "@/components/support";

const SOON = [
  { tone: "tangerine", size: "big", title: "مصمم الشرائح", text: "تكتب المحتوى ويطلع لك منشور بهويتك." },
  { tone: "lime", size: "", title: "المسار", text: "كل فكرة لها صاحب وموعد." },
  { tone: "violet", size: "", title: "المحبرة", text: "مكان هادي تكتب فيه." },
  { tone: "mint", size: "wide", title: "النشرات", text: "نشرتك تنشرها وتجدولها من نفس المكان." },
  { tone: "cobalt", size: "wide", title: "الأرقام", text: "تعرف وش اللي وصل للناس." },
  { tone: "pink", size: "wide", title: "المكتب", text: "فريقك كله قدامك." },
];

export default function ComingSoon() {
  return (
    <main className="mn">
      <nav className="row between">
        <span className="mn-mark"><span className="drop" />المدونة</span>
        <Link className="btn small" href="/private">حساب خاص</Link>
      </nav>

      <header className="mn-hero">
        <h1>المحتوى اللي يشبهك<br />قريباً<span className="mn-caret" aria-hidden="true" /></h1>
        <p>منصة عربية تجمع الفكرة والكتابة والتصميم والنشر في مكان واحد.</p>
        <a className="btn primary" href="#early">احصل على تجربة مسبقة</a>
      </header>

      <ul className="mn-grid" aria-label="قريباً في المنصة">
        {SOON.map((c) => (
          <li key={c.title} className={`mn-card ${c.size}`} style={{ "--c": `var(--${c.tone})` } as React.CSSProperties}>
            <h2>{c.title}</h2>
            <p>{c.text}</p>
            <span>قريباً</span>
          </li>
        ))}
      </ul>

      <section className="mn-early" id="early">
        <h2>خلّك من أوائل المجرّبين</h2>
        <p>اترك اسمك وبريدك، ونفتح لك التجربة قبل الإطلاق.</p>
        <EarlyAccess />
      </section>

      <footer className="row between">
        <span className="muted">المدونة</span>
        <Link className="muted" href="/private">حساب خاص</Link>
      </footer>
      <Support />
    </main>
  );
}

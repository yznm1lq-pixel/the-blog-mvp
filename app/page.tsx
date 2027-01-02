import Link from "next/link";
import { EarlyAccess } from "@/components/early-access";
import { Support } from "@/components/support";

const SOON = [
  { tone: "tomato", size: "big", title: "مصمم الشرائح", text: "تكتب المحتوى ويطلع لك منشور بهويتك." },
  { tone: "sun", size: "", title: "المسار", text: "كل فكرة لها صاحب وموعد." },
  { tone: "lilac", size: "", title: "المحبرة", text: "مكان هادي تكتب فيه." },
  { tone: "leaf", size: "wide", title: "النشرات", text: "نشرتك تنشرها وتجدولها من نفس المكان." },
  { tone: "sky", size: "wide", title: "الأرقام", text: "تعرف وش اللي وصل للناس." },
  { tone: "rose", size: "wide", title: "المكتب", text: "فريقك كله قدامك." },
];

export default function ComingSoon() {
  return (
    <main className="mn">
      <nav className="row between">
        <span className="mn-mark"><span className="drop" />المدونة</span>
        <Link className="btn small" href="/private">حساب خاص</Link>
      </nav>

      <header className="mn-hero">
        <h1>المحتوى اللي يشبهك<br /><mark>قريباً</mark></h1>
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

import Link from "next/link";
import { EarlyAccess } from "@/components/early-access";
import { Support } from "@/components/support";

const SOON = [
  { tone: "tangerine", size: "big", title: "مصمم الشرائح", text: "اكتب، واختر قالبك، ونزّل بهويتك." },
  { tone: "lime", size: "", title: "المسار", text: "ولا فكرة تضيع: لها صاحب وموعد." },
  { tone: "violet", size: "", title: "المحبرة", text: "مزاج رايق وصفحة بيضاء لك." },
  { tone: "mint", size: "wide", title: "النشرات", text: "جدولها وارتاح، توصل بوقتها." },
  { tone: "cobalt", size: "wide", title: "الأرقام", text: "وش ضرب ووش ما ضرب؟ تعرفها." },
  { tone: "pink", size: "wide", title: "المكتب", text: "فريقك كله على طاولة وحدة." },
];

const FLOW = [["فكرة", "lime"], ["كتابة", "violet"], ["تصميم", "tangerine"], ["اعتماد", "cobalt"], ["نشر", "mint"]];

export default function ComingSoon() {
  return (
    <main className="mn">
      <nav className="row between">
        <span className="mn-mark"><span className="drop" />المدونة</span>
        <Link className="btn small" href="/private">حساب خاص</Link>
      </nav>

      <header className="mn-hero">
        <h1>فكرة تدخل،<br />ومنشور يطلع<span className="mn-caret" aria-hidden="true" /></h1>
        <p>كل مراحل المحتوى من الفكرة إلى النشر، في مكان واحد. قريباً.</p>
        <ol className="flow" aria-label="مراحل المحتوى">
          {FLOW.map(([step, tone]) => <li key={step}><span style={{ "--c": `var(--${tone})` } as React.CSSProperties}>{step}</span></li>)}
        </ol>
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
        <h2>احجز مكانك بدري</h2>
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

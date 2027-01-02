"use client";

// نظرة عامة لصاحب المنصة: وش ينتظره، ووش يصير في الصفحات
import { useState } from "react";
import { day } from "@/components/requests";
import { perDay, quiet, ratings } from "@/lib/admin-stats";

export type PageStat = { slug: string; name: string; mode: "personal" | "team"; members: number; ideas: number; drafts: number; working: number; published: number; designs: number; updated_at: string | null };
export type Waiting = { tab: string; tone: string; label: string; n: number };
type Event = { created_at: string; text: string; tab: string };

const tone = (name: string) => ({ "--c": `var(--${name})` }) as React.CSSProperties;

export function Dashboard({ pages, waiting, events, feedback, activity, users, active, open }: {
  pages: PageStat[]; waiting: Waiting[]; events: Event[]; feedback: { rating: number }[]; activity: { created_at: string }[][]; users: number; active: number; open: (tab: string) => void;
}) {
  const [span, setSpan] = useState(14);
  const days = perDay(activity, span, new Date());
  const silent = quiet(pages, new Date());
  async function excel() {
    const { download, workbook } = await import("@/lib/xlsx");
    const rows = pages.map((p) => [p.name, p.mode === "personal" ? "شخصي" : "فريق", p.members, p.ideas, p.drafts, p.working, p.published, p.designs, p.updated_at ? p.updated_at.slice(0, 10) : "ما بدأ"]);
    download(await workbook([{ name: "الصفحات", rows: [["الصفحة", "النوع", "الأعضاء", "أفكار", "نصوص", "قيد العمل", "منشور", "تصاميم", "آخر تعديل"], ...rows] }]), `almodawana-${new Date().toLocaleDateString("en-CA")}.xlsx`);
  }
  const top = Math.max(1, ...days.map((d) => d.n));
  const stars = ratings(feedback);
  const most = Math.max(1, ...stars.map((s) => s.n));
  const average = feedback.length ? (feedback.reduce((a, b) => a + b.rating, 0) / feedback.length).toFixed(1) : null;
  const sum = (k: "ideas" | "drafts" | "working" | "published" | "designs") => pages.reduce((a, p) => a + p[k], 0);
  const todo = waiting.filter((w) => w.n > 0);
  return (
    <>
      <div className="admin-figures">
        <div style={tone("cobalt")}><b>{users}</b>مستخدم</div>
        <div style={tone("mint")}><b>{active}</b>فعّال آخر 30 يوم</div>
        <div style={tone("violet")}><b>{pages.length}</b>صفحة خاصة</div>
        <div style={tone("tangerine")}><b>{sum("published")}</b>منشور طلع</div>
      </div>

      <div className="admin-grid">
        <section className="dash-box">
          <h2>ينتظرك</h2>
          {!todo.length && <p className="muted">ما فيه شي معلّق.</p>}
          {todo.map((w) => <button key={w.tab} className="todo" style={tone(w.tone)} onClick={() => open(w.tab)}><b>{w.n}</b>{w.label}</button>)}
        </section>

        <section className="dash-box">
          <div className="row between">
            <h2>الحركة</h2>
            <div className="seg" role="group" aria-label="المدة">{[7, 14, 30].map((n) => <button key={n} aria-pressed={span === n} onClick={() => setSpan(n)}>{n} يوم</button>)}</div>
          </div>
          <p className="muted">طلبات وتقييمات وبلاغات وتسجيلات: {days.reduce((a, d) => a + d.n, 0)}</p>
          <div className="columns" data-dense={span > 14 || undefined} role="img" aria-label={days.map((d) => `${day(d.day)}: ${d.n}`).join("، ")}>
            {days.map((d) => <span key={d.day} title={`${day(d.day)}: ${d.n}`}><small>{d.n || ""}</small><i style={{ height: `${(d.n / top) * 100}%` }} /></span>)}
          </div>
          <p className="muted columns-ends"><span>{day(days[0].day)}</span><span>اليوم</span></p>
        </section>

        <section className="dash-box">
          <h2>التقييم</h2>
          {average ? <p><strong className="score">{average}</strong> من 5، من {feedback.length}</p> : <p className="muted">ما وصل أي تقييم.</p>}
          {average && <div className="bars">{stars.map((s) => <p key={s.stars}><span>{s.stars} من 5</span><span><i style={{ ...tone("lime"), width: `${(s.n / most) * 100}%` }} /></span><b>{s.n}</b></p>)}</div>}
        </section>

        <section className="dash-box">
          <h2>آخر ما وصل</h2>
          {!events.length && <p className="muted">ما وصل شي بعد.</p>}
          <ul className="feed">{events.slice(0, 6).map((e, i) => <li key={i}><button onClick={() => open(e.tab)}><span>{e.text}</span><small>{day(e.created_at)}</small></button></li>)}</ul>
        </section>
      </div>

      {silent.length > 0 && (
        <section className="dash-box">
          <h2>تحتاج متابعة</h2>
          <p className="muted">صفحات ما بدأت، أو ما تعدّلت من أسبوع.</p>
          <ul className="feed">{silent.map(({ page, days: d }) => <li key={page.slug} className="row between"><strong>{page.name}</strong><span className="chip">{d === null ? "ما بدأت" : `ساكتة من ${d} يوم`}</span></li>)}</ul>
        </section>
      )}

      <section className="dash-box">
        <div className="row between"><h2>الصفحات</h2><button className="btn small" onClick={excel}>نزّلها Excel</button></div>
        <p className="muted">أعداد فقط، بدون محتوى الصفحات. المجموع: {sum("ideas")} فكرة، {sum("drafts")} نص، {sum("working")} مادة قيد العمل، {sum("designs")} تصميم محفوظ.</p>
        <div className="tablewrap">
          <table>
            <thead><tr><th>الصفحة</th><th>النوع</th><th>الأعضاء</th><th>أفكار</th><th>نصوص</th><th>قيد العمل</th><th>منشور</th><th>تصاميم</th><th>آخر تعديل</th></tr></thead>
            <tbody>{pages.map((p) => (
              <tr key={p.slug}><td><strong>{p.name}</strong></td><td>{p.mode === "personal" ? "شخصي" : "فريق"}</td><td>{p.members} من {p.mode === "personal" ? 1 : 5}</td><td>{p.ideas}</td><td>{p.drafts}</td><td>{p.working}</td><td>{p.published}</td><td>{p.designs}</td><td>{p.updated_at ? day(p.updated_at) : "ما بدأ"}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </section>
    </>
  );
}

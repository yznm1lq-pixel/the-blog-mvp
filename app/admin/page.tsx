"use client";

// لوحة صاحب المنصة. الحماية الفعلية في قاعدة البيانات: غير الأدمن لا يقرأ شيئاً
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Dashboard, type PageStat } from "@/components/dashboard";
import { day, RequestFiles, STATUS, type Row } from "@/components/requests";
import { placeLink } from "@/lib/place";
import { supabase } from "@/lib/supabase";

type Join = { slug: string | null; user_id: string; email: string; name: string; note: string; status: "pending" | "approved" | "rejected"; created_at: string };
type Note = { id: number; email: string; slug: string; rating: number; message: string; status: "new" | "done"; created_at: string };
type Report = { id: number; kind: string; message: string; page: string; user_name: string; screen: string; status: "new" | "done"; created_at: string };
type Early = { id: number; name: string; email: string; note: string; status: "new" | "done"; created_at: string };
type Account = { email: string; pages: string; joined: string; last_seen: string | null };
type Data = { joins: Join[]; requests: Row[]; feedback: Note[]; reports: Report[]; early: Early[]; accounts: Account[]; spaces: { slug: string; name: string }[]; pages: PageStat[] };

const TABS = [
  { id: "joins", tone: "tangerine", label: "طلبات انضمام" },
  { id: "requests", tone: "lime", label: "طلبات قوالب" },
  { id: "feedback", tone: "mint", label: "تقييمات" },
  { id: "reports", tone: "cobalt", label: "بلاغات الدعم" },
  { id: "early", tone: "pink", label: "تجربة مسبقة" },
  { id: "accounts", tone: "violet", label: "حسابات فعّالة" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const MONTH = 30 * 86_400_000;
const active = (a: Account) => !!a.last_seen && Date.now() - Date.parse(a.last_seen) < MONTH;

export default function Admin() {
  const [step, setStep] = useState<"loading" | "denied" | "ready" | "error">("loading");
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<Tab | "home">("home");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const { data: auth } = await supabase.auth.getSession();
    if (!auth.session) return setStep("denied");
    const admin = await supabase.rpc("is_admin");
    if (admin.error) return setStep("error");
    if (admin.data !== true) return setStep("denied");
    const newest = (table: string) => supabase.from(table).select("*").order("created_at", { ascending: false }).limit(200);
    const all = await Promise.all([newest("studio_joins"), newest("studio_requests"), newest("studio_feedback"), newest("support_reports"), newest("early_access"), supabase.rpc("admin_accounts"), supabase.from("studio_spaces").select("slug,name").neq("slug", "admin").order("created_at"), supabase.rpc("admin_pages")]);
    if (all.some((r) => r.error)) return setStep("error");
    const [joins, requests, feedback, reports, early, accounts, spaces, pages] = all.map((r) => r.data) as [Join[], Row[], Note[], Report[], Early[], Account[], Data["spaces"], PageStat[]];
    setData({ joins, requests, feedback, reports, early, accounts, spaces, pages });
    setStep("ready");
  }, []);
  useEffect(() => { load(); }, [load]);

  async function run(job: PromiseLike<{ error: unknown }>, done = "") {
    setMsg("");
    const { error } = await job;
    if (error) return setMsg("ما تم التنفيذ. جرّب مرة ثانية.");
    setMsg(done);
    await load();
  }
  const mark = (table: string, key: string, value: string | number, status: string) => run(supabase.from(table).update({ status }).eq(key, value));

  if (step !== "ready" || !data) {
    return (
      <main className="rowad gate">
        {step === "loading" ? <p role="status">لحظة…</p> : (
          <div className="glass pad stack">
            <p>{step === "denied" ? "هذي الصفحة لصاحب المنصة. سجّل دخولك بحسابه." : "تعذّر جلب البيانات. تأكد من الاتصال."}</p>
            <Link className="btn primary" href="/private">حساب خاص</Link>
          </div>
        )}
      </main>
    );
  }

  const count: Record<Tab, number> = {
    joins: data.joins.filter((x) => x.status === "pending").length,
    requests: data.requests.filter((x) => x.status === "new").length,
    feedback: data.feedback.filter((x) => x.status === "new").length,
    reports: data.reports.filter((x) => x.status === "new").length,
    early: data.early.filter((x) => x.status === "new").length,
    accounts: data.accounts.filter(active).length,
  };
  const average = data.feedback.length ? (data.feedback.reduce((a, b) => a + b.rating, 0) / data.feedback.length).toFixed(1) : "";
  const name = (slug: string) => data.spaces.find((s) => s.slug === slug)?.name ?? slug;

  const go = (t: string) => { setTab(t as Tab | "home"); setMsg(""); };
  const waiting = TABS.filter((t) => t.id === "joins" || t.id === "requests" || t.id === "feedback" || t.id === "reports" || t.id === "early").map((t) => ({ tab: t.id, tone: t.tone, label: t.label, n: count[t.id] }));
  const events = [
    ...data.joins.map((x) => ({ created_at: x.created_at, tab: "joins", text: `طلب انضمام من ${x.name}` })),
    ...data.requests.map((x) => ({ created_at: x.created_at, tab: "requests", text: `طلب قالب: ${name(x.slug)}` })),
    ...data.feedback.map((x) => ({ created_at: x.created_at, tab: "feedback", text: `تقييم ${x.rating} من 5: ${name(x.slug)}` })),
    ...data.reports.map((x) => ({ created_at: x.created_at, tab: "reports", text: `بلاغ: ${x.message.slice(0, 60)}` })),
    ...data.early.map((x) => ({ created_at: x.created_at, tab: "early", text: `تسجيل تجربة مسبقة: ${x.name}` })),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <main className="rowad">
      <header className="row between">
        <h1>لوحة الإدارة</h1>
        <div className="row"><button className="btn small" onClick={load}>حدّث</button><Link className="btn small" href="/private">صفحاتي</Link></div>
      </header>

      <nav className="appnav" aria-label="لوحة الإدارة">
        <button aria-current={tab === "home" ? "page" : undefined} onClick={() => go("home")}>الداشبورد</button>
        {TABS.map((t) => <button key={t.id} aria-current={tab === t.id ? "page" : undefined} onClick={() => go(t.id)}>{t.label}{count[t.id] ? ` (${count[t.id]})` : ""}</button>)}
      </nav>
      <p role="status">{msg}</p>
      {tab === "home" && <Dashboard pages={data.pages} waiting={waiting} events={events} feedback={data.feedback} activity={[data.joins, data.requests, data.feedback, data.reports, data.early]} users={data.accounts.length} active={count.accounts} open={go} />}

      {tab !== "home" && (
      <section className="glass pad stack">
        {tab === "joins" && (data.joins.length ? (
          <ul className="cards">{data.joins.map((j) => <JoinCard key={j.user_id} join={j} spaces={data.spaces}
            approve={(slug, pageName) => run(supabase.rpc("approve_join", { p_user: j.user_id, p_slug: slug, p_name: pageName }), `اعتمدنا ${j.email}.`)}
            reject={() => mark("studio_joins", "user_id", j.user_id, "rejected")} />)}</ul>
        ) : <p className="muted">ما فيه طلبات انضمام.</p>)}

        {tab === "requests" && (data.requests.length ? (
          <ul className="cards">{data.requests.map((r) => (
            <li key={r.id}>
              <strong>{name(r.slug)}</strong><p>{r.message}</p>
              {r.image && <a href={r.image} download="inspiration"><img src={r.image} alt="صورة الإلهام" className="ask-thumb" /></a>}
              {r.details && <dl className="answers">{Object.entries(r.details).map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{String(a)}</dd></div>)}</dl>}
              <RequestFiles id={r.id} />
              <span className="muted"><bdi>{r.email}</bdi>، {day(r.created_at)}</span>
              <select aria-label="حالة الطلب" value={r.status} onChange={(e) => mark("studio_requests", "id", r.id, e.target.value)}>{Object.entries(STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </li>
          ))}</ul>
        ) : <p className="muted">ما فيه طلبات قوالب.</p>)}

        {tab === "feedback" && (data.feedback.length ? (
          <>
            <p>متوسط التقييم <strong>{average}</strong> من 5</p>
            <ul className="cards">{data.feedback.map((f) => (
              <li key={f.id}>
                <strong>{name(f.slug)}: {f.rating} من 5</strong>{f.message && <p>{f.message}</p>}
                <span className="muted"><bdi>{f.email}</bdi>، {day(f.created_at)}</span>
                {f.status === "new" ? <button className="btn small" onClick={() => mark("studio_feedback", "id", f.id, "done")}>قرأته</button> : <span className="chip">مقروء</span>}
              </li>
            ))}</ul>
          </>
        ) : <p className="muted">ما وصل أي تقييم.</p>)}

        {tab === "reports" && (data.reports.length ? (
          <ul className="cards">{data.reports.map((r) => (
            <li key={r.id}>
              <strong>{r.kind}</strong><p>{r.message}</p><span className="muted"><bdi>{r.user_name}</bdi>، <bdi>{r.page}</bdi>، <bdi>{r.screen}</bdi>، {day(r.created_at)}</span>
              {placeLink(r.page) && <Link className="btn small" href={placeLink(r.page)!}>افتح المكان</Link>}
              {r.status === "new" ? <button className="btn small" onClick={() => mark("support_reports", "id", r.id, "done")}>انحلّت</button> : <span className="chip">محلولة</span>}
            </li>
          ))}</ul>
        ) : <p className="muted">ما فيه بلاغات.</p>)}

        {tab === "early" && (data.early.length ? (
          <ul className="cards">{data.early.map((p) => (
            <li key={p.id}>
              <strong>{p.name}</strong><bdi>{p.email}</bdi>{p.note && <p>{p.note}</p>}<span className="muted">{day(p.created_at)}</span>
              {p.status === "new" ? <button className="btn small" onClick={() => mark("early_access", "id", p.id, "done")}>تواصلت معه</button> : <span className="chip">تم التواصل</span>}
            </li>
          ))}</ul>
        ) : <p className="muted">ما سجّل أحد بعد.</p>)}

        {tab === "accounts" && (
          <>
            <p className="muted">الفعّال: دخل أو عدّل خلال آخر 30 يوماً. المجموع {data.accounts.length}.</p>
            <ul className="cards">{data.accounts.map((a) => (
              <li key={a.email}><strong><bdi>{a.email}</bdi></strong><span>{a.pages}</span><span className="muted">{a.last_seen ? `آخر نشاط ${day(a.last_seen)}` : "ما دخل بعد"}</span><span className="chip">{active(a) ? "فعّال" : "خامل"}</span></li>
            ))}</ul>
          </>
        )}
      </section>
      )}
    </main>
  );
}

function JoinCard({ join, spaces, approve, reject }: { join: Join; spaces: Data["spaces"]; approve: (slug: string | null, name: string) => void; reject: () => void }) {
  const [slug, setSlug] = useState(join.slug ?? "");
  const [name, setName] = useState(join.name);
  return (
    <li>
      <strong>{join.name}</strong><bdi>{join.email}</bdi>{join.note && <p>{join.note}</p>}{join.slug && join.status === "pending" && <span className="chip">جاء بدعوة، ومدير الصفحة يقدر يقبله</span>}<span className="muted">{day(join.created_at)}</span>
      {join.status !== "pending" ? <span className="chip">{join.status === "approved" ? "معتمد" : "مرفوض"}</span> : (
        <div className="row">
          <label className="field">صفحته<select value={slug} onChange={(e) => setSlug(e.target.value)}><option value="">صفحة جديدة</option>{spaces.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></label>
          {!slug && <label className="field">اسم الصفحة<input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></label>}
          <button className="btn primary small" disabled={!slug && !name.trim()} onClick={() => approve(slug || null, name)}>اعتمد</button>
          <button className="btn small" onClick={() => confirm(`رفض طلب ${join.email}؟`) && reject()}>ارفض</button>
        </div>
      )}
    </li>
  );
}

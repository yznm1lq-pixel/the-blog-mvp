"use client";

import Link from "next/link";
import { METRICS, stat } from "@/lib/live";
import { useStore } from "@/lib/store";
import { STAGES } from "@/lib/types";

const day = 86_400_000;
const today = () => new Date().toLocaleDateString("en-CA");

export default function Dashboard() {
  const { items, members, log, live } = useStore();
  const pinned = (live?.pins ?? []).flatMap((pin) => {
    const [id, key] = pin.split(":");
    const account = live!.accounts.find((a) => a.id === id), metric = METRICS.find(([k]) => k === key);
    const s = account && metric ? stat(live!, id, metric[0]) : null;
    return account && metric ? [{ pin, account, label: metric[1], key, s }] : [];
  });
  const now = Date.now();
  const published = items.filter((i) => i.publishedAt);
  const within = (from: number, to: number) => published.filter((i) => { const a = now - Date.parse(i.publishedAt); return a >= from * day && a < to * day; }).length;
  const last30 = within(0, 30), prev30 = within(30, 60);
  const open = items.filter((i) => i.stage !== "published");
  const late = open.filter((i) => i.due && i.due < today());
  const weeks = Array.from({ length: 8 }, (_, k) => ({ label: new Date(now - ((8 - k) * 7 - 1) * day).toLocaleDateString("en-GB", { day: "numeric", month: "numeric" }), n: within((7 - k) * 7, (8 - k) * 7) }));
  const max = Math.max(1, ...weeks.map((w) => w.n));
  const upcoming = open.filter((i) => i.due).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);

  return (
    <>
      <div className="pagehead">
        <h1>لوحة المؤشرات</h1>
        <Link className="btn primary" href="/board?new=1">أضف فكرة</Link>
      </div>

      <div className="glass channel" aria-label="عدد المواد في كل مرحلة">
        {STAGES.map((s) => {
          const n = items.filter((i) => i.stage === s.id).length;
          return (
            <Link key={s.id} href="/board" style={{ "--c": s.color, "--n": Math.max(1, n) } as React.CSSProperties}>
              <b>{n}</b><span>{s.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="stats">
        <div className="glass pad stat"><b>{last30}</b>منشور في آخر 30 يوماً<p className="muted">الثلاثون السابقة: {prev30}</p></div>
        <div className="glass pad stat"><b>{open.length}</b>مادة تحت العمل</div>
        <div className="glass pad stat"><b>{items.filter((i) => i.stage === "approved").length}</b>معتمدة تنتظر النشر</div>
        <div className="glass pad stat"><b className={late.length ? "late" : ""}>{late.length}</b>متأخرة عن موعدها</div>
      </div>

      <section className="stack">
        <div className="row between"><h2>من «مباشر»</h2><Link className="btn small" href="/live">{pinned.length ? "غيّر البطاقات" : "اختر أرقامك"}</Link></div>
        {pinned.length ? (
          <div className="stats">
            {pinned.map(({ pin, account, label, key, s }) => (
              <div key={pin} className="glass pad stat">
                <b>{s ? s.value.toLocaleString("en") : "–"}{s && key === "engagement" ? "%" : ""}</b>{label}
                <p className="muted">{account.platform}{s?.delta != null && <>، <bdi dir="ltr">{s.delta > 0 ? "+" : ""}{s.delta.toLocaleString("en")}</bdi></>}</p>
              </div>
            ))}
          </div>
        ) : <p className="glass pad muted">ثبّت من صفحة «مباشر» الأرقام اللي تهمك وتظهر هنا.</p>}
      </section>

      <div className="two">
        <section className="glass pad">
          <h2>الإنتاج المنشور خلال 8 أسابيع</h2>
          <p className="muted">كل عمود أسبوع، والتاريخ تحته بدايته.</p>
          <div className="bars">
            {weeks.map((w) => (
              <div key={w.label}>
                <span>{w.n}</span>
                <i style={{ height: `${(w.n / max) * 75}%`, minHeight: w.n ? 8 : 2 }} />
                <span>{w.label}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="glass pad">
          <h2>أقرب المواعيد</h2>
          <ul className="list">
            {upcoming.map((i) => (
              <li key={i.id}>
                <Link href={`/write?item=${i.id}`}>{i.title}</Link>
                <span className={i.due < today() ? "late" : "muted"} dir="ltr">{i.due.slice(5)}</span>
              </li>
            ))}
            {!upcoming.length && <li className="muted">لا مواعيد. حدد موعداً لمادة من صفحة المتابعة.</li>}
          </ul>
        </section>
        <section className="glass pad">
          <h2>العمل عند كل عضو</h2>
          <ul className="list">
            {members.filter((m) => m.kind === "human").map((m) => {
              const mine = open.filter((i) => i.assignee === m.id).length;
              return <li key={m.id}><span>{m.name}، {m.role}</span><span className="muted">{mine} مواد</span></li>;
            })}
          </ul>
        </section>
        <section className="glass pad">
          <h2>آخر النشاط</h2>
          <ul className="list">
            {log.slice(0, 6).map((a) => (
              <li key={a.id}><span><b>{a.who}</b>: {a.text}</span><span className="muted">{new Date(a.at).toLocaleDateString("ar-SA-u-ca-gregory", { day: "numeric", month: "short" })}</span></li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

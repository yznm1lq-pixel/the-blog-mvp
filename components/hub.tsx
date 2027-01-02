"use client";

// المكتب والمسار والمحبرة والأرقام: مميزات المنصة داخل الحساب الخاص
import { useState } from "react";
import { monthCells, eventsIn, upcoming } from "@/lib/occasions";
import { ORDER } from "@/lib/flow";
import { STAGES } from "@/components/tools";
import { CATS } from "@/lib/rowad";
import type { Archived, Idea, Occasion, Planned } from "@/lib/rowad-state";

export const TONES: Record<Planned["status"], string> = { idea: "lime", writing: "violet", design: "tangerine", review: "cobalt", ready: "pink", published: "mint" };
export const tone = (name: string) => ({ "--c": `var(--${name})` }) as React.CSSProperties;
export const short = (d: string) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { day: "numeric", month: "long" }) : "بلا موعد");

/** اللي عليك: المسند لك، والمستحق اليوم، والمنتظر اعتمادك */
export function MyDesk({ plan, name, manager, today }: { plan: Planned[]; name: string; manager: boolean; today: string }) {
  const mine = plan
    .filter((p) => p.status !== "published" && (p.assignee === name || (p.date && p.date <= today) || (manager && p.status === "review")))
    .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  return (
    <section className="stack">
      <h2>على مكتبك</h2>
      {!mine.length && <p className="muted">مكتبك رايق، ما فيه شي ينتظرك.</p>}
      <ul className="items">
        {mine.slice(0, 5).map((p) => (
          <li key={p.id} data-stage={p.status}>
            <a href="#track"><strong>{p.title}</strong></a>
            <span className="muted">{short(p.date)}</span>
            <span className="chip">{STAGES[p.status]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Numbers({ plan, archive, today, team }: { plan: Planned[]; archive: Archived[]; today: string; team: string[] }) {
  const published = plan.filter((p) => p.status === "published").length;
  const late = plan.filter((p) => p.status !== "published" && p.date && p.date < today).length;
  const bars = (rows: [string, number, string][]) => {
    const top = Math.max(1, ...rows.map((r) => r[1]));
    return <div className="bars">{rows.map(([label, n, color]) => <p key={label}><span>{label}</span><span><i style={{ ...tone(color), width: `${(n / top) * 100}%` }} /></span><b>{n}</b></p>)}</div>;
  };
  return (
    <>
      <div className="figures">
        <div style={tone("mint")}><b>{published}</b>منشور طلع</div>
        <div style={tone("cobalt")}><b>{plan.length - published}</b>قيد العمل</div>
        <div style={tone("pink")}><b>{late}</b>فات موعدها</div>
      </div>
      <h2>وين واقفة المواد</h2>
      {bars((Object.keys(STAGES) as Planned["status"][]).map((s) => [STAGES[s], plan.filter((p) => p.status === s).length, TONES[s]]))}
      {team.length > 1 && <><h2>على مين</h2>{bars(team.map((n) => [n, plan.filter((p) => p.assignee === n && p.status !== "published").length, "violet"]))}</>}
      {archive.length > 0 && <><h2>تصاميمك المحفوظة</h2>{bars(CATS.map((c) => [c.name, archive.filter((a) => a.cat === c.id).length, "tangerine"]))}</>}
      <p className="muted">الأرقام من مسارك وأرشيفك. أرقام حسابات التواصل غير مربوطة بعد.</p>
    </>
  );
}

/** واجهة المكتب: تقويم مصغر، أرقام، مسار، وأفكار */
export function Board({ plan, ideas, occasions, today, addIdea, write }: { plan: Planned[]; ideas: Idea[]; occasions: Occasion[]; today: string; addIdea: (text: string, note: string) => void; write: (i: Idea) => void }) {
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7)) - 1;
  const events = eventsIn(y, occasions), soon = upcoming(today, occasions).slice(0, 2);
  const published = plan.filter((p) => p.status === "published").length;
  const late = plan.filter((p) => p.status !== "published" && p.date && p.date < today).length;
  return (
    <div className="dash">
      <section className="dash-box dash-cal" aria-label="التقويم">
        <header><h2><a href="#calendar">{new Date(Date.UTC(y, m, 15)).toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { month: "long" })}</a></h2><a className="more" href="#calendar">افتح التقويم</a></header>
        <div className="mini">
          {["ح", "ن", "ث", "ر", "خ", "ج", "س"].map((d) => <small key={d}>{d}</small>)}
          {monthCells(y, m).map((d, i) => {
            if (!d) return <span key={i} />;
            const has = plan.some((p) => p.date === d), mark = events.some((o) => o.date === d);
            return <a key={d} href="#calendar" data-today={d === today || undefined} data-has={has || undefined} data-event={mark || undefined}>{Number(d.slice(8))}</a>;
          })}
        </div>
        {soon.map((o) => <p key={o.date + o.name} className="soon"><b>{o.name}</b><span>{short(o.date)}</span></p>)}
      </section>

      <section className="dash-box dash-nums" aria-label="الأرقام">
        <header><h2><a href="#numbers">الأرقام</a></h2></header>
        <div className="figures">
          <a href="#numbers" style={tone("mint")}><b>{published}</b>منشور طلع</a>
          <a href="#numbers" style={tone("cobalt")}><b>{plan.length - published}</b>قيد العمل</a>
          <a href="#numbers" style={tone("pink")}><b>{late}</b>فات موعدها</a>
        </div>
      </section>

      <section className="dash-box dash-track" aria-label="المسار">
        <header><h2><a href="#track">المسار</a></h2><a className="more" href="#track">رتّبه</a></header>
        <ol className="pipe">
          {ORDER.map((st) => {
            const items = plan.filter((p) => p.status === st);
            return (
              <li key={st} style={tone(TONES[st])}>
                <a href="#track"><b>{items.length}</b><span>{STAGES[st]}</span><small>{items.at(-1)?.title ?? ""}</small></a>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="dash-box dash-ideas" aria-label="بنك الأفكار">
        <header><h2><a href="#ideas">بنك الأفكار</a></h2><a className="more" href="#ideas">كل الأفكار</a></header>
        <form onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; addIdea(text.trim(), note.trim()); setText(""); setNote(""); }}>
          <input aria-label="اكتب الفكرة" placeholder="اكتب الفكرة" value={text} maxLength={200} required onChange={(e) => setText(e.target.value)} />
          <input aria-label="شرح مختصر" placeholder="شرح مختصر (اختياري)" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
          <button className="btn small primary">احفظها</button>
        </form>
        <ul>
          {ideas.slice(0, 3).map((i) => (
            <li key={i.id}>
              <div><strong>{i.text}</strong>{i.note && <span>{i.note}</span>}</div>
              <button className="btn small" onClick={() => write(i)}>اكتبها</button>
            </li>
          ))}
        </ul>
        {plan.some((p) => p.status === "idea") && (
          <ul>
            {plan.filter((p) => p.status === "idea").slice(-3).map((p) => (
              <li key={p.id}><div><strong>{p.title}</strong><span>على المسار، {short(p.date)}</span></div><a className="btn small" href="#track">افتحها</a></li>
            ))}
          </ul>
        )}
        {!ideas.length && !plan.some((p) => p.status === "idea") && <p className="muted">البنك فاضي. أول فكرة عليك.</p>}
      </section>
    </div>
  );
}

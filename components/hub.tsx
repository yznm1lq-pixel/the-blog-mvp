"use client";

// المكتب والمسار والمحبرة والأرقام: مميزات المنصة داخل الحساب الخاص
import { useState } from "react";
import { STAGES } from "@/components/tools";
import { CATS } from "@/lib/rowad";
import type { Archived, Draft, Planned } from "@/lib/rowad-state";

const TONES: Record<Planned["status"], string> = { idea: "lime", writing: "violet", design: "tangerine", review: "cobalt", ready: "pink", published: "mint" };
const tone = (name: string) => ({ "--c": `var(--${name})` }) as React.CSSProperties;
const short = (d: string) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { day: "numeric", month: "long" }) : "بلا موعد");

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

export function Track({ plan, change, manager }: { plan: Planned[]; change: (next: Planned[]) => void; manager: boolean }) {
  const [title, setTitle] = useState("");
  return (
    <>
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; change([...plan, { id: `t${Date.now().toString(36)}`, title: title.trim(), date: "", status: "idea" }]); setTitle(""); }}>
        <label className="field grow">مادة جديدة<input value={title} maxLength={120} required onChange={(e) => setTitle(e.target.value)} /></label>
        <button className="btn primary" style={{ alignSelf: "end" }}>أضف للمسار</button>
      </form>
      <div className="board">
        {(Object.keys(STAGES) as Planned["status"][]).map((stage) => {
          const items = plan.filter((p) => p.status === stage);
          return (
            <div key={stage} style={tone(TONES[stage])}>
              <h3>{STAGES[stage]}<span>{items.length}</span></h3>
              {items.map((p) => (
                <article key={p.id} className="note">
                  <strong>{p.title}</strong>
                  <span className="muted">{short(p.date)}{p.assignee ? `، ${p.assignee}` : ""}</span>
                  <select aria-label={`انقل ${p.title}`} value={p.status} onChange={(e) => change(plan.map((x) => (x.id === p.id ? { ...x, status: e.target.value as Planned["status"] } : x)))}>
                    {Object.entries(STAGES).map(([v, l]) => <option key={v} value={v} disabled={v === "ready" && !manager}>{l}</option>)}
                  </select>
                </article>
              ))}
            </div>
          );
        })}
      </div>
    </>
  );
}

export function Writer({ drafts, change, by, send, design }: { drafts: Draft[]; change: (next: Draft[]) => void; by: string; send: (d: Draft, status: "writing" | "review") => void; design?: (d: Draft) => void }) {
  const [id, setId] = useState(drafts[0]?.id ?? "");
  const [msg, setMsg] = useState("");
  const draft = drafts.find((d) => d.id === id);
  const edit = (p: Partial<Draft>) => { setMsg(""); change(drafts.map((d) => (d.id === id ? { ...d, ...p, updated: new Date().toISOString() } : d))); };
  function create() {
    const next = { id: `d${Date.now().toString(36)}`, title: "", body: "", by, updated: new Date().toISOString() };
    change([next, ...drafts]); setId(next.id); setMsg("");
  }
  const words = draft?.body.trim() ? draft.body.trim().split(/\s+/).length : 0;
  return (
    <div className="writer">
      <aside>
        <button className="btn primary" onClick={create}>نص جديد</button>
        {drafts.map((d) => <button key={d.id} className="btn" aria-current={d.id === id} onClick={() => { setId(d.id); setMsg(""); }}>{d.title || "بلا عنوان"}</button>)}
      </aside>
      {draft ? (
        <div className="stack">
          <input className="title" aria-label="العنوان" placeholder="العنوان" value={draft.title} maxLength={120} onChange={(e) => edit({ title: e.target.value })} />
          <textarea aria-label="النص" rows={14} placeholder="ابدأ من هنا…" value={draft.body} onChange={(e) => edit({ body: e.target.value })} />
          <p className="muted">{words} كلمة، كتبها {draft.by}</p>
          <div className="row">
            {design && <button className="btn small primary" disabled={!draft.title.trim()} onClick={() => design(draft)}>حوّلها لشرائح</button>}
            <button className="btn small" disabled={!draft.title.trim()} onClick={() => { send(draft, "writing"); setMsg("أضفناها للمسار."); }}>أضفها للمسار</button>
            <button className="btn small" disabled={!draft.title.trim()} onClick={() => { send(draft, "review"); setMsg("أرسلناها للاعتماد."); }}>أرسلها للاعتماد</button>
            <button className="btn small" onClick={() => { if (confirm("حذف النص؟")) { change(drafts.filter((d) => d.id !== id)); setId(""); } }}>احذف</button>
          </div>
          <p role="status">{msg}</p>
        </div>
      ) : <p className="muted">اختر نصاً أو ابدأ واحداً جديداً.</p>}
    </div>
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

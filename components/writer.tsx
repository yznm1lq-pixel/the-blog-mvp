"use client";

// المحبرة: تبدأ من فكرة، وتختار هيكل، وتشوف توزيع الشرائح وأنت تكتب
import { useRef, useState } from "react";
import { draftOf } from "@/lib/flow";
import type { Draft, Planned } from "@/lib/rowad-state";
import { checks, HOOKS, mark, outline, STARTERS } from "@/lib/writing";

type Props = {
  drafts: Draft[]; cards: Planned[]; by: string; selected: string; select: (id: string) => void;
  change: (next: Draft[]) => void; fromIdea: (card: Planned) => void;
  send: (d: Draft, status: "writing" | "review") => void; design?: (d: Draft) => void;
};

export function Writer({ drafts, cards, change, by, selected, select, fromIdea, send, design }: Props) {
  const [msg, setMsg] = useState("");
  const [focus, setFocus] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const draft = drafts.find((d) => d.id === selected) ?? drafts[0];
  const edit = (p: Partial<Draft>) => { setMsg(""); change(drafts.map((d) => (d.id === draft.id ? { ...d, ...p, updated: new Date().toISOString() } : d))); };
  function create() {
    const next = { id: `d${Date.now().toString(36)}`, title: "", body: "", by, updated: new Date().toISOString() };
    change([next, ...drafts]); select(next.id); setMsg("");
  }
  function place(next: string, at: number) {
    edit({ body: next });
    requestAnimationFrame(() => { area.current?.focus(); area.current?.setSelectionRange(at, at); });
  }
  const line = (sign: "## " | "- " | "> ") => { const r = mark(draft.body, area.current?.selectionStart ?? draft.body.length, sign); place(r.body, r.at); };
  const waiting = cards.filter((c) => c.status !== "ready" && c.status !== "published" && !draftOf(c, drafts));
  const idea = draft && cards.find((c) => c.id === draft.idea && c.note);
  const words = draft?.body.trim() ? draft.body.trim().split(/\s+/).length : 0;
  const shape = outline(draft?.body ?? "");
  const list = draft ? checks(draft.title, draft.body) : [];
  const done = list.filter((c) => c.ok).length;

  return (
    <div className={`inkwell${focus ? " focus" : ""}`}>
      <aside className="ink-side">
        <button className="btn primary" onClick={create}>نص جديد</button>
        {drafts.length > 0 && <h3>نصوصك</h3>}
        {drafts.map((d) => <button key={d.id} className="ink-item" aria-current={d.id === draft?.id} onClick={() => { select(d.id); setMsg(""); }}>{d.title || "بلا عنوان"}<small>{d.by}</small></button>)}
        <h3>أفكار تنتظر الكتابة</h3>
        {!waiting.length && <p className="muted">ما فيه. <a href="#ideas"><u>اكتب فكرة</u></a></p>}
        {waiting.map((i) => <button key={i.id} className="ink-item idea" onClick={() => { fromIdea(i); setMsg(""); }}>{i.title}{i.note && <small>{i.note}</small>}</button>)}
      </aside>

      {draft ? (
        <div className="stack ink-page">
          {idea && <p className="cal-note">من فكرة: <strong>{idea.title}</strong>{idea.note ? `. ${idea.note}` : ""}</p>}
          <input className="title" aria-label="العنوان" placeholder="عنوان يوقّف التمرير" value={draft.title} maxLength={120} onChange={(e) => edit({ title: e.target.value })} />
          <div className="ink-bar">
            <button type="button" className="btn small" onClick={() => line("## ")}>عنوان نقطة</button>
            <button type="button" className="btn small" onClick={() => line("- ")}>قائمة</button>
            <button type="button" className="btn small" onClick={() => line("> ")}>خاتمة</button>
            <button type="button" className="btn small" aria-pressed={focus} onClick={() => setFocus(!focus)}>{focus ? "اطلع من التركيز" : "وضع التركيز"}</button>
          </div>
          {!draft.body.trim() && (
            <div className="starters">
              <b>لا تبدأ من صفحة بيضاء، اختر هيكل:</b>
              <div className="row">{STARTERS.map((s) => <button type="button" key={s.name} className="btn small" onClick={() => place(s.body, 0)}>{s.name}</button>)}</div>
            </div>
          )}
          <textarea ref={area} aria-label="النص" rows={16} placeholder="ابدأ من هنا…" value={draft.body} onChange={(e) => edit({ body: e.target.value })} />
          <p className="muted">{words} كلمة، قراءتها {Math.max(1, Math.round(words / 180))} دقيقة تقريباً. محفوظ أولاً بأول.</p>
          <div className="row">
            {design && <button className="btn primary" disabled={!draft.title.trim()} onClick={() => design(draft)}>صمّمها</button>}
            <button className="btn" disabled={!draft.title.trim()} onClick={() => { send(draft, "writing"); setMsg("أضفناها للمسار."); }}>أضفها للمسار</button>
            <button className="btn" disabled={!draft.title.trim()} onClick={() => { send(draft, "review"); setMsg("أرسلناها للاعتماد."); }}>أرسلها للاعتماد</button>
            <button className="btn small" onClick={() => navigator.clipboard.writeText(`${draft.title}\n\n${draft.body.replace(/^(## |> )/gm, "")}`).then(() => setMsg("نسخنا النص."), () => setMsg("تعذّر النسخ."))}>انسخ</button>
            <button className="btn small" onClick={() => { if (confirm("حذف النص؟")) { change(drafts.filter((d) => d.id !== draft.id)); select(""); } }}>احذف</button>
          </div>
          <p role="status">{msg}</p>
        </div>
      ) : (
        <div className="stack ink-page"><p>اختر فكرة من القائمة وابدأ اكتبها، أو افتح «نص جديد».</p></div>
      )}

      {draft && (
        <aside className="ink-help">
          <section>
            <h3>جاهزية النص <span>{done} من {list.length}</span></h3>
            <progress value={done} max={list.length} aria-label="جاهزية النص" />
            <ul className="checks">{list.map((c) => <li key={c.text} data-ok={c.ok}>{c.text}</li>)}</ul>
          </section>
          <section>
            <h3>افتتاحيات</h3>
            {HOOKS.map((h) => <button type="button" key={h} className="ink-item" onClick={() => place(`${h}\n${draft.body}`, h.length)}>{h}</button>)}
          </section>
          <section>
            <h3>كذا تتوزع على الشرائح</h3>
            <ol className="slides-preview">
              <li className="cover">{draft.title || "العنوان"}</li>
              {shape.slides.map((s, i) => <li key={i}><b>{s.title || "…"}</b><small>{s.lines.join(" ")}</small></li>)}
              {shape.close && <li className="cover">{shape.close}</li>}
            </ol>
          </section>
        </aside>
      )}
    </div>
  );
}

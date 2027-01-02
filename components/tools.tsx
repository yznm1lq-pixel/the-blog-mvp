"use client";

// أدوات الحساب الخاص: التقويم، الأرشيف، نص المنشور، والتقييم
import { useEffect, useState } from "react";
import { short } from "@/components/hub";
import type { Archived, Draft, Idea, Occasion, Planned } from "@/lib/rowad-state";
import { eventsIn, monthCells, upcoming } from "@/lib/occasions";
import { CATS } from "@/lib/rowad";
import type { SpaceId } from "@/lib/spaces";
import { supabase } from "@/lib/supabase";

export const STAGES = { idea: "فكرة", writing: "كتابة", design: "قيد التصميم", review: "بانتظار الاعتماد", ready: "معتمد", published: "منشور" } as const;
const day = (s: string) => new Date(s).toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { weekday: "long", day: "numeric", month: "long" });

const WEEK = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const monthName = (y: number, m: number, calendar: string) => new Date(Date.UTC(y, m, 15)).toLocaleDateString(`ar-SA-u-nu-latn-ca-${calendar}`, { month: "long", year: "numeric" });
const hijriDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("ar-SA-u-nu-latn-ca-islamic-umalqura", { day: "numeric" }).replace(/[^0-9]/g, "");

export function Calendar({ plan, change, team, manager, occasions, today }: { plan: Planned[]; change: (next: Planned[]) => void; team: string[]; manager: boolean; occasions: Occasion[]; today: string }) {
  const [shown, setShown] = useState({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 });
  const [picked, setPicked] = useState(today);
  const [title, setTitle] = useState("");
  const events = eventsIn(shown.y, occasions);
  const move = (by: number) => {
    const d = new Date(Date.UTC(shown.y, shown.m + by, 1));
    setShown({ y: d.getUTCFullYear(), m: d.getUTCMonth() });
  };
  const patch = (id: string, p: Partial<Planned>) => change(plan.map((x) => (x.id === id ? { ...x, ...p } : x)));
  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    change([...plan, { id: `t${Date.now().toString(36)}`, title: title.trim(), date: picked, status: "idea" }]);
    setTitle("");
  }
  const row = (p: Planned) => (
    <li key={p.id} data-stage={p.status}>
      <strong>{p.title}</strong>
      <input type="date" aria-label={`موعد ${p.title}`} value={p.date} onChange={(e) => patch(p.id, { date: e.target.value })} />
      <span className="row">
        <select aria-label={`حالة ${p.title}`} value={p.status} onChange={(e) => patch(p.id, { status: e.target.value as Planned["status"] })}>
          {Object.entries(STAGES).map(([v, l]) => <option key={v} value={v} disabled={v === "ready" && !manager}>{l}</option>)}
        </select>
        {team.length > 1 && (
        <select aria-label={`المسؤول عن ${p.title}`} value={p.assignee ?? ""} onChange={(e) => patch(p.id, { assignee: e.target.value })}>
          <option value="">بدون مسؤول</option>
          {[...new Set([...team, ...(p.assignee ? [p.assignee] : [])])].map((n) => <option key={n}>{n}</option>)}
        </select>
        )}
        <button className="btn small" onClick={() => change(plan.filter((x) => x.id !== p.id))}>احذف</button>
      </span>
    </li>
  );
  const dayPlan = plan.filter((p) => p.date === picked);
  const dayEvents = eventsIn(Number(picked.slice(0, 4)), occasions).filter((o) => o.date === picked);
  const undated = plan.filter((p) => !p.date);
  return (
    <>
      <div className="row between">
        <div>
          <h2>{monthName(shown.y, shown.m, "gregory")}</h2>
          <p className="muted">{monthName(shown.y, shown.m, "islamic-umalqura")}</p>
        </div>
        <div className="row">
          <button className="btn small" onClick={() => move(-1)}>الشهر السابق</button>
          <button className="btn small" onClick={() => { setShown({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }); setPicked(today); }}>اليوم</button>
          <button className="btn small" onClick={() => move(1)}>الشهر التالي</button>
        </div>
      </div>
      <div className="cal">
        {WEEK.map((d) => <span key={d} className="cal-head">{d}</span>)}
        {monthCells(shown.y, shown.m).map((d, i) => {
          if (!d) return <span key={i} />;
          const items = plan.filter((p) => p.date === d), marks = events.filter((o) => o.date === d);
          return (
            <button key={d} className="cal-day" aria-pressed={picked === d} data-today={d === today || undefined} aria-label={[day(d), ...marks.map((o) => o.name), ...items.map((p) => p.title)].join("، ")} onClick={() => setPicked(d)}>
              <span className="cal-num"><b>{Number(d.slice(8))}</b><small>{hijriDay(d)}</small></span>
              {marks.map((o) => <span key={o.name} className="cal-tag event">{o.name}</span>)}
              {items.slice(0, 2).map((p) => <span key={p.id} className="cal-tag" data-stage={p.status}>{p.title}</span>)}
              {items.length > 2 && <small>+{items.length - 2}</small>}
            </button>
          );
        })}
      </div>
      <h2>{day(picked)}</h2>
      {dayEvents.map((o) => <p key={o.name} className="cal-note"><strong>{o.name}{o.approx ? " (تقريباً)" : ""}</strong> {o.tip}</p>)}
      <form className="row" onSubmit={add}>
        <label className="field grow">أضف محتوى لهذا اليوم<input value={title} maxLength={120} required onChange={(e) => setTitle(e.target.value)} placeholder="مثال: إعلان ورشة التسعير" /></label>
        <button className="btn primary" style={{ alignSelf: "end" }}>أضف</button>
      </form>
      {dayPlan.length ? <ul className="items">{dayPlan.map(row)}</ul> : <p className="muted">ما فيه محتوى مجدول في هذا اليوم.</p>}
      {undated.length > 0 && <><h2>بدون موعد</h2><ul className="items">{undated.map(row)}</ul></>}
    </>
  );
}

export function Archive({ list, open, remove }: { list: Archived[]; open: (a: Archived) => void; remove: (id: string) => void }) {
  if (!list.length) return <p className="muted">ما حفظت أي تصميم بعد. من مصمم الشرائح اضغط «احفظ في أرشيفي».</p>;
  return (
    <ul className="items">
      {list.map((a) => (
        <li key={a.id}>
          <strong>{a.name}</strong>
          <span className="muted">{CATS.find((c) => c.id === a.cat)?.name}، {a.design.slides.length === 1 ? "صورة" : `${a.design.slides.length} شرائح`}، {day(a.at)}</span>
          <span className="row">
            <button className="btn small primary" onClick={() => open(a)}>افتحه</button>
            <button className="btn small" onClick={() => confirm(`حذف «${a.name}» من الأرشيف؟`) && remove(a.id)}>احذف</button>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Caption({ text }: { text: string }) {
  const [value, setValue] = useState(text);
  const [msg, setMsg] = useState("");
  useEffect(() => { setValue(text); setMsg(""); }, [text]);
  return (
    <div className="stack">
      <label className="field">نص المنشور<textarea rows={8} value={value} onChange={(e) => { setValue(e.target.value); setMsg(""); }} /></label>
      <div className="row">
        <button className="btn small primary" onClick={() => navigator.clipboard.writeText(value).then(() => setMsg("نسخناه."), () => setMsg("تعذّر النسخ. حدّد النص وانسخه."))}>انسخ النص</button>
        <span role="status" className="muted">{msg}</span>
      </div>
    </div>
  );
}

const FACES = ["سيئة", "ضعيفة", "مقبولة", "جيدة", "ممتازة"];

export function Feedback({ space }: { space: SpaceId }) {
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return setMsg("اختر تقييمك أولاً.");
    setBusy(true);
    const { data } = await supabase.auth.getSession();
    const { error } = await supabase.from("studio_feedback").insert({ slug: space, rating, message: message.trim(), email: data.session?.user.email ?? "" });
    setBusy(false);
    if (error) return setMsg("ما وصل رأيك. جرّب مرة ثانية.");
    setRating(0); setMessage(""); setMsg("وصلنا رأيك، شكراً لك.");
  }
  return (
    <form className="stack" onSubmit={send}>
      <fieldset className="rate">
        <legend>كيف كانت تجربتك؟</legend>
        {FACES.map((label, i) => <button type="button" key={label} aria-pressed={rating === i + 1} onClick={() => { setRating(i + 1); setMsg(""); }}><b>{i + 1}</b>{label}</button>)}
      </fieldset>
      <label className="field">وش نقدر نحسّن؟ (اختياري)<textarea rows={4} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
      <button className="btn primary" disabled={busy} style={{ justifySelf: "start" }}>أرسل رأيك</button>
      <p role="status">{msg}</p>
    </form>
  );
}

export function Ideas({ list, change, plan, write, drafts, by, onTrack }: { onTrack: Planned[]; list: Idea[]; change: (next: Idea[]) => void; plan: (idea: Idea) => void; write: (idea: Idea) => void; drafts: Draft[]; by: string }) {
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    change([{ id: `i${Date.now().toString(36)}`, text: text.trim(), by, ...(note.trim() ? { note: note.trim() } : {}) }, ...list]);
    setText(""); setNote("");
  }
  return (
    <>
      <form className="stack" onSubmit={add}>
        <label className="field">اكتب الفكرة<input value={text} maxLength={200} required onChange={(e) => setText(e.target.value)} placeholder="مثال: كيف تسعّر خدمتك" /></label>
        <label className="field">شرح مختصر (اختياري)<textarea rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="لمين؟ ووش الزاوية؟" /></label>
        <button className="btn primary" style={{ justifySelf: "start" }}>احفظها</button>
      </form>
      {!list.length && !onTrack.length && <p className="muted">البنك فاضي. أول فكرة عليك.</p>}
      <ul className="items">
        {list.map((i) => {
          const started = drafts.some((d) => d.idea === i.id);
          return (
            <li key={i.id}>
              <span><strong>{i.text}</strong>{i.note && <span className="muted note-line">{i.note}</span>}</span>
              <span className="muted">{i.by}</span>
              <span className="row">
                <button className="btn small primary" onClick={() => write(i)}>{started ? "كمّل الكتابة" : "اكتبها في المحبرة"}</button>
                <button className="btn small" onClick={() => plan(i)}>حوّلها للتقويم</button>
                <button className="btn small" onClick={() => change(list.filter((x) => x.id !== i.id))}>احذف</button>
              </span>
            </li>
          );
        })}
      </ul>
      {onTrack.length > 0 && (
        <>
          <h2>أفكار لها مكان في المسار</h2>
          <ul className="items">
            {onTrack.map((p) => <li key={p.id} data-stage={p.status}><strong>{p.title}</strong><span className="muted">{short(p.date)}</span><a className="btn small" href="#track">افتح المسار</a></li>)}
          </ul>
        </>
      )}
    </>
  );
}

export function Occasions({ today, add, own, change, space }: { today: string; add: (title: string, date: string) => void; own: Occasion[]; change: (next: Occasion[]) => void; space: SpaceId }) {
  const [added, setAdded] = useState<string[]>([]);
  const [form, setForm] = useState({ name: "", date: "", yearly: true });
  const [field, setField] = useState("");
  const [msg, setMsg] = useState("");
  function create(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.date) return;
    change([...own, { id: `o${Date.now().toString(36)}`, name: form.name.trim(), date: form.date, yearly: form.yearly }]);
    setForm({ name: "", date: "", yearly: true });
  }
  async function ask(e: React.FormEvent) {
    e.preventDefault();
    const { data } = await supabase.auth.getSession();
    const { error } = await supabase.from("studio_requests").insert({ slug: space, message: `طلب مناسبات لمجال: ${field.trim()}`, email: data.session?.user.email ?? "" });
    setMsg(error ? "ما وصل الطلب. جرّب مرة ثانية." : "وصلنا طلبك، ونجهز لكم مناسبات مجالكم.");
    if (!error) setField("");
  }
  return (
    <>
      <ul className="items">
        {upcoming(today, own).slice(0, 12).map((o) => {
          const key = o.date + o.name;
          return (
            <li key={key}>
              <strong>{o.name}</strong>
              <span className="muted">{day(o.date)}{o.approx ? " تقريباً" : ""}. {o.tip}</span>
              <span className="row">
                <button className="btn small" disabled={added.includes(key)} onClick={() => { add(o.name, o.date); setAdded([...added, key]); }}>{added.includes(key) ? "أضفناها" : "أضفها للتقويم"}</button>
                {o.own && <button className="btn small" onClick={() => confirm(`حذف «${o.name}»؟`) && change(own.filter((x) => x.id !== o.own))}>احذف</button>}
              </span>
            </li>
          );
        })}
      </ul>
      <h2>أضف مناسبتكم</h2>
      <form className="row" onSubmit={create}>
        <label className="field grow">المناسبة<input value={form.name} maxLength={60} required onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="مثال: ذكرى تأسيس الأكاديمية" /></label>
        <label className="field">تاريخها<input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
        <label className="check" style={{ alignSelf: "end" }}><input type="checkbox" checked={form.yearly} onChange={(e) => setForm({ ...form, yearly: e.target.checked })} />تتكرر كل سنة</label>
        <button className="btn primary" style={{ alignSelf: "end" }}>أضف</button>
      </form>
      <h2>اطلب مناسبات مجالكم</h2>
      <form className="row" onSubmit={ask}>
        <label className="field grow">مجالكم<input value={field} maxLength={200} required onChange={(e) => setField(e.target.value)} placeholder="مثال: ريادة الأعمال والتدريب" /></label>
        <button className="btn" style={{ alignSelf: "end" }}>أرسل الطلب</button>
      </form>
      <p role="status">{msg}</p>
      <p className="muted">التواريخ المعلّمة «تقريباً» تتأكد برؤية الهلال.</p>
    </>
  );
}

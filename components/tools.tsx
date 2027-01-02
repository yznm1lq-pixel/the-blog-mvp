"use client";

// أدوات الحساب الخاص: التقويم، الأرشيف، نص المنشور، والتقييم
import { useEffect, useState } from "react";
import type { Archived, Planned } from "@/lib/rowad-state";
import { CATS } from "@/lib/rowad";
import type { SpaceId } from "@/lib/spaces";
import { supabase } from "@/lib/supabase";

export const STAGES = { idea: "فكرة", design: "قيد التصميم", ready: "جاهز", published: "منشور" } as const;
const day = (s: string) => new Date(s).toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { weekday: "long", day: "numeric", month: "long" });

export function Calendar({ plan, change }: { plan: Planned[]; change: (next: Planned[]) => void }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const sorted = [...plan].sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    change([...plan, { id: `t${Date.now().toString(36)}`, title: title.trim(), date, status: "idea" }]);
    setTitle(""); setDate("");
  }
  return (
    <>
      <form className="row" onSubmit={add}>
        <label className="field grow">المادة<input value={title} maxLength={120} required onChange={(e) => setTitle(e.target.value)} placeholder="مثال: إعلان ورشة التسعير" /></label>
        <label className="field">موعد النشر<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <button className="btn primary" style={{ alignSelf: "end" }}>أضف</button>
      </form>
      {!plan.length && <p className="muted">تقويمك فاضي. أضف أول مادة تبي تنشرها.</p>}
      <ul className="items">
        {sorted.map((p) => (
          <li key={p.id} data-stage={p.status}>
            <strong>{p.title}</strong>
            <span className="muted">{p.date ? day(p.date) : "بلا موعد"}</span>
            <span className="row">
              <select aria-label={`حالة ${p.title}`} value={p.status} onChange={(e) => change(plan.map((x) => (x.id === p.id ? { ...x, status: e.target.value as Planned["status"] } : x)))}>
                {Object.entries(STAGES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
              <button className="btn small" onClick={() => change(plan.filter((x) => x.id !== p.id))}>احذف</button>
            </span>
          </li>
        ))}
      </ul>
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

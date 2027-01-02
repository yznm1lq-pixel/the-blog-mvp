"use client";

import { useState } from "react";
import { phone } from "@/lib/phone";
import { supabase } from "@/lib/supabase";

const WHO = ["فرد أو صانع محتوى", "مشروع أو شركة", "جهة أو جمعية"];
const NEEDS = ["ألقى أفكار", "أكتب المحتوى", "أصمّمه", "ألتزم بمواعيد النشر", "أنسّق مع الفريق"];

export function EarlyAccess() {
  const [form, setForm] = useState({ name: "", phone: "", email: "", who: "", note: "" });
  const [needs, setNeeds] = useState<string[]>([]);
  const [state, setState] = useState<"" | "sending" | "done" | "failed" | "phone">("");
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setForm({ ...form, [key]: e.target.value }); setState(""); };

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const number = phone(form.phone);
    if (!number) return setState("phone");
    setState("sending");
    const { error } = await supabase.from("early_access").insert({ name: form.name.trim(), phone: number, email: form.email.trim().toLowerCase(), who: form.who, needs: needs.join("، "), note: form.note.trim() });
    // البريد المسجّل من قبل يعني أن طلبه عندنا
    setState(!error || error.code === "23505" ? "done" : "failed");
  }

  if (state === "done") return <p className="mn-done" role="status">وصلنا طلبك. نتواصل معك على <bdi>{form.email}</bdi> أو على جوالك أول ما نفتح لك التجربة.</p>;
  return (
    <form className="mn-form" onSubmit={send}>
      <label className="field">الاسم<input required maxLength={60} autoComplete="name" value={form.name} onChange={set("name")} /></label>
      <label className="field">رقم الجوال<input type="tel" dir="ltr" required maxLength={20} autoComplete="tel" placeholder="05xxxxxxxx" value={form.phone} onChange={set("phone")} /></label>
      <label className="field wide">البريد<input type="email" dir="ltr" required maxLength={160} autoComplete="email" value={form.email} onChange={set("email")} /></label>
      <fieldset className="wide pick">
        <legend>أنت مين؟</legend>
        {WHO.map((w) => <label key={w}><input type="radio" name="who" required checked={form.who === w} onChange={() => { setForm({ ...form, who: w }); setState(""); }} /><span>{w}</span></label>)}
      </fieldset>
      <fieldset className="wide pick">
        <legend>وش أكثر شي يتعبك في المحتوى؟</legend>
        {NEEDS.map((n) => <label key={n}><input type="checkbox" checked={needs.includes(n)} onChange={() => setNeeds((v) => (v.includes(n) ? v.filter((x) => x !== n) : [...v, n]))} /><span>{n}</span></label>)}
      </fieldset>
      <label className="field wide">شي ثاني ودك نعرفه؟ (اختياري)<textarea rows={2} maxLength={500} value={form.note} onChange={set("note")} /></label>
      <button className="btn" disabled={state === "sending"}>{state === "sending" ? "نرسل…" : "احصل على تجربة مسبقة"}</button>
      <p className="wide small-print">نستخدم جوالك وبريدك للتواصل معك بخصوص المدونة فقط.</p>
      {state === "phone" && <p className="wide" role="status">رقم الجوال غير صحيح. مثال: <bdi>0501234567</bdi></p>}
      {state === "failed" && <p className="wide" role="status">ما وصل طلبك. تأكد من البريد وجرّب مرة ثانية.</p>}
    </form>
  );
}

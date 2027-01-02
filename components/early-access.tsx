"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export function EarlyAccess() {
  const [form, setForm] = useState({ name: "", email: "", note: "" });
  const [state, setState] = useState<"" | "sending" | "done" | "failed">("");
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setForm({ ...form, [key]: e.target.value }); setState(""); };

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const { error } = await supabase.from("early_access").insert({ name: form.name.trim(), email: form.email.trim().toLowerCase(), note: form.note.trim() });
    // البريد المسجّل من قبل يعني أن طلبه عندنا
    setState(!error || error.code === "23505" ? "done" : "failed");
  }

  if (state === "done") return <p className="mn-done" role="status">سجّلناك. نراسلك على <bdi>{form.email}</bdi> أول ما تفتح التجربة.</p>;
  return (
    <form className="mn-form" onSubmit={send}>
      <label className="field">الاسم<input required maxLength={80} autoComplete="name" value={form.name} onChange={set("name")} /></label>
      <label className="field">البريد<input type="email" dir="ltr" required maxLength={160} autoComplete="email" value={form.email} onChange={set("email")} /></label>
      <label className="field wide">وش تبي تصنع؟ (اختياري)<textarea rows={3} maxLength={500} value={form.note} onChange={set("note")} /></label>
      <button className="btn" disabled={state === "sending"}>{state === "sending" ? "نرسل…" : "احصل على تجربة مسبقة"}</button>
      {state === "failed" && <p role="status">ما وصل طلبك. تأكد من البريد وجرّب مرة ثانية.</p>}
    </form>
  );
}

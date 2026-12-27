"use client";

import Link from "next/link";
import { useState } from "react";
import { emptyLive, history, METRICS, PLATFORMS, readiness, stat, type Live, type Reading } from "@/lib/live";
import { uid, useStore } from "@/lib/store";

const today = () => new Date().toLocaleDateString("en-CA");
const blank = () => ({ date: today(), followers: "", views: "", interactions: "", posts: "", female: "", age: "", city: "", comments: "" });

export default function LivePage() {
  const { live = emptyLive(), set, brand } = useStore();
  const [platform, setPlatform] = useState<string>(PLATFORMS[0]);
  const [handle, setHandle] = useState("");
  const [sel, setSel] = useState("");
  const [form, setForm] = useState(blank);
  const account = live.accounts.find((a) => a.id === sel) ?? live.accounts[0];
  const change = (fn: (l: Live) => Live) => set((s) => ({ ...s, live: fn(s.live ?? emptyLive()) }));

  function addAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!handle.trim()) return;
    const id = uid();
    change((l) => ({ ...l, accounts: [...l.accounts, { id, platform, handle: handle.trim() }] }));
    setSel(id); setHandle("");
  }
  function addReading(e: React.FormEvent) {
    e.preventDefault();
    const n = (v: string) => Math.max(0, Number(v) || 0);
    const r: Reading = {
      id: uid(), account: account!.id, date: form.date, followers: n(form.followers), views: n(form.views), interactions: n(form.interactions), posts: n(form.posts),
      ...(form.female ? { female: Math.min(100, n(form.female)) } : {}), age: form.age.trim(), city: form.city.trim(), comments: form.comments.trim(),
    };
    change((l) => ({ ...l, readings: [...l.readings.filter((x) => !(x.account === r.account && x.date === r.date)), r] }));
    setForm(blank());
  }

  const list = account ? history(live, account.id) : [];
  const last = list[list.length - 1];
  const ready = account ? readiness(live, account, { logo: !!brand.logo, about: !!brand.about }, today()) : null;
  const max = Math.max(1, ...list.slice(-12).map((r) => r.followers));
  const field = (k: keyof ReturnType<typeof blank>, label: string, type = "number", required = false) => (
    <label className="field">{label}<input type={type} min={type === "number" ? 0 : undefined} required={required} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></label>
  );

  return (
    <>
      <div className="pagehead"><h1>مباشر</h1><Link className="btn" href="/dashboard">لوحة المؤشرات</Link></div>
      <p className="notice">السحب التلقائي من المنصات لم يُربط بعد. الأرقام هنا هي اللي تسجلونها من إحصاءات حساباتكم، ولا نولّد أي رقم من عندنا.</p>

      <section className="glass pad stack">
        <div className="row">
          {live.accounts.map((a) => <button key={a.id} className={`btn small${account?.id === a.id ? " primary" : ""}`} aria-pressed={account?.id === a.id} onClick={() => setSel(a.id)}>{a.platform} <bdi>{a.handle}</bdi></button>)}
        </div>
        <form className="row" onSubmit={addAccount}>
          <select aria-label="المنصة" style={{ width: 150 }} value={platform} onChange={(e) => setPlatform(e.target.value)}>{PLATFORMS.map((p) => <option key={p}>{p}</option>)}</select>
          <input aria-label="اسم الحساب" dir="ltr" style={{ width: 220 }} placeholder="@account" maxLength={60} value={handle} onChange={(e) => setHandle(e.target.value)} />
          <button className="btn">أضف حساباً</button>
        </form>
      </section>

      {account && ready && (
        <>
          <div className="stats">
            {METRICS.map(([key, label]) => {
              const s = stat(live, account.id, key), pin = `${account.id}:${key}`, pinned = live.pins.includes(pin);
              return (
                <div key={key} className="glass pad stat">
                  <b>{s ? s.value.toLocaleString("en") : "–"}{s && key === "engagement" ? "%" : ""}</b>{label}
                  <p className="muted">{s?.delta == null ? "يظهر الفرق بعد قراءتين" : <bdi dir="ltr">{s.delta > 0 ? "+" : ""}{s.delta.toLocaleString("en")}</bdi>}</p>
                  <button className="btn small" aria-pressed={pinned} onClick={() => change((l) => ({ ...l, pins: pinned ? l.pins.filter((p) => p !== pin) : [...l.pins, pin] }))}>{pinned ? "مثبّت في النبض" : "ثبّته في النبض"}</button>
                </div>
              );
            })}
          </div>

          <div className="two">
            <section className="glass pad stack">
              <h2>جاهزية الحساب: {ready.score}%</h2>
              <label className="row"><input type="checkbox" checked={!!account.hasBio} onChange={(e) => change((l) => ({ ...l, accounts: l.accounts.map((a) => (a.id === account.id ? { ...a, hasBio: e.target.checked } : a)) }))} /> فيه نبذة واضحة</label>
              <label className="row"><input type="checkbox" checked={!!account.hasLink} onChange={(e) => change((l) => ({ ...l, accounts: l.accounts.map((a) => (a.id === account.id ? { ...a, hasLink: e.target.checked } : a)) }))} /> فيه رابط</label>
              <h3>مقترحات التحسين</h3>
              <ul className="list">{ready.checks.filter((c) => !c.ok).map((c) => <li key={c.label}><span><b>{c.label}</b><br />{c.tip}</span></li>)}{ready.checks.every((c) => c.ok) && <li>كل البنود مكتملة.</li>}</ul>
            </section>

            <section className="glass pad stack">
              <h2>نمو المتابعين</h2>
              {list.length ? (
                <div className="bars">{list.slice(-12).map((r) => <div key={r.id}><span>{r.followers.toLocaleString("en")}</span><i style={{ height: `${(r.followers / max) * 75}%`, minHeight: 4 }} /><span dir="ltr">{r.date.slice(5)}</span></div>)}</div>
              ) : <p className="muted">سجّل أول قراءة.</p>}
              <h3>الجمهور</h3>
              <ul className="list">
                <li><span>النساء / الرجال</span><span>{last?.female != null ? `${last.female}% / ${100 - last.female}%` : "لم يُسجّل"}</span></li>
                <li><span>الفئة العمرية الأكثر</span><span>{last?.age || "لم تُسجّل"}</span></li>
                <li><span>المدينة أو الدولة الأكثر</span><span>{last?.city || "لم تُسجّل"}</span></li>
                <li><span>أبرز ما في التعليقات</span><span>{last?.comments || "لم يُسجّل"}</span></li>
              </ul>
            </section>
          </div>

          <form className="glass pad fields" onSubmit={addReading}>
            <h2 className="wide">سجّل قراءة {account.platform}</h2>
            {field("date", "التاريخ", "date", true)}
            {field("followers", "المتابعون", "number", true)}
            {field("views", "المشاهدات في الفترة")}
            {field("interactions", "التفاعلات (إعجاب وتعليق ومشاركة)")}
            {field("posts", "عدد المنشورات في الفترة")}
            {field("female", "نسبة النساء %")}
            {field("age", "الفئة العمرية الأكثر", "text")}
            {field("city", "المدينة أو الدولة الأكثر", "text")}
            <div className="wide">{field("comments", "أبرز ما قاله الجمهور في التعليقات", "text")}</div>
            <div className="wide row between">
              <button className="btn primary">احفظ القراءة</button>
              <button type="button" className="btn small danger" onClick={() => confirm(`حذف ${account.handle} وقراءاته؟`) && change((l) => ({ accounts: l.accounts.filter((a) => a.id !== account.id), readings: l.readings.filter((r) => r.account !== account.id), pins: l.pins.filter((p) => !p.startsWith(`${account.id}:`)) }))}>احذف الحساب</button>
            </div>
          </form>
        </>
      )}
      {!account && <p className="glass pad">أضف أول حساب لتبدأ المتابعة.</p>}
    </>
  );
}

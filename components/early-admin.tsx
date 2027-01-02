"use client";

// طلبات التجربة المسبقة: تواصل، تصنيف، ونقل إلى حساب خاص
import { useState } from "react";
import { day } from "@/components/requests";
import { hello, invite } from "@/lib/messages";
import { supabase } from "@/lib/supabase";
import { download, workbook } from "@/lib/xlsx";

export type Early = { id: number; name: string; email: string; phone: string; who: string; needs: string; note: string; slug: string | null; status: "new" | "contacted" | "trial" | "closed" | "done"; created_at: string };

const STAGES = [["new", "جديد"], ["contacted", "تواصلنا معه"], ["trial", "في التجربة"], ["closed", "غير مناسب"]] as const;
type Stage = (typeof STAGES)[number][0];
const stage = (p: Early): Stage => (p.status === "done" ? "contacted" : p.status);

export function EarlyList({ list, joined, reload }: { list: Early[]; joined: (email: string) => boolean; reload: () => Promise<void> }) {
  const [filter, setFilter] = useState<Stage | "all">("all");
  const [links, setLinks] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(0);

  async function mark(p: Early, status: string) {
    const { error } = await supabase.from("early_access").update({ status }).eq("id", p.id);
    setMsg(error ? "ما تم التنفيذ. جرّب مرة ثانية." : "");
    await reload();
  }
  async function trial(p: Early) {
    setBusy(p.id); setMsg("");
    const { data, error } = await supabase.rpc("early_trial", { p_id: p.id });
    setBusy(0);
    if (error) return setMsg("ما تم النقل. جرّب مرة ثانية.");
    setLinks((v) => ({ ...v, [p.id]: `${location.origin}/private?invite=${data}` }));
    await reload();
  }
  const text = (p: Early) => (links[p.id] ? invite(p, links[p.id]) : hello(p));
  const mail = (p: Early) => `mailto:${p.email}?subject=${encodeURIComponent("تجربتك المسبقة في المدونة")}&body=${encodeURIComponent(text(p))}`;
  const whatsapp = (p: Early) => `https://wa.me/${p.phone.slice(1)}?text=${encodeURIComponent(text(p))}`;

  async function excel() {
    const rows = [["الاسم", "الجوال", "البريد", "أنت مين", "وش يتعبه", "ملاحظة", "المرحلة", "التاريخ"],
      ...list.map((p) => [p.name, p.phone, p.email, p.who, p.needs, p.note, STAGES.find((s) => s[0] === stage(p))![1], p.created_at.slice(0, 10)])];
    download(await workbook([{ name: "التجربة المسبقة", rows }]), "التجربة المسبقة.xlsx");
  }

  if (!list.length) return <p className="muted">ما سجّل أحد بعد.</p>;
  const shown = filter === "all" ? list : list.filter((p) => stage(p) === filter);
  return (
    <>
      <div className="row between">
        <div className="row" role="group" aria-label="المرحلة">
          {[["all", "الكل"] as const, ...STAGES].map(([id, label]) => (
            <button key={id} className={`btn small${filter === id ? " primary" : ""}`} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label} {id === "all" ? list.length : list.filter((p) => stage(p) === id).length}</button>
          ))}
        </div>
        <button className="btn small" onClick={excel}>نزّل Excel</button>
      </div>
      <p role="status">{msg}</p>
      <ul className="cards">{shown.map((p) => (
        <li key={p.id}>
          <strong>{p.name}</strong>
          <span><bdi>{p.email}</bdi>{p.phone && <>، <bdi>{p.phone}</bdi></>}</span>
          {p.who && <span className="chip">{p.who}</span>}
          {p.needs && <p>يتعبه: {p.needs}</p>}
          {p.note && <p>{p.note}</p>}
          <span className="muted">{day(p.created_at)}</span>
          {p.slug && <span className="chip">{joined(p.email) ? "دخل حسابه" : "انتقل للتجربة، وما دخل بعد"}</span>}
          <div className="row">
            <a className="btn small" href={mail(p)}>{links[p.id] ? "أرسل الدعوة بالإيميل" : "راسله إيميل"}</a>
            {p.phone && <a className="btn small" href={whatsapp(p)} target="_blank" rel="noreferrer">{links[p.id] ? "أرسل الدعوة واتساب" : "واتساب"}</a>}
            <button className="btn small primary" disabled={busy === p.id} onClick={() => trial(p)}>{p.slug ? "اعرض رابط الدعوة" : "انقله لتجربة الحساب الخاص"}</button>
          </div>
          {links[p.id] && (
            <div className="row">
              <input readOnly dir="ltr" aria-label="رابط الدعوة" value={links[p.id]} onFocus={(e) => e.target.select()} />
              <button className="btn small" onClick={() => navigator.clipboard.writeText(links[p.id]).then(() => setMsg("انتسخ الرابط."))}>انسخ</button>
            </div>
          )}
          <details>
            <summary>{links[p.id] ? "معاينة رسالة الدعوة" : "معاينة رسالة الترحيب"}</summary>
            <p className="message">{text(p)}</p>
            <button className="btn small" onClick={() => navigator.clipboard.writeText(text(p)).then(() => setMsg("انتسخت الرسالة."))}>انسخ الرسالة</button>
          </details>
          <select aria-label="المرحلة" value={stage(p)} onChange={(e) => mark(p, e.target.value)}>{STAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </li>
      ))}</ul>
    </>
  );
}

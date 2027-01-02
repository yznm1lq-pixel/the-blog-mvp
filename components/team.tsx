"use client";

// الفريق: رابط الدعوة والطلبات والأدوار. القاعدة ترفض أي عملية من غير المدير
import { useCallback, useEffect, useState } from "react";
import type { SpaceId } from "@/lib/spaces";
import { supabase } from "@/lib/supabase";

type Person = { user_id: string; email: string; name: string; role: "manager" | "member"; pending: boolean };

export function Team({ space, manager, org }: { space: SpaceId; manager: boolean; org: string }) {
  const [people, setPeople] = useState<Person[]>([]);
  const [link, setLink] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async (reset = false) => {
    const [list, invite] = await Promise.all([supabase.rpc("team_list", { p_slug: space }), supabase.rpc("team_invite", { p_slug: space, p_reset: reset })]);
    if (list.error || invite.error) return setMsg("تعذّر جلب الفريق. أعد تحميل الصفحة.");
    setPeople(list.data as Person[]);
    setLink(`${location.origin}/private?invite=${invite.data}`);
  }, [space]);
  useEffect(() => { if (manager) load(); }, [manager, load]);

  async function run(job: PromiseLike<{ error: { message: string } | null }>, done: string) {
    setMsg("");
    const { error } = await job;
    if (error?.message.includes("team full")) return setMsg("الفريق مكتمل: الحد خمسة أشخاص.");
    if (error) return setMsg(error.message.includes("last manager") ? "لازم يبقى للصفحة مدير واحد على الأقل." : "ما تم التنفيذ. جرّب مرة ثانية.");
    setMsg(done);
    await load();
  }
  const update = (p: Person, action: string, done: string) => run(supabase.rpc("team_update", { p_slug: space, p_user: p.user_id, p_action: action }), done);
  const decide = (p: Person, ok: boolean) => run(supabase.rpc("team_decide", { p_slug: space, p_user: p.user_id, p_approve: ok }), ok ? `${p.name} صار معكم.` : "رفضنا الطلب.");

  if (!manager) {
    return (
      <>
        <p className="muted">إضافة الأعضاء وإدارتهم عند مدير الحساب.</p>
      </>
    );
  }
  const waiting = people.filter((p) => p.pending), members = people.filter((p) => !p.pending);
  return (
    <>
      <h2>ادعُ فريقك ({members.length} من 5)</h2>
      {members.length >= 5 && <p className="notice">الفريق مكتمل. أزل عضواً عشان تضيف غيره.</p>}
      <ol className="steps">
        <li>انسخ الرابط وأرسله للعضو.</li>
        <li>يفتحه وينشئ حسابه ويكتب اسمه.</li>
        <li>يظهر طلبه هنا، وتقبله.</li>
      </ol>
      <p className="invite-card">تظهر للمدعو: <strong>دعوة من {org}</strong></p>
      <input className="team-link" aria-label="رابط الدعوة" readOnly value={link} onFocus={(e) => e.target.select()} />
      <div className="row">
        <button className="btn small primary" disabled={!link} onClick={() => navigator.clipboard.writeText(`دعوة من ${org} للانضمام لفريقها في المدونة:\n${link}`).then(() => setMsg("نسخنا الدعوة."), () => setMsg("تعذّر النسخ. حدّد الرابط وانسخه."))}>انسخ الدعوة</button>
        <button className="btn small" onClick={() => confirm("الرابط القديم يتوقف. نغيّره؟") && load(true).then(() => setMsg("رابط جديد."))}>غيّر الرابط</button>
        <button className="btn small" onClick={() => load()}>حدّث الطلبات</button>
      </div>
      <p role="status">{msg}</p>
      {waiting.length > 0 && (
        <>
          <h2>ينتظرون موافقتك</h2>
          <ul className="items">{waiting.map((p) => (
            <li key={p.user_id}>
              <strong>{p.name}</strong><span className="muted"><bdi>{p.email}</bdi></span>
              <span className="row"><button className="btn small primary" onClick={() => decide(p, true)}>اقبل</button><button className="btn small" onClick={() => decide(p, false)}>ارفض</button></span>
            </li>
          ))}</ul>
        </>
      )}
      <h2>الفريق</h2>
      <ul className="items">{members.map((p) => (
        <li key={p.user_id}>
          <strong>{p.name}</strong><span className="muted"><bdi>{p.email}</bdi></span>
          <span className="row">
            <span className="chip">{p.role === "manager" ? "مدير الحساب" : "عضو"}</span>
            <button className="btn small" onClick={() => update(p, p.role === "manager" ? "member" : "manager", "غيّرنا الدور.")}>{p.role === "manager" ? "خلّه عضو" : "خلّه مدير"}</button>
            <button className="btn small" onClick={() => confirm(`إزالة ${p.name} من الصفحة؟`) && update(p, "remove", "أزلناه.")}>أزله</button>
          </span>
        </li>
      ))}</ul>
    </>
  );
}

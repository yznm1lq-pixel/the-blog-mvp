"use client";

// حساب جديد بلا صفحة: يطلب الانضمام وينتظر الاعتماد، أو يفعّل برمز
import { useCallback, useEffect, useState } from "react";
import { claim } from "@/lib/studio-cloud";
import { supabase } from "@/lib/supabase";

export function Join({ done }: { done: () => void }) {
  const [status, setStatus] = useState<"loading" | "none" | "pending" | "approved" | "rejected">("loading");
  const [form, setForm] = useState({ name: "", note: "" });
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data: auth } = await supabase.auth.getSession();
    const { data, error } = await supabase.from("studio_joins").select("status").eq("user_id", auth.session!.user.id).maybeSingle();
    if (error) setMsg("تعذّر جلب طلبك. أعد تحميل الصفحة.");
    setStatus((data?.status as "pending" | "approved" | "rejected" | undefined) ?? "none");
  }, []);
  useEffect(() => { load(); }, [load]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const { data: auth } = await supabase.auth.getSession();
    const { error } = await supabase.from("studio_joins").insert({ email: auth.session?.user.email ?? "", name: form.name.trim(), note: form.note.trim() });
    setBusy(false);
    if (error && error.code !== "23505") return setMsg("ما وصل طلبك. جرّب مرة ثانية.");
    setStatus("pending");
  }
  /** الرمز يخص صفحة واحدة، والثابتة ثلاث */
  async function activate(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    try {
      for (const id of ["rowad", "maz", "yazan"]) if (await claim(id, code)) return done();
      setMsg("الرمز غير صحيح أو استُخدم من قبل.");
    } catch {
      setMsg("تعذّر التحقق. جرّب مرة ثانية.");
    }
  }

  if (status === "loading") return <p className="muted" role="status">لحظة…</p>;
  return (
    <>
      {status === "none" && (
        <div className="glass pad stack">
          <h2>أنا عضو في فريق</h2>
          <p>لا ترسل طلب من هنا. اطلب من مدير حسابكم <strong>رابط الدعوة</strong> وافتحه.</p>
        </div>
      )}
      {status === "none" && (
        <form className="glass pad stack" onSubmit={send}>
          <h2>أبي حساب خاص لجهتي</h2>
          <p className="muted">بعد اعتمادنا تصير أنت مدير الحساب، وتدعو فريقك بنفسك.</p>
          <label className="field">اسمك أو اسم جهتك<input required maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="field">وش تبي تصنع؟ (اختياري)<textarea rows={3} maxLength={500} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
          <button className="btn primary" disabled={busy}>أرسل الطلب</button>
        </form>
      )}
      {status === "pending" && (
        <div className="glass pad stack">
          <h2>طلبك عندنا</h2>
          <p>نراجعه ونعتمده، وبعدها تدخل من هنا مباشرة.</p>
          <button className="btn" onClick={() => { setStatus("loading"); load().then(done); }}>تحقّق من الاعتماد</button>
        </div>
      )}
      {status === "rejected" && <div className="glass pad"><p>ما قدرنا نعتمد طلبك. تواصل مع من دعاك.</p></div>}
      <details className="glass pad">
        <summary>عندي رمز تفعيل</summary>
        <form className="stack" onSubmit={activate}>
          <label className="field">رمز التفعيل<input dir="ltr" required value={code} autoComplete="one-time-code" onChange={(e) => setCode(e.target.value)} /></label>
          <button className="btn">فعّل</button>
        </form>
      </details>
      <p role="status">{msg}</p>
    </>
  );
}

/** من فتح رابط دعوة: يكتب اسمه وينتظر موافقة مدير الحساب */
export function InviteJoin({ token, done }: { token: string; done: () => void }) {
  const [page, setPage] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [trial, setTrial] = useState(false);
  useEffect(() => { supabase.rpc("invite_trial", { p_token: token }).then(({ data }) => setTrial(data === true)); }, [token]);
  useEffect(() => { supabase.rpc("invite_info", { p_token: token }).then(({ data }) => setPage((data as string | null) ?? "")); }, [token]);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.rpc("join_with_invite", { p_token: token, p_name: name });
    setBusy(false);
    setResult(error ? "error" : (data as string));
  }
  if (page === null) return <p className="muted" role="status">لحظة…</p>;
  if (!page || result === "invalid") return <div className="glass pad stack"><p>الرابط ما عاد يشتغل. اطلب من مدير الحساب رابطاً جديداً.</p><button className="btn" onClick={done}>متابعة</button></div>;
  if (result === "joined") return <div className="glass pad stack"><h2>حسابك جاهز</h2><p>أنت مدير حساب {page}، وتقدر تغيّر اسمه من خانة «الهوية».</p><button className="btn primary" onClick={done}>ادخل الحساب</button></div>;
  if (result === "pending" || result === "member") {
    return (
      <div className="glass pad stack">
        <h2>{result === "member" ? `أنت أصلاً في ${page}` : "وصل طلبك"}</h2>
        {result === "pending" && <p>مدير حساب {page} يوافق عليه، وبعدها تدخل من «حساب خاص».</p>}
        <button className="btn primary" onClick={done}>{result === "member" ? "ادخل الصفحة" : "تمام"}</button>
      </div>
    );
  }
  return (
    <form className="glass pad stack" onSubmit={send}>
      <p className="muted">{trial ? "تجربتك المسبقة" : "دعوة من"}</p>
      <h2>{page}</h2>
      <p>{trial ? "اكتب اسمك ونفتح لك حسابك الخاص." : "تدعوك للانضمام لفريقها في المدونة."}</p>
      <label className="field">اسمك<input required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <button className="btn primary" disabled={busy}>{trial ? "افتح حسابي" : "أرسل للمدير"}</button>
      {result === "error" && <p role="status">ما وصل طلبك. جرّب مرة ثانية.</p>}
    </form>
  );
}

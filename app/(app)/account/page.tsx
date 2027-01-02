"use client";

import { useCallback, useEffect, useState } from "react";
import { useCaptcha } from "@/components/captcha";
import { Profile } from "@/components/profile";
import { currentUser, members, roleName, ROLES, type Role, type Row } from "@/lib/cloud";
import { mediaData } from "@/lib/media";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";

const EXPLAIN: Record<string, string> = {
  "Invalid login credentials": "البريد أو كلمة المرور غير صحيحة.",
  "Email not confirmed": "البريد لم يؤكَّد بعد. افتح رسالة التأكيد.",
  "User already registered": "هذا البريد مسجّل. سجّل الدخول.",
  "bad code": "رمز الدعوة غير صحيح.",
  "no seats": "اكتملت مقاعد الباقة. اطلب من المدير ترقيتها.",
  "last manager": "لا تبقى المساحة بلا مدير. عيّن مديراً آخر أولاً.",
};
const explain = (m: string) => EXPLAIN[m] ?? `تعذّر التنفيذ: ${m}`;

function SignIn() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const captcha = useCaptcha();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const res = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password, options: { captchaToken: captcha.token } })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}/account`, captchaToken: captcha.token } });
    captcha.reset();
    setBusy(false);
    if (res.error) setMsg(explain(res.error.message));
    else if (res.data.session) location.reload();
    else setMsg("أرسلنا رسالة تأكيد إلى بريدك. أكّده ثم سجّل الدخول.");
  }

  return (
    <form className="glass pad stack narrow" onSubmit={submit}>
      <div className="seg" style={{ justifySelf: "start" }}>
        <button type="button" aria-pressed={mode === "in"} onClick={() => setMode("in")}>دخول</button>
        <button type="button" aria-pressed={mode === "up"} onClick={() => setMode("up")}>حساب جديد</button>
      </div>
      <label className="field">البريد<input type="email" dir="ltr" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="field">كلمة المرور<input type="password" dir="ltr" required minLength={8} autoComplete={mode === "in" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {captcha.widget}
      <button className="btn primary" disabled={busy || captcha.waiting}>{mode === "in" ? "ادخل" : "أنشئ الحساب"}</button>
      <p role="status">{msg}</p>
    </form>
  );
}

function Setup() {
  const { brand, members: local } = useStore();
  const [person, setPerson] = useState(() => { const n = local.find((m) => m.id === "me")?.name; return n && n !== "أنت" ? n : ""; });
  const [name, setName] = useState(brand.name);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => setCode(new URLSearchParams(location.search).get("join") ?? ""), []);

  async function run(kind: "create" | "join") {
    if (!person.trim()) return setMsg("اكتب اسمك أولاً.");
    setBusy(true); setMsg("");
    const { data: ws, error } = kind === "create"
      // تنتقل الهوية والقوالب التي جهزتها في التجربة، بلا المواد التجريبية
      ? await supabase.rpc("create_workspace", { workspace_name: name.trim(), person: person.trim(), initial: { items: [], log: [], brand: { ...brand, name: name.trim() } } })
      : await supabase.rpc("join_workspace", { invite: code.trim(), person: person.trim() });
    if (error) { setBusy(false); return setMsg(explain(error.message)); }
    // صور المنشورات المرفوعة محفوظة على هذا الجهاز، فنرفعها للمساحة الجديدة
    if (kind === "create") {
      for (const id of brand.samples) {
        const image = await mediaData(id).catch(() => undefined);
        if (image) await supabase.from("media").insert({ workspace_id: ws, id, data: image });
      }
    }
    location.assign("/dashboard");
  }

  return (
    <div className="two">
      <section className="glass pad stack">
        <label className="field">اسمك<input maxLength={40} value={person} onChange={(e) => setPerson(e.target.value)} /></label>
        <h2>أنشئ مساحة لفريقك</h2>
        <label className="field">اسم الجهة<input maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <button className="btn primary" disabled={busy || !name.trim()} onClick={() => run("create")}>أنشئ المساحة</button>
      </section>
      <section className="glass pad stack">
        <h2>أو انضم لفريق</h2>
        <label className="field">رمز الدعوة<input dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} /></label>
        <button className="btn" disabled={busy || !code.trim()} onClick={() => run("join")}>انضم</button>
      </section>
      <p role="status">{msg}</p>
    </div>
  );
}

function Team() {
  const { cloud, items, refreshMembers, brand } = useStore();
  const [rows, setRows] = useState<Row[]>([]);
  const [code, setCode] = useState("");
  const [subs, setSubs] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const manager = cloud!.role === "manager";

  const load = useCallback(async () => {
    setRows(await members(cloud!.ws));
    const i = await supabase.from("invites").select("code").eq("workspace_id", cloud!.ws).maybeSingle();
    setCode(i.data?.code ?? "");
    const s = await supabase.from("subscribers").select("email").eq("workspace_id", cloud!.ws);
    setSubs(s.data?.map((x) => x.email) ?? []);
  }, [cloud]);
  useEffect(() => { load().catch(() => setMsg("تعذّر تحميل الفريق.")); }, [load]);

  async function act(p: PromiseLike<{ error: { message: string } | null }>) {
    const { error } = await p;
    setMsg(error ? explain(error.message) : "");
    await load(); await refreshMembers();
  }
  const mine = (uid: string) => items.filter((i) => i.assignee === (uid === cloud!.uid ? "me" : uid));
  const link = code ? `${location.origin}/account?join=${code}` : "";

  return (
    <>
      <section className="glass pad stack">
        <h2>{cloud!.wsName}</h2>
        <p className="muted">أنت {roleName(cloud!.role)}. المدير يدير الفريق، والمدير والمحرر ينشران، والكاتب والمصمم يشتغلان على المواد.</p>
        <div className="tablewrap">
          <table style={{ minWidth: 560 }}>
            <thead><tr><th>العضو</th><th>المسمى{brand.departments?.length ? " والقسم" : ""}</th><th>الصلاحية</th><th>تحت العمل</th><th>منشور</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.user_id}>
                  <td>{r.name}</td>
                  <td>
                    {manager ? (
                      <div className="stack">
                        <input aria-label={`مسمى ${r.name}`} maxLength={60} defaultValue={r.title} onBlur={(e) => e.target.value !== (r.title ?? "") && act(supabase.from("members").update({ title: e.target.value }).eq("workspace_id", cloud!.ws).eq("user_id", r.user_id))} />
                        {!!brand.departments?.length && (
                          <select aria-label={`قسم ${r.name}`} value={r.unit ?? ""} onChange={(e) => act(supabase.from("members").update({ unit: e.target.value }).eq("workspace_id", cloud!.ws).eq("user_id", r.user_id))}>
                            <option value="">بلا قسم</option>
                            {brand.departments.map((d) => <option key={d}>{d}</option>)}
                          </select>
                        )}
                      </div>
                    ) : [r.title, r.unit].filter(Boolean).join("، ") || "—"}
                  </td>
                  <td>
                    {manager ? (
                      <select aria-label={`دور ${r.name}`} value={r.role} onChange={(e) => act(supabase.from("members").update({ role: e.target.value as Role }).eq("workspace_id", cloud!.ws).eq("user_id", r.user_id))}>
                        {ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                      </select>
                    ) : roleName(r.role)}
                  </td>
                  <td>{mine(r.user_id).filter((i) => i.stage !== "published").length}</td>
                  <td>{mine(r.user_id).filter((i) => i.stage === "published").length}</td>
                  <td>{manager && r.user_id !== cloud!.uid && <button className="btn small danger" onClick={() => confirm(`إزالة ${r.name}؟`) && act(supabase.from("members").delete().eq("workspace_id", cloud!.ws).eq("user_id", r.user_id))}>إزالة</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p role="status">{msg}</p>
        <p className="muted">إسناد المهام من صفحة «المسار»: اختر صاحب المادة.</p>
      </section>
      <div className="two">
        {manager && (
          <section className="glass pad stack">
            <h2>ادعُ عضواً</h2>
            <p className="muted">أرسل له الرابط. من معه الرابط ينضم كاتباً ما دام فيه مقعد.</p>
            <input readOnly dir="ltr" aria-label="رابط الدعوة" value={link} />
            <button className="btn primary" onClick={() => navigator.clipboard.writeText(link).then(() => setMsg("نُسخ رابط الدعوة."))}>انسخ الرابط</button>
          </section>
        )}
        <section className="glass pad stack">
          <h2>مشتركو النشرة: {subs.length}</h2>
          {(manager || cloud!.role === "editor") && !!subs.length && <div className="output" dir="ltr">{subs.join("\n")}</div>}
          <p className="muted">الإرسال التلقائي للمشتركين يحتاج ربط خدمة بريد، ولم يُفعّل بعد.</p>
        </section>
      </div>
      <button className="btn" style={{ justifySelf: "start" }} onClick={() => supabase.auth.signOut()}>تسجيل الخروج</button>
    </>
  );
}

export default function Account() {
  const { cloud } = useStore();
  const [signed, setSigned] = useState<boolean | null>(null);
  useEffect(() => { currentUser().then((u) => setSigned(!!u)); }, []);
  return (
    <>
      <div className="pagehead"><h1>{cloud ? "فريقنا" : "حسابك"}</h1></div>
      {cloud && <Profile />}
      {!cloud && signed === false && <Profile />}
      {cloud ? <Team /> : signed === null ? <p className="glass pad">لحظة…</p> : signed ? <Setup /> : <SignIn />}
      {!cloud && signed && <button className="btn" style={{ justifySelf: "start" }} onClick={() => supabase.auth.signOut()}>تسجيل الخروج</button>}
    </>
  );
}

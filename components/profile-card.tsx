"use client";

// ملف كل شخص، وإعدادات نوع الحساب
import { useCallback, useEffect, useState } from "react";
import { STAGES } from "@/components/tools";
import type { Session } from "@/components/gate";
import type { Draft, Planned } from "@/lib/rowad-state";
import type { SpaceId } from "@/lib/spaces";
import { supabase } from "@/lib/supabase";

type Profile = { user_id: string; name: string; title: string; bio: string; avatar: string; role: string };
const COLORS = ["tangerine", "cobalt", "mint", "violet", "pink"];

/** صورة مربعة صغيرة حتى تُحفظ مع الملف */
async function square(file: File) {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height), canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  canvas.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 192, 192);
  return canvas.toDataURL("image/jpeg", 0.82);
}
const Face = ({ p }: { p: Pick<Profile, "avatar" | "name"> }) => (p.avatar ? <img className="face" src={p.avatar} alt="" /> : <span className="face">{p.name.slice(0, 1)}</span>);

export function People({ space }: { space: SpaceId }) {
  const [list, setList] = useState<Profile[]>([]);
  useEffect(() => { supabase.rpc("team_profiles", { p_slug: space }).then(({ data }) => setList((data as Profile[] | null) ?? [])); }, [space]);
  return (
    <div className="people">
      {list.map((p, i) => (
        <article key={p.user_id} className="person" style={{ "--c": `var(--${COLORS[i % COLORS.length]})` } as React.CSSProperties}>
          <Face p={p} />
          <strong>{p.name}</strong>
          <span>{p.title || (p.role === "manager" ? "مدير الحساب" : "عضو")}</span>
          {p.bio && <small>{p.bio}</small>}
        </article>
      ))}
    </div>
  );
}

export function MyFile({ space, session, plan, drafts }: { space: SpaceId; session: Session; plan: Planned[]; drafts: Draft[] }) {
  const [form, setForm] = useState<Profile | null>(null);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("team_profiles", { p_slug: space });
    const mine = (data as Profile[] | null)?.find((p) => p.user_id === session.userId);
    if (error || !mine) return setMsg("تعذّر جلب ملفك. أعد تحميل الصفحة.");
    setForm(mine);
  }, [space, session.userId]);
  useEffect(() => { load(); }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.rpc("profile_save", { p_slug: space, p_name: form!.name, p_title: form!.title, p_bio: form!.bio, p_avatar: form!.avatar });
    if (error) return setMsg("ما انحفظ ملفك. جرّب مرة ثانية.");
    setMsg("حفظنا ملفك.");
    session.reload();
  }
  const tasks = plan.filter((p) => p.assignee === session.name);
  const texts = drafts.filter((d) => d.by === session.name);
  if (!form) return <p className="muted" role="status">{msg || "لحظة…"}</p>;
  return (
    <>
      <form className="stack" onSubmit={save}>
        <div className="row">
          <Face p={form} />
          <label className="btn small">غيّر الصورة<input type="file" hidden accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) square(f).then((avatar) => setForm((x) => x && { ...x, avatar }), () => setMsg("تعذّرت قراءة الصورة.")); e.target.value = ""; }} /></label>
          {form.avatar && <button type="button" className="btn small" onClick={() => setForm({ ...form, avatar: "" })}>أزلها</button>}
        </div>
        <div className="fields">
          <label className="field">اسمك<input required maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="field">المسمى<input maxLength={60} value={form.title} placeholder="مثال: كاتبة محتوى" onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        </div>
        <label className="field">نبذة<textarea rows={3} maxLength={300} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>
        <button className="btn primary" style={{ justifySelf: "start" }}>احفظ ملفي</button>
        <p role="status">{msg}</p>
      </form>
      <h2>مهامي</h2>
      {!tasks.length && <p className="muted">ما أُسند لك شي بعد.</p>}
      <ul className="items">{tasks.map((p) => <li key={p.id} data-stage={p.status}><strong>{p.title}</strong><span className="muted">{p.date}</span><span className="chip">{STAGES[p.status]}</span></li>)}</ul>
      <h2>نصوصي</h2>
      {!texts.length && <p className="muted">ما كتبت شي بعد.</p>}
      <ul className="items">{texts.map((d) => <li key={d.id}><a href="#write"><strong>{d.title || "بلا عنوان"}</strong></a></li>)}</ul>
    </>
  );
}

export function Settings({ space, session }: { space: SpaceId; session: Session }) {
  const [msg, setMsg] = useState("");
  async function pick(mode: "personal" | "team") {
    setMsg("");
    const { error } = await supabase.rpc("set_space_mode", { p_slug: space, p_mode: mode });
    if (error) return setMsg(error.message.includes("has members") ? "أزل بقية الأعضاء من «الفريق» أول، وبعدها حوّله لحساب شخصي." : "ما تغيّر نوع الحساب. جرّب مرة ثانية.");
    session.reload();
  }
  return (
    <>
      <h2>نوع الحساب</h2>
      {!session.manager && <p className="muted">يغيّره مدير الحساب فقط.</p>}
      <div className="seg" role="group" aria-label="نوع الحساب" style={{ justifySelf: "start" }}>
        <button disabled={!session.manager} aria-pressed={session.mode === "personal"} onClick={() => pick("personal")}>حساب شخصي</button>
        <button disabled={!session.manager} aria-pressed={session.mode === "team"} onClick={() => pick("team")}>فريق</button>
      </div>
      <p className="muted">{session.mode === "team" ? "الفريق يتسع لخمسة أشخاص مع المدير." : "لك وحدك، بدون دعوات ولا إسناد."}</p>
      <p role="status">{msg}</p>
      <ChangePassword email={session.email} />
    </>
  );
}

/** يغيّرها صاحبها وهو داخل، بدون رسالة بريد */
function ChangePassword({ email }: { email: string }) {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (!error) { setPassword(""); return setMsg("تغيّرت كلمة المرور. استخدم الجديدة في دخولك الجاي."); }
    if (error.code === "same_password") return setMsg("هذي نفس كلمتك الحالية. اختر غيرها.");
    if (error.code === "weak_password") return setMsg("كلمة المرور ضعيفة. طوّلها شوي أو اخلط حروف وأرقام.");
    if (error.code === "reauthentication_needed") return setMsg("سجّل خروج ثم ادخل من جديد، وبعدها غيّرها.");
    setMsg("ما تغيّرت كلمة المرور. جرّب مرة ثانية.");
  }
  return (
    <form className="stack" onSubmit={save}>
      <h2>كلمة المرور</h2>
      <p className="muted">حسابك: <bdi>{email}</bdi></p>
      <input type="email" autoComplete="username" value={email} readOnly hidden />
      <label className="field">كلمة المرور الجديدة<input type={show ? "text" : "password"} dir="ltr" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); setMsg(""); }} /></label>
      <label className="check"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />أظهرها</label>
      <p className="muted">٨ خانات على الأقل.</p>
      <button className="btn primary" disabled={busy} style={{ justifySelf: "start" }}>غيّر كلمة المرور</button>
      <p role="status">{msg}</p>
    </form>
  );
}

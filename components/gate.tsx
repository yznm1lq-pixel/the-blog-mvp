"use client";

import { useCaptcha } from "@/components/captcha";
import { Fragment, useEffect, useRef, useState } from "react";
import { setMediaStudio } from "@/lib/media";
import { define, SPACES, spaceKeys, type SpaceId } from "@/lib/spaces";
import { claim, forget, isMember, markSync, pull, push, readSync, snapshot } from "@/lib/studio-cloud";
import { supabase } from "@/lib/supabase";

const EXPLAIN: Record<string, string> = {
  "Invalid login credentials": "البريد أو كلمة المرور غير صحيحة.",
  "Email not confirmed": "البريد لم يؤكَّد بعد. افتح رسالة التأكيد.",
  "User is banned": "حسابك موقوف. تواصل مع إدارة المدونة.",
  "User already registered": "هذا البريد مسجّل. اختر «دخول».",
  "Email address not authorized": "التسجيل الجديد متوقف مؤقتاً. تواصل مع من دعاك.",
  "email rate limit exceeded": "طلبات التسجيل كثيرة الآن. جرّب بعد ساعة.",
};
const explain = (m: string) => EXPLAIN[m] ?? `تعذّر التنفيذ: ${m}`;

export type Session = { email: string; userId: string; saved: string; signOut: () => void; manager: boolean; name: string; team: string[]; mode: "personal" | "team"; reload: () => void; save: () => Promise<boolean> };

/** لا يظهر محتوى الصفحة إلا لعضو مسجّل، بعد جلب بياناته */
export function Gate({ space, children }: { space: SpaceId; children: (session: Session) => React.ReactNode }) {
  const [step, setStep] = useState<"loading" | "login" | "code" | "held" | "ready" | "error">("loading");
  const [email, setEmail] = useState("");
  const [saved, setSaved] = useState("محفوظ");
  const [round, setRound] = useState(0);
  const [me, setMe] = useState<{ userId: string; manager: boolean; name: string; team: string[]; mode: "personal" | "team" }>({ userId: "", manager: false, name: "", team: [], mode: "team" });
  const [generation, setGeneration] = useState(0);
  const version = useRef(0);
  const last = useRef("");
  const flush = useRef<() => Promise<boolean>>(async () => true);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const user = data.session?.user;
        if (!user) return live && setStep("login");
        setEmail(user.email ?? "");
        setMediaStudio(space);
        // كلها معاً حتى تفتح الصفحة أسرع. غير العضو ترجع له القاعدة فارغة
        const [member, { data: row }, mine, names, got] = await Promise.all([
          isMember(space),
          supabase.from("studio_spaces").select("name,mode").eq("slug", space).maybeSingle(),
          supabase.from("studio_members").select("role,name").eq("slug", space).eq("user_id", user.id).maybeSingle(),
          supabase.rpc("team_names", { p_slug: space }),
          pull(space),
        ]);
        if (!member) {
          const held = await supabase.rpc("my_hold");
          return live && setStep(held.data === true ? "held" : "code");
        }
        define(space, row?.name ?? "صفحتك");
        setMe({ userId: user.id, mode: row?.mode === "personal" ? "personal" : "team", manager: mine.data?.role === "manager", name: mine.data?.name || (user.email ?? "").split("@")[0], team: (names.data as string[] | null) ?? [] });
        version.current = got.version;
        last.current = got.base;
        if (live) setStep("ready");
      } catch {
        if (live) setStep("error");
      }
    })();
    return () => { live = false; };
  }, [space, round]);

  // يحفظ كل بضع ثوانٍ إن تغيّر شيء
  useEffect(() => {
    if (step !== "ready") return;
    let busy: Promise<boolean> | null = null, stopped = false;
    const save = async () => {
      // تبويب آخر قد يكون رفع بعدنا
      const sync = readSync(space);
      if (sync?.base !== undefined) { version.current = sync.version; last.current = sync.base; }
      const body = snapshot(space);
      // تخزين ممسوح (خروج من تبويب آخر مثلاً) لا يُرفع فوق المحفوظ
      if (body === last.current || stopped || !localStorage.getItem(spaceKeys(space).state)) return true;
      setSaved("يحفظ…");
      try {
        const next = await push(space, body, version.current);
        if (next === null) {
          // سبقنا زميل: ندمج تعديلنا فوق نسخته ثم نرفع في الدورة الجاية
          const got = await pull(space);
          version.current = got.version; last.current = got.base;
          setGeneration((g) => g + 1);
          setSaved("دمجنا تعديلك مع تعديل زميلك");
          return false;
        }
        version.current = next; last.current = body; markSync(space, next, body); setSaved("محفوظ");
        return true;
      } catch {
        setSaved("تعذّر الحفظ، نعيد المحاولة");
        return false;
      }
    };
    flush.current = () => (busy ??= save().finally(() => { busy = null; }));
    const timer = setInterval(() => flush.current(), 3000);
    const hide = () => { if (document.visibilityState === "hidden") flush.current(); };
    // تعديل من تبويب آخر: نعيد القراءة حتى لا نكتب فوقه بنسخة قديمة
    const other = (e: StorageEvent) => { if (e.key === spaceKeys(space).state && e.newValue) setGeneration((g) => g + 1); };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("storage", other);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", hide); window.removeEventListener("storage", other); };
  }, [step, space]);

  async function signOut() {
    // مرتين: الأولى قد تكون رفعة بدأت قبل آخر تعديل
    const ok = (await flush.current()) && (await flush.current());
    if (!ok && !confirm("آخر تعديل لم يُحفظ. تخرج مع ذلك؟")) return;
    await supabase.auth.signOut();
    forget();
    // لا نترك بيانات الصفحة على جهاز مشترك
    if (ok) for (const key of Object.values(spaceKeys(space))) localStorage.removeItem(key);
    setStep("login");
  }

  if (step === "ready") return <Fragment key={generation}>{children({ email, saved, signOut, reload: () => setRound((r) => r + 1), save: async () => (await flush.current()) && (await flush.current()), ...me })}</Fragment>;
  if (step === "loading") return <div className="boot" role="status">لحظة…</div>;
  return (
    <main className="rowad gate">
      <header><h1>حساب خاص</h1><p className="muted">{SPACES[space]?.name}</p></header>
      {step === "login" && <Login path={`/${space}`} done={() => { setStep("loading"); setRound((r) => r + 1); }} />}
      {step === "code" && <Code space={space} email={email} done={() => { setStep("loading"); setRound((r) => r + 1); }} out={signOut} />}
      {step === "held" && <div className="glass pad stack"><p>حسابكم موقوف مؤقتاً. تواصل مع إدارة المدونة.</p><button className="btn" onClick={signOut}>تسجيل الخروج</button></div>}
      {step === "error" && (
        <div className="glass pad stack">
          <p>تعذّر الوصول إلى حسابك. تأكد من الاتصال وجرّب مرة ثانية.</p>
          <button className="btn primary" onClick={() => { setStep("loading"); setRound((r) => r + 1); }}>أعد المحاولة</button>
        </div>
      )}
    </main>
  );
}

export function Login({ path, done }: { path: string; done: () => void }) {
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
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}${path}`, captchaToken: captcha.token } });
    captcha.reset();
    setBusy(false);
    if (res.error) setMsg(explain(res.error.message));
    else if (res.data.session) done();
    else setMsg("أرسلنا رسالة تأكيد إلى بريدك. أكّده ثم سجّل الدخول.");
  }
  return (
    <form className="glass pad stack" onSubmit={submit}>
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

function Code({ space, email, done, out }: { space: SpaceId; email: string; done: () => void; out: () => void }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      if (await claim(space, code)) return done();
      setMsg("الرمز غير صحيح أو استُخدم من قبل.");
    } catch {
      setMsg("تعذّر التحقق. جرّب مرة ثانية.");
    }
    setBusy(false);
  }
  return (
    <form className="glass pad stack" onSubmit={submit}>
      <p>هذه الصفحة خاصة. أدخل رمز التفعيل لربط <bdi>{email}</bdi> بها، مرة واحدة فقط.</p>
      <label className="field">رمز التفعيل<input dir="ltr" required value={code} autoComplete="one-time-code" onChange={(e) => setCode(e.target.value)} /></label>
      <button className="btn primary" disabled={busy}>فعّل</button>
      <p>ما عندك رمز؟ اطلب رابط الدعوة من مدير الحساب، أو <a href="/private"><u>اطلب صفحة لجهتك</u></a>.</p>
      <button type="button" className="btn small" onClick={out}>تسجيل الخروج</button>
      <p role="status">{msg}</p>
    </form>
  );
}

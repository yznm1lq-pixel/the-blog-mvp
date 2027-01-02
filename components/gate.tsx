"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { merge } from "@/lib/merge";
import { setMediaStudio } from "@/lib/media";
import { define, SPACES, spaceKeys, type SpaceId } from "@/lib/spaces";
import { claim, forget, isMember, markSync, pull, push, snapshot } from "@/lib/studio-cloud";
import { supabase } from "@/lib/supabase";

const EXPLAIN: Record<string, string> = {
  "Invalid login credentials": "البريد أو كلمة المرور غير صحيحة.",
  "Email not confirmed": "البريد لم يؤكَّد بعد. افتح رسالة التأكيد.",
  "User already registered": "هذا البريد مسجّل. اختر «دخول».",
  "Email address not authorized": "التسجيل الجديد متوقف مؤقتاً. تواصل مع من دعاك.",
  "email rate limit exceeded": "طلبات التسجيل كثيرة الآن. جرّب بعد ساعة.",
};
const explain = (m: string) => EXPLAIN[m] ?? `تعذّر التنفيذ: ${m}`;

export type Session = { email: string; userId: string; saved: string; signOut: () => void; manager: boolean; name: string; team: string[]; mode: "personal" | "team"; reload: () => void };

/** لا يظهر محتوى الصفحة إلا لعضو مسجّل، بعد جلب بياناته */
export function Gate({ space, children }: { space: SpaceId; children: (session: Session) => React.ReactNode }) {
  const [step, setStep] = useState<"loading" | "login" | "code" | "ready" | "error">("loading");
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
        if (!member) return live && setStep("code");
        define(space, row?.name ?? "صفحتك");
        setMe({ userId: user.id, mode: row?.mode === "personal" ? "personal" : "team", manager: mine.data?.role === "manager", name: mine.data?.name || (user.email ?? "").split("@")[0], team: (names.data as string[] | null) ?? [] });
        version.current = got.version;
        last.current = got.version && !got.merged ? snapshot(space) : "";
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
      const body = snapshot(space);
      // تخزين ممسوح (خروج من تبويب آخر مثلاً) لا يُرفع فوق المحفوظ
      if (body === last.current || stopped || !localStorage.getItem(spaceKeys(space).state)) return true;
      setSaved("يحفظ…");
      markSync(space, version.current, true);
      try {
        const next = await push(space, body, version.current);
        if (next === null) {
          // سبقنا زميل: ندمج تعديلنا فوق نسخته ثم نرفع في الدورة الجاية
          const mine = JSON.parse(body), base = JSON.parse(last.current || "{}");
          markSync(space, version.current, false);
          const got = await pull(space);
          const theirs = snapshot(space);
          const merged = merge(base, mine, JSON.parse(theirs)) as Record<string, unknown>;
          const keys = spaceKeys(space);
          for (const part of ["state", "logos", "wordmark"] as const) {
            if (merged[part] !== undefined) localStorage.setItem(keys[part], JSON.stringify(merged[part]));
          }
          version.current = got.version; last.current = theirs; markSync(space, got.version, true);
          setGeneration((g) => g + 1);
          setSaved("دمجنا تعديلك مع تعديل زميلك");
          return false;
        }
        version.current = next; last.current = body; markSync(space, next, false); setSaved("محفوظ");
        return true;
      } catch {
        setSaved("تعذّر الحفظ، نعيد المحاولة");
        return false;
      }
    };
    flush.current = () => (busy ??= save().finally(() => { busy = null; }));
    const timer = setInterval(() => flush.current(), 3000);
    const hide = () => { if (document.visibilityState === "hidden") flush.current(); };
    document.addEventListener("visibilitychange", hide);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", hide); };
  }, [step, space]);

  async function signOut() {
    const ok = await flush.current();
    if (!ok && !confirm("آخر تعديل لم يُحفظ. تخرج مع ذلك؟")) return;
    await supabase.auth.signOut();
    forget();
    // لا نترك بيانات الصفحة على جهاز مشترك
    if (ok) for (const key of Object.values(spaceKeys(space))) localStorage.removeItem(key);
    setStep("login");
  }

  if (step === "ready") return <Fragment key={generation}>{children({ email, saved, signOut, reload: () => setRound((r) => r + 1), ...me })}</Fragment>;
  if (step === "loading") return <div className="boot" role="status">لحظة…</div>;
  return (
    <main className="rowad gate">
      <header><h1>حساب خاص</h1><p className="muted">{SPACES[space]?.name}</p></header>
      {step === "login" && <Login path={`/${space}`} done={() => { setStep("loading"); setRound((r) => r + 1); }} />}
      {step === "code" && <Code space={space} email={email} done={() => { setStep("loading"); setRound((r) => r + 1); }} out={signOut} />}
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
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const res = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}${path}` } });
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
      <button className="btn primary" disabled={busy}>{mode === "in" ? "ادخل" : "أنشئ الحساب"}</button>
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

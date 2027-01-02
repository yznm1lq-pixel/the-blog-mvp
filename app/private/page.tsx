"use client";

// باب واحد للحسابات الخاصة: يدخل ثم يُنقل إلى صفحته
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Login } from "@/components/gate";
import { Inbox } from "@/components/requests";
import { isSpace, SPACES, spaceKeys, type SpaceId } from "@/lib/spaces";
import { claim } from "@/lib/studio-cloud";
import { supabase } from "@/lib/supabase";

export default function PrivateDoor() {
  const router = useRouter();
  const [state, setState] = useState<{ step: "loading" | "login" | "code" | "pick" | "error"; pages: SpaceId[]; admin: boolean }>({ step: "loading", pages: [], admin: false });
  const [round, setRound] = useState(0);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const again = () => { setState((s) => ({ ...s, step: "loading" })); setRound((r) => r + 1); };

  useEffect(() => {
    let live = true;
    (async () => {
      const { data: auth } = await supabase.auth.getSession();
      if (!auth.session) return live && setState({ step: "login", pages: [], admin: false });
      const { data, error } = await supabase.from("studio_members").select("slug").eq("user_id", auth.session.user.id);
      if (!live) return;
      if (error) return setState({ step: "error", pages: [], admin: false });
      const slugs = data.map((r) => r.slug as string);
      const pages = (Object.keys(SPACES) as SpaceId[]).filter((id) => slugs.includes(id));
      const admin = slugs.includes("admin");
      if (pages.length === 1 && !admin) return router.replace(`/${pages[0]}`);
      setState({ step: pages.length || admin ? "pick" : "code", pages: pages.filter(isSpace), admin });
    })();
    return () => { live = false; };
  }, [round, router]);

  /** الرمز يخص صفحة واحدة، فنجرّبه عليها كلها بدل أن نسأل المستخدم */
  async function activate(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    try {
      for (const id of Object.keys(SPACES) as SpaceId[]) if (await claim(id, code)) return router.replace(`/${id}`);
      setMsg("الرمز غير صحيح أو استُخدم من قبل.");
    } catch {
      setMsg("تعذّر التحقق. جرّب مرة ثانية.");
    }
  }
  async function signOut() {
    await supabase.auth.signOut();
    for (const id of state.pages) {
      const keys = spaceKeys(id);
      if (!localStorage.getItem(keys.sync)?.includes('"dirty":true')) for (const key of Object.values(keys)) localStorage.removeItem(key);
    }
    again();
  }

  if (state.step === "loading") return <div className="boot" role="status">لحظة…</div>;
  return (
    <main className={`rowad${state.admin ? "" : " gate"}`}>
      <header className="stack">
        <Link className="sitename" href="/" style={{ justifyContent: "center" }}><span className="drop" />المدونة</Link>
        <h1 style={{ textAlign: "center" }}>حساب خاص</h1>
      </header>
      {state.step === "login" && <Login path="/private" done={again} />}
      {state.step === "code" && (
        <form className="glass pad stack" onSubmit={activate}>
          <p>أدخل رمز التفعيل مرة واحدة فقط، وبعدها تدخل مباشرة.</p>
          <label className="field">رمز التفعيل<input dir="ltr" required value={code} autoComplete="one-time-code" onChange={(e) => setCode(e.target.value)} /></label>
          <button className="btn primary">فعّل</button>
          <p role="status">{msg}</p>
        </form>
      )}
      {state.step === "pick" && (
        <nav className="doors" aria-label="صفحاتك">
          {state.pages.map((id) => <Link key={id} className="glass pad" href={`/${id}`}>{SPACES[id].name}</Link>)}
        </nav>
      )}
      {state.step === "error" && <div className="glass pad stack"><p>تعذّر الوصول إلى حسابك.</p><button className="btn primary" onClick={again}>أعد المحاولة</button></div>}
      {state.admin && <Inbox />}
      {state.step !== "login" && <button className="btn small" style={{ justifySelf: "center" }} onClick={signOut}>تسجيل الخروج</button>}
    </main>
  );
}

"use client";

// باب واحد للحسابات الخاصة: يدخل ثم يُنقل إلى صفحته
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Login } from "@/components/gate";
import { InviteJoin, Join } from "@/components/join";
import { define, isSpace, SPACES, spaceKeys, type SpaceId } from "@/lib/spaces";
import { supabase } from "@/lib/supabase";

export default function PrivateDoor() {
  const router = useRouter();
  const [state, setState] = useState<{ step: "loading" | "login" | "join" | "pick" | "held" | "error"; pages: SpaceId[]; admin: boolean }>({ step: "loading", pages: [], admin: false });
  const [round, setRound] = useState(0);
  const [invite, setInvite] = useState("");
  // الرمز يُحفظ حتى لا يضيع لو مرّ العضو برسالة تأكيد البريد
  useEffect(() => {
    const token = new URLSearchParams(location.search).get("invite");
    if (token) { localStorage.setItem("almodawana:invite", token); history.replaceState(null, "", "/private"); }
    setInvite(localStorage.getItem("almodawana:invite") ?? "");
  }, []);
  const used = () => { localStorage.removeItem("almodawana:invite"); setInvite(""); again(); };
  const [inviter, setInviter] = useState("");
  useEffect(() => { if (invite) supabase.rpc("invite_info", { p_token: invite }).then(({ data }) => setInviter((data as string | null) ?? "")); }, [invite]);
  const [trial, setTrial] = useState(false);
  useEffect(() => { if (invite) supabase.rpc("invite_trial", { p_token: invite }).then(({ data }) => setTrial(data === true)); }, [invite]);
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
      const pages = slugs.filter(isSpace);
      const admin = slugs.includes("admin");
      if (pages.length === 1 && !admin && !localStorage.getItem("almodawana:invite") && !location.search.includes("invite=")) return router.replace(`/${pages[0]}`);
      if (pages.length) {
        const { data: rows } = await supabase.from("studio_spaces").select("slug,name").in("slug", pages);
        rows?.forEach((r) => define(r.slug, r.name));
        if (!live) return;
      }
      if (!pages.length && !admin && (await supabase.rpc("my_hold")).data === true) return live && setState({ step: "held", pages, admin });
      if (live) setState({ step: pages.length || admin ? "pick" : "join", pages, admin });
    })();
    return () => { live = false; };
  }, [round, router]);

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
    <main className="rowad gate">
      <header className="stack">
        <Link className="sitename" href="/" style={{ justifyContent: "center" }}><span className="drop" />المدونة</Link>
        <h1 style={{ textAlign: "center" }}>حساب خاص</h1>
      </header>
      {invite && state.step === "login" && <p className="invite-banner">{trial ? "تجربتك المسبقة جاهزة. سجّل بنفس البريد اللي طلبت فيه." : inviter ? `دعوة من ${inviter} للانضمام لفريقها.` : "عندك دعوة لفريق."} اختر «حساب جديد»، أو «دخول» إذا عندك حساب.</p>}
      {state.step === "login" && <Login path="/private" done={again} />}
      {invite && (state.step === "join" || state.step === "pick") && <InviteJoin token={invite} done={used} />}
      {!invite && state.step === "join" && <Join done={again} />}
      {!invite && state.step === "pick" && (
        <nav className="doors" aria-label="صفحاتك">
          {state.pages.map((id) => <Link key={id} className="glass pad" href={`/${id}`}>{SPACES[id]?.name ?? id}</Link>)}
          {state.admin && <Link className="glass pad admin-door" href="/admin">لوحة الإدارة</Link>}
        </nav>
      )}
      {state.step === "held" && <div className="glass pad"><p>حسابكم موقوف مؤقتاً. تواصل مع إدارة المدونة.</p></div>}
      {state.step === "error" && <div className="glass pad stack"><p>تعذّر الوصول إلى حسابك.</p><button className="btn primary" onClick={again}>أعد المحاولة</button></div>}
      {state.step !== "login" && <button className="btn small" style={{ justifySelf: "center" }} onClick={signOut}>تسجيل الخروج</button>}
    </main>
  );
}

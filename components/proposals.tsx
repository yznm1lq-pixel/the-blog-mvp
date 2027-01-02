"use client";

// خيارات القوالب: الإدارة ترسل صور 2-3 خيارات، وصاحب الطلب يعتمد أو يرفض بسبب، ثم جولة جديدة
import { useCallback, useEffect, useState } from "react";
import { mediaData, saveImage } from "@/lib/media";
import { supabase } from "@/lib/supabase";

export type Proposal = { id: number; request_id: string; round: number; title: string; data: string; status: "waiting" | "accepted" | "rejected"; reason: string };
const VERDICT = { waiting: "بانتظار رأيك", accepted: "اعتمدته", rejected: "ما ناسبك" } as const;
const COLUMNS = "id,request_id,round,title,data,status,reason";

/** خيارات طلباتي أنا في هذي الصفحة. brief تنبيه مختصر على المكتب */
export function Offers({ space, brief }: { space: string; brief?: boolean }) {
  const [list, setList] = useState<Proposal[]>([]);
  const load = useCallback(async () => {
    const { data: auth } = await supabase.auth.getSession();
    if (!auth.session) return;
    const requests = await supabase.from("studio_requests").select("id").eq("slug", space).eq("user_id", auth.session.user.id).neq("status", "done");
    const ids = (requests.data ?? []).map((r: { id: string }) => r.id);
    if (!ids.length) return setList([]);
    const { data } = await supabase.from("studio_proposals").select(COLUMNS).in("request_id", ids).order("round", { ascending: false }).order("id").limit(12);
    setList((data as Proposal[] | null) ?? []);
  }, [space]);
  useEffect(() => { load(); }, [load]);

  const waiting = list.filter((p) => p.status === "waiting").length;
  if (brief) return waiting ? <a className="btn primary offers-note" href="#design">وصلتك خيارات قوالب، قل رأيك ({waiting})</a> : null;
  if (!list.length) return null;
  return (
    <section className="glass pad stack">
      <h2>خيارات قوالبك</h2>
      <ul className="offers">{list.map((p) => <Offer key={p.id} p={p} done={load} />)}</ul>
    </section>
  );
}

function Offer({ p, done }: { p: Proposal; done: () => void }) {
  const [refusing, setRefusing] = useState(false);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function decide(accept: boolean) {
    if (!accept && reason.trim().length < 3) return setMsg("اكتب السبب عشان نطور عليه.");
    setBusy(true); setMsg("");
    const { error } = await supabase.rpc("proposal_decide", { p_id: p.id, p_accept: accept, p_reason: reason });
    setBusy(false);
    if (error) return setMsg("ما تم. حدّث الصفحة وجرّب.");
    done();
  }
  return (
    <li>
      <a href={p.data} download={`${p.title}.png`}><img src={p.data} alt={p.title} /></a>
      <div className="row between"><strong>{p.title}</strong><span className="chip">{VERDICT[p.status]}</span></div>
      <small className="muted">الجولة {p.round}</small>
      {p.reason && <p className="muted">سببك: {p.reason}</p>}
      {p.status === "waiting" && (refusing ? (
        <>
          <label className="field">وش ما عجبك؟<textarea rows={2} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
          <div className="row">
            <button className="btn small primary" disabled={busy} onClick={() => decide(false)}>أرسل السبب</button>
            <button className="btn small" onClick={() => { setRefusing(false); setMsg(""); }}>رجوع</button>
          </div>
        </>
      ) : (
        <div className="row">
          <button className="btn small primary" disabled={busy} onClick={() => decide(true)}>أعتمد هذا</button>
          <button className="btn small" onClick={() => setRefusing(true)}>ما يعجبني</button>
        </div>
      ))}
      {msg && <p role="status">{msg}</p>}
    </li>
  );
}

/** في لوحة الإدارة: ردود العضو، وإرسال جولة جديدة من 1 إلى 3 صور */
export function SendOffers({ id, sent }: { id: string; sent: () => void }) {
  const [list, setList] = useState<Proposal[] | null>(null);
  const [picked, setPicked] = useState<{ title: string; data: string }[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await supabase.from("studio_proposals").select(COLUMNS).eq("request_id", id).order("id");
    if (error) return setMsg("تعذّر جلب الخيارات.");
    setList(data as Proposal[]);
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function pick(files: File[]) {
    setMsg(files.length > 3 ? "أخذنا أول ثلاث صور." : "");
    const next: { title: string; data: string }[] = [];
    for (const [i, file] of files.slice(0, 3).entries()) {
      try {
        const data = await mediaData(await saveImage(file));
        if (data && data.length < 7_000_000) next.push({ title: `خيار ${i + 1}`, data });
        else setMsg(`«${file.name}» كبيرة.`);
      } catch {
        setMsg(`ما قدرنا نقرأ «${file.name}».`);
      }
    }
    setPicked(next);
  }

  async function send() {
    setBusy(true);
    const round = 1 + Math.max(0, ...(list ?? []).map((p) => p.round));
    const { error } = await supabase.from("studio_proposals").insert(picked.map((p) => ({ request_id: id, round, title: p.title.trim() || "خيار", data: p.data })));
    setBusy(false);
    if (error) return setMsg("ما انرسلت. جرّب مرة ثانية.");
    await supabase.from("studio_requests").update({ status: "doing" }).eq("id", id);
    setPicked([]); setMsg(`أرسلنا الجولة ${round}.`); await load(); sent();
  }

  return (
    <div className="stack">
      {!!list?.length && (
        <ul className="offers">{list.map((p) => (
          <li key={p.id}>
            <img src={p.data} alt={p.title} />
            <div className="row between"><strong>{p.title}</strong><span className="chip">{p.status === "waiting" ? "ما رد" : p.status === "accepted" ? "اعتمده" : "رفضه"}</span></div>
            <small className="muted">الجولة {p.round}</small>
            {p.reason && <p>السبب: {p.reason}</p>}
          </li>
        ))}</ul>
      )}
      <label className="btn small" style={{ justifySelf: "start" }}>{list?.length ? "جهّز جولة جديدة" : "جهّز خيارات القالب (2 أو 3 صور)"}<input type="file" hidden multiple accept="image/*" onChange={(e) => { pick([...(e.target.files ?? [])]); e.target.value = ""; }} /></label>
      {!!picked.length && (
        <>
          <ul className="offers">{picked.map((p, i) => (
            <li key={i}><img src={p.data} alt="" /><label className="field">اسم الخيار<input maxLength={80} value={p.title} onChange={(e) => setPicked(picked.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} /></label></li>
          ))}</ul>
          <button className="btn primary small" style={{ justifySelf: "start" }} disabled={busy} onClick={send}>أرسل للعميل</button>
        </>
      )}
      {msg && <p role="status" className="muted">{msg}</p>}
    </div>
  );
}

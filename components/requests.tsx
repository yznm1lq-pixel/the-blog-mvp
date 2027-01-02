"use client";

// طلبات القوالب: العضو يرسلها، وصاحب المنصة يراها ويحدد حالتها
import { useCallback, useEffect, useState } from "react";
import { mediaData, saveImage } from "@/lib/media";
import { SPACES, type SpaceId } from "@/lib/spaces";
import { supabase } from "@/lib/supabase";

const STATUS = { new: "وصلنا", doing: "نشتغل عليه", done: "جاهز" } as const;
type Row = { id: string; slug: SpaceId; email: string; message: string; image?: string | null; status: keyof typeof STATUS; created_at: string };
const day = (s: string) => new Date(s).toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { day: "numeric", month: "long" });

export function RequestTemplate({ space }: { space: SpaceId }) {
  const [text, setText] = useState("");
  const [image, setImage] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<Row[]>([]);

  const refresh = useCallback(async () => {
    const { data: auth } = await supabase.auth.getSession();
    if (!auth.session) return;
    const { data } = await supabase.from("studio_requests").select("id,slug,email,message,status,created_at").eq("slug", space).eq("user_id", auth.session.user.id).order("created_at", { ascending: false }).limit(10);
    setMine((data as Row[] | null) ?? []);
  }, [space]);
  useEffect(() => { refresh(); }, [refresh]);

  async function attach(file?: File) {
    if (!file) return;
    try {
      const data = await mediaData(await saveImage(file));
      if (!data || data.length >= 5_000_000) return setMsg("الصورة كبيرة. ارفع صورة أصغر.");
      setImage(data); setMsg("");
    } catch {
      setMsg("تعذّرت قراءة الصورة.");
    }
  }
  async function send() {
    if (!text.trim()) return setMsg("اكتب وصف القالب أولاً.");
    setBusy(true);
    const { data: auth } = await supabase.auth.getSession();
    const { error } = await supabase.from("studio_requests").insert({ slug: space, message: text.trim(), image: image || null, email: auth.session?.user.email ?? "" });
    setBusy(false);
    if (error) return setMsg("ما وصل الطلب. جرّب مرة ثانية.");
    setText(""); setImage(""); setMsg("وصلنا طلبك.");
    refresh();
  }

  return (
    <div className="ask stack">
      <h3>اطلب قالب جديد</h3>
      <label className="field">وش تبي في القالب؟<textarea rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="المناسبة، الأسلوب، الألوان، والمقاس" /></label>
      <div className="row">
        <label className="btn small">{image ? "غيّر صورة الإلهام" : "أرفق صورة إلهام"}<input type="file" accept="image/*" hidden onChange={(e) => { attach(e.target.files?.[0]); e.target.value = ""; }} /></label>
        {image && <img src={image} alt="صورة الإلهام المرفقة" className="ask-thumb" />}
        <button className="btn primary small" disabled={busy} onClick={send}>أرسل الطلب</button>
        <span role="status">{msg}</span>
      </div>
      {!!mine.length && (
        <ul className="ask-list">
          {mine.map((r) => <li key={r.id}><span className="chip">{STATUS[r.status]}</span><span>{r.message}</span><span className="muted">{day(r.created_at)}</span></li>)}
        </ul>
      )}
    </div>
  );
}

/** صندوق الطلبات لصاحب المنصة */
export function Inbox() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    supabase.from("studio_requests").select("*").order("created_at", { ascending: false }).limit(50).then(({ data, error }) => {
      if (error) setMsg("تعذّر جلب الطلبات. أعد تحميل الصفحة.");
      else setRows(data as Row[]);
    });
  }, []);
  async function setStatus(id: string, status: Row["status"]) {
    const { error } = await supabase.from("studio_requests").update({ status }).eq("id", id);
    if (error) return setMsg("تعذّر تغيير الحالة.");
    setRows((list) => list!.map((r) => (r.id === id ? { ...r, status } : r)));
  }
  return (
    <section className="glass pad stack">
      <h2>طلبات القوالب</h2>
      <p role="status">{msg}</p>
      {rows && !rows.length && <p className="muted">ما وصل أي طلب بعد.</p>}
      <ul className="ask-list">
        {rows?.map((r) => (
          <li key={r.id}>
            <strong>{SPACES[r.slug].name}</strong>
            <span>{r.message}</span>
            {r.image && <a href={r.image} download="inspiration"><img src={r.image} alt="صورة الإلهام" className="ask-thumb" /></a>}
            <span className="muted"><bdi>{r.email}</bdi> {day(r.created_at)}</span>
            <select aria-label="حالة الطلب" value={r.status} style={{ width: "auto" }} onChange={(e) => setStatus(r.id, e.target.value as Row["status"])}>
              {Object.entries(STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </li>
        ))}
      </ul>
    </section>
  );
}

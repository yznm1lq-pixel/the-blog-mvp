"use client";

// طلبات القوالب: أسئلة محددة ومرفقات، والعضو يتابع حالتها، وصاحب المنصة يديرها من /admin
import { useCallback, useEffect, useState } from "react";
import { fontFamily } from "@/lib/identity";
import { mediaData, saveImage } from "@/lib/media";
import { ANSWER_LIMIT, answers, FILE_LIMIT, MAX_FILES, QUESTIONS, type Answers } from "@/lib/brief";
import { loadState } from "@/lib/rowad-state";
import type { SpaceId } from "@/lib/spaces";
import { supabase } from "@/lib/supabase";

export const STATUS = { new: "وصلنا", doing: "نشتغل عليه", done: "جاهز" } as const;
export type Row = { id: string; slug: SpaceId; email: string; message: string; image?: string | null; details?: Record<string, string> | null; status: keyof typeof STATUS; created_at: string };
export const day = (s: string) => new Date(s).toLocaleDateString("ar-SA-u-nu-latn-ca-gregory", { day: "numeric", month: "long" });

type Attached = { name: string; data: string };
const read = (file: File) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = () => rej(r.error); r.readAsDataURL(file); });

/** هوية الجهة المحفوظة تُرفق تلقائياً حتى لا نسأل عنها */
function identityLine(space: SpaceId) {
  const who = loadState(space).identity;
  const font = (f: string) => who.fonts?.find((x) => fontFamily(x.id) === f)?.name ?? f;
  const colors = who.colors ? Object.values(who.colors).join("، ") : "ألوان رواد";
  return `${who.name}. العناوين: ${font(who.font)}، النصوص: ${font(who.bodyFont ?? who.font)}. الألوان: ${colors}`;
}

export function RequestTemplate({ space, open = false }: { space: SpaceId; open?: boolean }) {
  const [text, setText] = useState("");
  const [guide, setGuide] = useState(false);
  const [picked, setPicked] = useState<Answers>({});
  const [files, setFiles] = useState<Attached[]>([]);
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

  async function attach(list: File[]) {
    let next = files, problem = "";
    for (const file of list) {
      if (next.length >= MAX_FILES) { problem = `أقصى عدد ${MAX_FILES} مرفقات.`; break; }
      try {
        // الصور تُصغّر، وباقي الملفات كما هي
        const data = file.type.startsWith("image/") ? await mediaData(await saveImage(file)) : file.size <= FILE_LIMIT ? await read(file) : undefined;
        if (!data || data.length >= 7_000_000) { problem = `«${file.name}» أكبر من 4 ميجا.`; continue; }
        next = [...next, { name: file.name.slice(-120), data }];
      } catch {
        problem = `ما قدرنا نقرأ «${file.name}».`;
      }
    }
    setFiles(next); setMsg(problem);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const filled = answers(picked);
    const idea = text.trim() || (files.length ? "بدون فكرة مكتوبة، شوف المحتوى المرفق." : Object.keys(filled).length ? "بدون فكرة مكتوبة، شوف الإجابات." : "");
    if (!idea) return setMsg("اكتب فكرتك، أو ارفع محتوى، أو جاوب على الأسئلة.");
    const details = { ...filled, "الهوية المحفوظة": identityLine(space) };
    if (JSON.stringify(details).length >= ANSWER_LIMIT) return setMsg("الإجابات طويلة. اختصرها شوي.");
    setBusy(true); setMsg("نرسل…");
    const { data: auth } = await supabase.auth.getSession();
    const { data: row, error } = await supabase.from("studio_requests").insert({ slug: space, message: idea, details, email: auth.session?.user.email ?? "" }).select("id").single();
    if (error) { setBusy(false); return setMsg(error.message.includes("request limit") ? "عندك طلبين مفتوحين، وهذا الحد. يتاح لك طلب جديد بعد ما يجهز واحد منها." : "ما وصل الطلب. جرّب مرة ثانية."); }
    const failed: string[] = [];
    for (const f of files) {
      const res = await supabase.from("studio_request_files").insert({ request_id: row.id, name: f.name, data: f.data });
      if (res.error) failed.push(f.name);
    }
    setBusy(false);
    setText(""); setPicked({}); setFiles([]); setGuide(false);
    setMsg(failed.length ? `وصل طلبك، لكن ما وصلت: ${failed.join("، ")}` : "وصلنا طلبك.");
    refresh();
  }

  const set = (key: string, value: string | string[]) => setPicked((p) => ({ ...p, [key]: value }));

  return (
    <div className="ask stack">
      <details open={open}>
        <summary className="btn primary">اطلب قالب جديد</summary>
        <form className="stack brief" onSubmit={send}>
          <p className="muted">ارفع محتواك واكتب فكرتك، ونرجع لك بخيارين أو ثلاثة تختار منها.</p>
          <div className="drop-files" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); attach([...e.dataTransfer.files]); }}>
            <b>ارفع محتواك</b>
            <span className="muted">المحتوى اللي بيدخل القالب، ومعه أي منشورات سابقة أو تصاميم تعجبك. اسحبها هنا أو اخترها. صور أو PDF أو ملفات تصميم، لين {MAX_FILES} ملفات، 4 ميجا للملف.</span>
            <label className="btn small primary">اختر ملفات<input type="file" multiple hidden accept="image/*,.pdf,.ai,.psd,.svg,.zip,.doc,.docx,.ppt,.pptx" onChange={(e) => { attach([...(e.target.files ?? [])]); e.target.value = ""; }} /></label>
            {files.length > 0 && (
              <ul>
                {files.map((f, i) => (
                  <li key={f.name + i}>
                    {f.data.startsWith("data:image/") ? <img src={f.data} alt="" /> : <span className="chip">{f.name.split(".").pop()}</span>}
                    <small>{f.name}</small>
                    <button type="button" className="btn small" aria-label={`أزل ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}>أزل</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <label className="field">وش فكرتك؟<textarea rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="مثال: قالب إعلان لقاء شهري، نستخدمه كل أول خميس" /></label>
          <button type="button" className="btn small" style={{ justifySelf: "start" }} aria-expanded={guide} onClick={() => setGuide(!guide)}>ما في بالك شي؟ جاوب على التالي</button>
          {guide && <>
          {QUESTIONS.map((q) => q.options ? (
            <fieldset key={q.key}>
              <legend>{q.label}</legend>
              <div className="row">
                {q.options.map((o) => {
                  const list = (picked[q.key] as string[] | undefined) ?? [];
                  return <button type="button" key={o} className={`btn small${list.includes(o) ? " primary" : ""}`} aria-pressed={list.includes(o)} onClick={() => set(q.key, list.includes(o) ? list.filter((x) => x !== o) : q.one ? [o] : [...list, o])}>{o}</button>;
                })}
              </div>
            </fieldset>
          ) : (
            <label key={q.key} className="field">{q.label}<textarea rows={q.rows ?? 2} maxLength={800} value={(picked[q.key] as string | undefined) ?? ""} onChange={(e) => set(q.key, e.target.value)} placeholder={q.hint} /></label>
          ))}
          </>}
          <button className="btn primary" style={{ justifySelf: "start" }} disabled={busy}>أرسل الطلب</button>
        </form>
      </details>
      <p role="status">{msg}</p>
      {!!mine.length && (
        <ul className="ask-list">
          {mine.map((r) => <li key={r.id}><span className="chip">{STATUS[r.status]}</span><span>{r.message}</span><span className="muted">{day(r.created_at)}</span></li>)}
        </ul>
      )}
    </div>
  );
}

/** مرفقات طلب في لوحة الإدارة، تُجلب عند الطلب فقط */
export function RequestFiles({ id }: { id: string }) {
  const [files, setFiles] = useState<Attached[] | null>(null);
  const [msg, setMsg] = useState("");
  async function load() {
    const { data, error } = await supabase.from("studio_request_files").select("name,data").eq("request_id", id).order("id");
    if (error) return setMsg("تعذّر جلب المرفقات.");
    setFiles(data); setMsg(data.length ? "" : "ما فيه مرفقات.");
  }
  return (
    <div className="stack">
      {!files && <button className="btn small" onClick={load}>اعرض المرفقات</button>}
      <div className="row">
        {files?.map((f, i) => f.data.startsWith("data:") && (
          <a key={i} className="btn small" href={f.data} download={f.name}>{f.data.startsWith("data:image/") && <img src={f.data} alt="" className="ask-thumb" />}{f.name}</a>
        ))}
      </div>
      {msg && <p className="muted">{msg}</p>}
    </div>
  );
}

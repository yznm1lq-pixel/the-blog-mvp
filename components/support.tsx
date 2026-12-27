"use client";

import { usePathname } from "next/navigation";
import { useRef, useState } from "react";

const PAGES: Record<string, string> = {
  "/": "الصفحة الرئيسية", "/start": "البداية", "/dashboard": "النبض", "/live": "مباشر", "/board": "المسار", "/write": "المحبرة", "/slides": "مصمم الشرائح",
  "/nashrat": "النشرات", "/team": "الفزعة", "/office": "المكتب", "/reports": "التقارير", "/brand": "هويتنا", "/plans": "الباقات", "/account": "الحساب والفريق",
};
export const pageName = (path: string) => PAGES[path] ?? (path.startsWith("/nashrat/") ? "نشرة" : path);

const KINDS = ["واجهتني مشكلة", "أحتاج مساعدة", "عندي اقتراح"];

export function Support({ user = "زائر", plan = "" }: { user?: string; plan?: string }) {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState(KINDS[0]);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"" | "sending" | "delivered" | "failed">("");

  const summary = () => `${kind}\nالصفحة: ${pageName(path)} (${path})\nالمستخدم: ${user}\n\n${message}`;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setState("sending");
    const report = { kind, message, page: `${pageName(path)} (${path})`, user, plan, screen: `${innerWidth}x${innerHeight}` };
    try {
      const saved = JSON.parse(localStorage.getItem("almodawana:support") ?? "[]");
      localStorage.setItem("almodawana:support", JSON.stringify([{ ...report, at: new Date().toISOString() }, ...saved].slice(0, 30)));
    } catch {}
    try {
      const r = await fetch("/api/support", { method: "POST", body: JSON.stringify(report) });
      if (!r.ok) throw new Error();
      setState("delivered");
    } catch {
      setState("failed");
    }
  }

  return (
    <>
      <button className="support-btn" onClick={() => { setState(""); dialog.current?.showModal(); }}>الدعم</button>
      <dialog ref={dialog} aria-label="الدعم">
        <form className="stack" onSubmit={send}>
          <div className="row between"><div><h2>وش تحتاج؟</h2><p className="chip">أنت في: {pageName(path)}</p></div><button type="button" className="btn small" onClick={() => dialog.current?.close()}>إغلاق</button></div>
          <div className="row">{KINDS.map((k) => <button type="button" key={k} className={`btn small${kind === k ? " primary" : ""}`} aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}</div>
          <label className="field">اكتبها بكلامك<textarea rows={5} required maxLength={2000} value={message} onChange={(e) => { setMessage(e.target.value); setState(""); }} /></label>
          <p className="muted">نرفق معها اسم الصفحة واسمك.</p>
          <button className="btn primary" disabled={state === "sending" || state === "delivered"}>{state === "sending" ? "نرسل…" : "أرسل البلاغ"}</button>
          {state === "delivered" && <p role="status">وصل بلاغك للفريق.</p>}
          {state === "failed" && (
            <div className="notice stack" role="status">
              <span>تعذّر الإرسال. حفظناه في متصفحك، وتقدر ترسله:</span>
              <div className="row">
                <a className="btn small" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(summary())}`}>واتساب</a>
                <a className="btn small" href={`mailto:?subject=${encodeURIComponent("دعم المدونة")}&body=${encodeURIComponent(summary())}`}>البريد</a>
              </div>
            </div>
          )}
        </form>
      </dialog>
    </>
  );
}

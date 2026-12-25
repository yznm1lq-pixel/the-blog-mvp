"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AGENT_COLORS } from "@/components/office-scene";
import { caption, draftOutline, editReview, proofread } from "@/lib/agents";
import { toContent } from "@/lib/slides";
import { useStore } from "@/lib/store";
import { PLANS, type AgentKey } from "@/lib/types";

type Result = { agent: AgentKey; itemId: string; source: string; notes: string[]; text: string };

const ACTION: Record<AgentKey, string> = {
  writer: "ابنِ هيكل المسودة", editor: "راجع البناء", proofreader: "دقّق النص",
  designer: "جهّز الشرائح", publisher: "جهّز نص المنشور",
};

export default function Team() {
  const { items, members, plan, brand, updateItem, note } = useStore();
  const allowed = PLANS.find((p) => p.id === plan)!.agents;
  const agents = members.filter((m) => m.agent);
  const [key, setKey] = useState<AgentKey>("proofreader");
  const [itemId, setItemId] = useState(() => items.find((i) => i.stage === "editing")?.id ?? items[0]?.id ?? "");
  const [result, setResult] = useState<Result | null>(null);
  const [done, setDone] = useState("");

  useEffect(() => {
    const a = new URLSearchParams(location.search).get("agent") as AgentKey | null;
    if (a && a in ACTION) setKey(a);
  }, []);

  const item = items.find((i) => i.id === itemId);
  const agent = agents.find((a) => a.agent === key)!;
  const locked = !allowed.includes(key);
  // النتيجة تخص الوكيل والمادة والنص الذي فُحص فقط
  const fresh = result && item && result.agent === key && result.itemId === item.id && result.source === item.body ? result : null;

  function run() {
    if (!item || locked) return;
    let notes: string[] = [], text = "";
    if (key === "writer") {
      text = draftOutline(item.title, item.notes);
      notes = ["هيكل من العنوان والملاحظات. املأ ما بين الأقواس."];
    } else if (key === "editor" || key === "proofreader") {
      if (!item.body.trim()) notes = ["المادة بلا نص. اكتبها أولاً أو اطلب من الكاتب هيكلاً."];
      else ({ notes, text } = key === "editor" ? editReview(item.body) : proofread(item.body));
    } else if (key === "designer") {
      const n = toContent(item.title, item.body, brand.name).length;
      notes = [`النص يكفي ${n} شرائح بهوية ${brand.name}.`];
    } else {
      text = caption(item.title, item.body, brand.field);
      notes = [item.stage === "approved" ? "المادة معتمدة. انسخ النص وانشره ثم سجّلها منشورة." : "المادة لم تُعتمد بعد."];
    }
    setDone("");
    setResult({ agent: key, itemId: item.id, source: item.body, notes, text });
    note(agent.name, `${ACTION[key]}: «${item.title}»`);
  }

  function apply(message: string, patch: Parameters<typeof updateItem>[1]) {
    updateItem(item!.id, patch);
    setResult(null);
    setDone(message);
  }

  return (
    <>
      <div className="pagehead"><h1>فزعة الفريق</h1><Link className="btn" href="/office">شاهدهم في المكتب</Link></div>
      <p className="notice">في هذه النسخة يعمل الوكلاء بقواعد محددة داخل متصفحك، ولم يُربط بهم نموذج ذكاء اصطناعي بعد.</p>
      <div className="agents">
        {agents.map((a) => (
          <button key={a.id} className="glass agent" aria-pressed={key === a.agent} style={{ "--c": AGENT_COLORS[a.agent!] } as React.CSSProperties} onClick={() => { setKey(a.agent!); setDone(""); }}>
            <span className="bot" aria-hidden="true"><i /><i /></span>
            <h3>{a.name}</h3>
            <span className="muted">{allowed.includes(a.agent!) ? a.role : "في باقة الفريق"}</span>
          </button>
        ))}
      </div>
      <section className="glass pad stack">
        <div className="row">
          <select aria-label="المادة" style={{ maxWidth: 340 }} value={itemId} onChange={(e) => { setItemId(e.target.value); setDone(""); }}>
            {items.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
          </select>
          <button className="btn primary" onClick={run} disabled={locked || !item}>{ACTION[key]}</button>
        </div>
        {locked && <p className="notice">{agent.name} غير متاح في باقتك الحالية.</p>}
        {done && <p role="status">{done}</p>}
        {fresh && (
          <div className="stack" role="status">
            <ul>{fresh.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            {fresh.text && <div className="output">{fresh.text}</div>}
            <div className="row">
              {key === "writer" && <button className="btn primary" onClick={() => apply("أُضيف الهيكل إلى المادة.", { body: item!.body.trim() ? `${item!.body}\n\n${fresh.text}` : fresh.text, stage: item!.stage === "idea" || item!.stage === "research" ? "writing" : item!.stage })}>أضفه إلى المادة</button>}
              {(key === "editor" || key === "proofreader") && fresh.text && fresh.text !== item!.body && <button className="btn primary" onClick={() => apply("طُبّقت التعديلات على النص.", { body: fresh.text })}>طبّق التعديلات</button>}
              {key === "designer" && <Link className="btn primary" href={`/write?item=${item!.id}&tab=carousel`} onClick={() => item!.stage !== "published" && item!.stage !== "approved" && updateItem(item!.id, { stage: "design" })}>افتح الشرائح</Link>}
              {key === "publisher" && <button className="btn" onClick={() => navigator.clipboard.writeText(fresh.text).then(() => setDone("نُسخ النص."), () => setDone("تعذّر النسخ. حدد النص وانسخه يدوياً."))}>انسخ النص</button>}
              {key === "publisher" && item!.stage === "approved" && <button className="btn primary" onClick={() => apply("سُجّلت المادة منشورة.", { stage: "published" })}>سجّلها منشورة</button>}
              <Link className="btn" href={`/write?item=${item!.id}`}>افتح المادة</Link>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

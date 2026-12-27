"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Riisha } from "@/components/riisha";
import { AGENT_COLORS } from "@/components/office-scene";
import { canPublish } from "@/lib/cloud";
import { publish } from "@/lib/publish";
import { AGENTS, caption, claims, draft, ideas, proofread } from "@/lib/agents";
import { toContent } from "@/lib/slides";
import { useStore } from "@/lib/store";
import { PLANS, type AgentKey } from "@/lib/types";

type Result = { agent: AgentKey; itemId: string; source: string; notes: string[]; text: string; list: string[] };

export default function Team() {
  const { items, plan, brand, cloud, addItem, updateItem, note } = useStore();
  const allowed = PLANS.find((p) => p.id === plan)!.agents;
  const [key, setKey] = useState<AgentKey>("ideator");
  const [itemId, setItemId] = useState(() => items.find((i) => i.stage === "editing")?.id ?? items[0]?.id ?? "");
  const [result, setResult] = useState<Result | null>(null);
  const [done, setDone] = useState("");
  const [published, setPublished] = useState("");
  const [when, setWhen] = useState("");

  useEffect(() => {
    const a = new URLSearchParams(location.search).get("agent") as AgentKey | null;
    if (a && a in AGENTS) setKey(a);
  }, []);

  const item = items.find((i) => i.id === itemId);
  const agent = AGENTS[key];
  const locked = !allowed.includes(key);
  const needsItem = key !== "ideator";
  // النتيجة تخص الوكيل والمادة والنص الذي فُحص فقط
  const fresh = result && result.agent === key && (!needsItem || (item && result.itemId === item.id && result.source === item.body)) ? result : null;
  const known = [brand.about && "عن الجهة", brand.audience && "الجمهور", brand.tone.length && "النبرة", brand.avoid && "الممنوعات", brand.logo && "الشعار"].filter(Boolean);

  function run() {
    if (locked || (needsItem && !item)) return;
    let notes: string[] = [], text = "", list: string[] = [];
    if (key === "ideator") {
      list = ideas(brand, items.map((i) => i.title));
      notes = [list.length ? `أفكار من مجالكم «${brand.field}»${brand.audience ? " وجمهوركم" : ""}.` : "كل الأفكار المقترحة موجودة في المسار."];
    } else if (key === "researcher") {
      list = claims(item!.body);
      notes = [list.length ? "هذه الجمل تحتاج مصدراً قبل النشر:" : "لم أجد أرقاماً أو ادعاءات عامة في النص."];
    } else if (key === "writer") {
      text = draft(item!.title, item!.notes, brand);
      notes = ["املأ ما بين الأقواس."];
    } else if (key === "linguist") {
      if (!item!.body.trim()) notes = ["المادة بلا نص. اكتبها أولاً."];
      else ({ notes, text } = proofread(item!.body, brand.avoid));
    } else if (key === "designer") {
      notes = [`النص يكفي ${toContent(item!.title, item!.body, brand.name).length} شرائح بهوية ${brand.name}.`];
    } else {
      const ready = item!.stage === "approved" || item!.stage === "published";
      if (ready) text = caption(item!.title, item!.body, brand.field);
      notes = [ready ? "النشرات: أنشرها أو أجدولها بصفحة عامة. الشبكات: أفتح محررها والنص جاهز، وتضغط أنت «نشر»." : "لا أنشر قبل الاعتماد. انقل المادة إلى «معتمد» أولاً."];
    }
    setDone("");
    setResult({ agent: key, itemId: item?.id ?? "", source: item?.body ?? "", notes, text, list });
    note(agent.name, needsItem ? `${agent.action}: «${item!.title}»` : agent.action);
  }

  function apply(message: string, patch: Parameters<typeof updateItem>[1]) {
    updateItem(item!.id, patch);
    setResult(null);
    setDone(message);
  }

  async function toNashrat(at?: string) {
    if (!cloud || !item) return;
    if (at && !(Date.parse(at) > Date.now())) return setDone("اختر وقتاً في المستقبل.");
    const iso = at ? new Date(at).toISOString() : undefined;
    setDone("ننشر…");
    try {
      const { id, listed } = await publish(cloud, item, brand, iso);
      updateItem(item.id, iso ? { scheduledAt: iso, due: at!.slice(0, 10) } : { stage: "published", scheduledAt: "" });
      note(agent.name, `${iso ? "جدول" : "نشر"} «${item.title}»`);
      setPublished(`/nashrat/${id}`);
      setDone(iso ? `جُدولت للنشر في ${new Date(iso).toLocaleString("ar-SA-u-ca-gregory", { dateStyle: "medium", timeStyle: "short" })}.` : listed ? "نُشرت المادة." : "نُشرت المادة ولها رابط مباشر. تظهر في صفحة النشرات العامة بعد اعتماد مساحتكم.");
    } catch {
      setDone("تعذّر النشر. تأكد من صلاحيتك وحاول مرة ثانية.");
    }
  }

  const copy = (t: string) => navigator.clipboard.writeText(t).then(() => setDone("نُسخ النص."), () => setDone("تعذّر النسخ. حدد النص وانسخه يدوياً."));
  const share = encodeURIComponent(fresh?.text ?? "");

  return (
    <>
      <div className="pagehead"><h1>الفزعة</h1><Link className="btn" href="/office">شاهدهم في المكتب</Link></div>
      <p className="notice">كل وكيل له مهمة واحدة. في هذه النسخة يشتغلون بقواعد داخل متصفحك، ولم يُربط بهم نموذج ذكاء اصطناعي بعد.</p>
      <div className="agents">
        {(Object.keys(AGENTS) as AgentKey[]).map((k) => (
          <button key={k} className="glass agent" aria-pressed={key === k} style={{ "--c": AGENT_COLORS[k] } as React.CSSProperties} onClick={() => { setKey(k); setDone(""); setPublished(""); }}>
            <span className="bot" aria-hidden="true"><i /><i /></span>
            <h3>{AGENTS[k].name}</h3>
            <span className="muted">{allowed.includes(k) ? AGENTS[k].title : "في باقة الفريق"}</span>
          </button>
        ))}
      </div>
      <section className="glass pad stack">
        <div className="limits">
          <div><h3>{agent.name} يقدر</h3><ul>{agent.can.map((c) => <li key={c}>{c}</li>)}</ul></div>
          <div><h3>وما يقدر</h3><ul>{agent.cannot.map((c) => <li key={c}>{c}</li>)}</ul></div>
          <div><h3>يعرف عنكم</h3><p className="muted">{known.length ? known.join("، ") : "الاسم والمجال فقط."} <Link href="/brand"><u>أكمل الهوية</u></Link></p></div>
        </div>
        <div className="row">
          {needsItem && (
            <select aria-label="المادة" style={{ maxWidth: 340 }} value={itemId} onChange={(e) => { setItemId(e.target.value); setDone(""); setPublished(""); }}>
              {items.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
            </select>
          )}
          <button className="btn primary" onClick={run} disabled={locked || (needsItem && !item)}>{agent.action}</button>
        </div>
        {key === "designer" && !locked && item && <Riisha item={item} />}
        {locked && <p className="notice">{agent.name} غير متاح في باقتك الحالية. <Link href="/plans"><u>شوف الباقات</u></Link></p>}
        {done && <p role="status">{done} {published && <Link href={published}><u>افتح الصفحة العامة</u></Link>}</p>}
        {fresh && (
          <div className="stack" role="status">
            <ul>{fresh.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            {!!fresh.list.length && (
              <ul className="list">
                {fresh.list.map((t) => (
                  <li key={t}>
                    <span>{t}</span>
                    {key === "ideator"
                      ? <button className="btn small" onClick={() => { addItem({ title: t }); setResult({ ...fresh, list: fresh.list.filter((x) => x !== t) }); setDone("أُضيفت الفكرة إلى المسار."); }}>أضفها</button>
                      : <a className="btn small" target="_blank" rel="noreferrer" href={`https://www.google.com/search?q=${encodeURIComponent(t)}`}>ابحث عنها</a>}
                  </li>
                ))}
              </ul>
            )}
            {fresh.text && <div className="output">{fresh.text}</div>}
            {key !== "ideator" && item && (
              <div className="row">
                {key === "writer" && <button className="btn primary" onClick={() => apply("أُضيفت المسودة إلى المادة.", { body: item.body.trim() ? `${item.body}\n\n${fresh.text}` : fresh.text, stage: item.stage === "idea" || item.stage === "research" ? "writing" : item.stage })}>أضفها إلى المادة</button>}
                {key === "linguist" && fresh.text && fresh.text !== item.body && <button className="btn primary" onClick={() => apply("طُبّقت التصحيحات.", { body: fresh.text })}>طبّق التصحيحات</button>}
                {key === "designer" && <Link className="btn primary" href={`/slides?item=${item.id}`} onClick={() => item.stage !== "published" && item.stage !== "approved" && updateItem(item.id, { stage: "design" })}>صمّم الشرائح</Link>}
                {key === "publisher" && fresh.text && (
                  <>
                    {!cloud ? <Link className="btn primary" href="/account">سجّل دخولك لتنشر</Link>
                      : canPublish(cloud.role) ? <button className="btn primary" onClick={() => toNashrat()}>{item.stage === "published" ? "حدّثها في النشرات" : "انشرها في النشرات"}</button>
                      : <span className="muted">النشر للمدير والمحرر.</span>}
                    {cloud && canPublish(cloud.role) && item.stage === "approved" && (
                      <span className="row">
                        <input type="datetime-local" aria-label="موعد النشر المجدول" style={{ width: 220 }} value={when} onChange={(e) => setWhen(e.target.value)} />
                        <button className="btn" disabled={!when} onClick={() => toNashrat(when)}>جدولها</button>
                      </span>
                    )}
                    <a className="btn" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${share}`}>إكس</a>
                    <a className="btn" target="_blank" rel="noreferrer" href={`https://www.linkedin.com/feed/?shareActive=true&text=${share}`}>لينكدإن</a>
                    <a className="btn" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${share}`}>واتساب</a>
                    <a className="btn" href={`mailto:?subject=${encodeURIComponent(item.title)}&body=${encodeURIComponent(item.body.replace(/!\[[^\]]*\]\([^)]*\)/g, ""))}`}>البريد</a>
                    <button className="btn" onClick={() => copy(fresh.text)}>انسخ النص</button>
                    {item.stage === "approved" && <button className="btn primary" onClick={() => apply("سُجّلت المادة منشورة.", { stage: "published" })}>سجّلها منشورة</button>}
                  </>
                )}
                <Link className="btn" href={`/write?item=${item.id}`}>افتح المادة</Link>
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}

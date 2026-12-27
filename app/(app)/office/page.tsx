"use client";

import Link from "next/link";
import { useState } from "react";
import { OfficeScene } from "@/components/office-scene";
import { uid, useStore } from "@/lib/store";
import { DEPTS, PLANS, type Dept, type Member } from "@/lib/types";

export default function Office() {
  const { members, items, plan, set, note, cloud } = useStore();
  const current = PLANS.find((p) => p.id === plan)!;
  // وكلاء خارج الباقة لا يظهرون في المكتب
  const visible = members.filter((m) => !m.agent || current.agents.includes(m.agent));
  const [sel, setSel] = useState("me");
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [dept, setDept] = useState<Dept>("editorial");
  const m = visible.find((x) => x.id === sel);
  const humans = members.filter((x) => x.kind === "human").length;
  const full = humans >= current.seats;
  const work = m ? items.filter((i) => i.assignee === m.id && i.stage !== "published") : [];

  const patch = (id: string, p: Partial<Member>) => set((s) => ({ ...s, members: s.members.map((x) => (x.id === id ? { ...x, ...p } : x)) }));

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || full) return;
    const id = uid();
    set((s) => ({ ...s, members: [...s.members, { id, name: name.trim(), role: role.trim() || "عضو", kind: "human", dept, present: false }] }));
    note("أنت", `أضفت ${name.trim()} إلى الفريق`);
    setSel(id); setName(""); setRole("");
  }

  return (
    <>
      <div className="pagehead">
        <h1>المكتب</h1>
        <span className="muted">{visible.filter((x) => x.present).length} على مكاتبهم من {visible.length}</span>
      </div>
      <section className="glass pad">
        <OfficeScene members={visible} selected={sel} onSelect={setSel} />
        <p className="muted">اضغط على أي مكتب لتعرف صاحبه. {cloud ? "الحاضر هو من فتح المنصة في الدقيقتين الأخيرة." : "الحضور في التجربة تحدده أنت يدوياً."}</p>
      </section>
      <div className="two">
        <section className="glass pad stack" aria-live="polite">
          {m ? (
            <>
              <div className="row between">
                <div className="row">
                  {m.photo && <span className="avatar"><img src={m.photo} alt="" /></span>}
                  <div><h2>{m.name}</h2><p className="muted">{[m.role, m.unit, m.kind === "agent" ? "وكيل" : ""].filter(Boolean).join("، ")}</p></div>
                </div>
                {!cloud && m.id !== "me" && <button className="btn" onClick={() => patch(m.id, { present: !m.present })}>{m.present ? "سجّل انصرافه" : "سجّل حضوره"}</button>}
              </div>
              {m.bio && <p>{m.bio}</p>}
              <ul className="list">
                {work.map((i) => <li key={i.id}><Link href={`/write?item=${i.id}`}>{i.title}</Link></li>)}
                {!work.length && <li className="muted">لا توجد مواد مسندة إليه.</li>}
              </ul>
              <div className="row">
                {m.kind === "agent" && <Link className="btn primary" href={`/team?agent=${m.agent}`}>اطلب فزعته</Link>}
                {!cloud && m.kind === "human" && (
                  <label className="field">المسمى<input maxLength={60} value={m.role} onChange={(e) => patch(m.id, { role: e.target.value })} /></label>
                )}
                {!cloud && m.kind === "human" && m.id !== "me" && (
                  <button className="btn small danger" onClick={() => {
                    if (!confirm(`إزالة ${m.name} من الفريق؟ تنتقل مواده إليك.`)) return;
                    set((s) => ({ ...s, members: s.members.filter((x) => x.id !== m.id), items: s.items.map((i) => (i.assignee === m.id ? { ...i, assignee: "me" } : i)) }));
                    setSel("me");
                  }}>إزالة من الفريق</button>
                )}
              </div>
            </>
          ) : <p>اختر مكتباً.</p>}
        </section>
        {cloud ? (
          <section className="glass pad stack">
            <h2>الفريق</h2>
            <p className="muted">من يفتح المنصة الآن يظهر على مكتبه. الدعوة والأدوار من صفحة الحساب والفريق.</p>
            <Link className="btn primary" href="/account">ادعُ عضواً</Link>
          </section>
        ) : <form className="glass pad stack" onSubmit={add}>
          <h2>أضف عضواً</h2>
          <label className="field">الاسم<input required maxLength={30} value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field">الدور<input maxLength={40} value={role} onChange={(e) => setRole(e.target.value)} /></label>
          <label className="field">المكتب<select value={dept} onChange={(e) => setDept(e.target.value as Dept)}>{DEPTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
          <button className="btn primary" disabled={full}>أضف للمكتب</button>
          {full && <p className="notice">باقة {current.name} تسمح بـ{current.seats === 1 ? "عضو واحد" : `${current.seats} أعضاء`}. غيّر الباقة من القائمة الجانبية.</p>}
        </form>}
      </div>
    </>
  );
}

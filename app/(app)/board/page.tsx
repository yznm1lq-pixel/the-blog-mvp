"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { STAGES, type Item, type Stage } from "@/lib/types";

const CHANNELS = ["النشرة البريدية", "لينكدإن", "إكس", "إنستغرام", "المدونة"];

export default function Board() {
  const { items, members, addItem, updateItem, removeItem, note } = useStore();
  const [view, setView] = useState<"board" | "table">("board");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState("");
  const [over, setOver] = useState<Stage | "">("");
  const [tab, setTab] = useState<Stage>("writing");
  const dialog = useRef<HTMLDialogElement>(null);
  const opened = items.find((i) => i.id === openId);

  useEffect(() => {
    if (opened) { if (!dialog.current?.open) dialog.current?.showModal(); }
    else dialog.current?.close();
  }, [opened]);

  const created = useRef(false);
  useEffect(() => {
    if (created.current || !new URLSearchParams(location.search).has("new")) return;
    created.current = true;
    history.replaceState(null, "", "/board");
    setOpenId(addItem({}));
  }, [addItem]);

  const shown = items.filter((i) => `${i.title} ${i.notes}`.includes(q.trim()));
  const name = (id: string) => members.find((m) => m.id === id)?.name ?? "بدون مسؤول";

  function move(id: string, stage: Stage) {
    const item = items.find((i) => i.id === id);
    if (!item || item.stage === stage) return;
    updateItem(id, { stage });
    note("أنت", `نقلت «${item.title}» إلى ${STAGES.find((s) => s.id === stage)?.label}`);
  }

  function exportCsv() {
    // البادئة ' تمنع Excel من تنفيذ الخلايا كمعادلات
    const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`;
    const rows = [["العنوان", "المرحلة", "المسؤول", "القناة", "بدء العمل", "النشر المتوقع", "الملاحظات"],
      ...items.map((i) => [i.title, STAGES.find((s) => s.id === i.stage)!.label, name(i.assignee), i.channel, i.startedAt, i.due, i.notes])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    a.download = "content-plan.csv";
    a.click();
  }

  const stageSelect = (i: Item) => (
    <select aria-label={`مرحلة ${i.title}`} value={i.stage} onChange={(e) => move(i.id, e.target.value as Stage)}>
      {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
    </select>
  );
  const ownerSelect = (i: Item) => (
    <select aria-label={`مسؤول ${i.title}`} value={i.assignee} onChange={(e) => updateItem(i.id, { assignee: e.target.value })}>
      {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
    </select>
  );

  return (
    <>
      <div className="pagehead">
        <h1>متابعة المحتوى</h1>
        <div className="row">
          <input style={{ width: 180 }} type="search" aria-label="بحث" placeholder="ابحث بعنوان أو ملاحظة" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="seg">
            <button aria-pressed={view === "board"} onClick={() => setView("board")}>لوحة</button>
            <button aria-pressed={view === "table"} onClick={() => setView("table")}>جدول</button>
          </div>
          <button className="btn" onClick={exportCsv}>تصدير لإكسل</button>
          <button className="btn primary" onClick={() => setOpenId(addItem({}))}>أضف فكرة</button>
        </div>
      </div>

      {view === "board" ? (
        <>
        <div className="stagetabs">
          {STAGES.map((s) => (
            <button key={s.id} aria-pressed={tab === s.id} style={{ "--c": s.color } as React.CSSProperties} onClick={() => setTab(s.id)}>
              {s.label}<b>{shown.filter((i) => i.stage === s.id).length}</b>
            </button>
          ))}
        </div>
        <div className="kanban">
          {STAGES.map((s) => {
            const list = shown.filter((i) => i.stage === s.id);
            return (
              <section key={s.id} className={`col${over === s.id ? " over" : ""}${tab === s.id ? " current" : ""}`} style={{ "--c": s.color } as React.CSSProperties}
                onDragOver={(e) => { e.preventDefault(); setOver(s.id); }}
                onDragLeave={() => setOver("")}
                onDrop={(e) => { e.preventDefault(); setOver(""); move(e.dataTransfer.getData("text/plain"), s.id); }}>
                <header><span className="dot" /><h3>{s.label}</h3><span>{list.length}</span></header>
                {list.map((i) => (
                  <article key={i.id} className="card" draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", i.id)}>
                    <button className="title" onClick={() => setOpenId(i.id)}>{i.title}</button>
                    <span className="muted">{name(i.assignee)}، {i.channel}</span>
                    {i.notes && <span className="muted">{i.notes}</span>}
                    {(i.startedAt || i.due) && (
                      <span className="dates">
                        {i.startedAt && <span>بدأ <bdi>{i.startedAt.slice(5)}</bdi></span>}
                        {i.due && <span>النشر <bdi>{i.due.slice(5)}</bdi></span>}
                      </span>
                    )}
                    {stageSelect(i)}
                    {STAGES[STAGES.findIndex((x) => x.id === s.id) + 1] && (
                      <button className="btn small advance" onClick={() => move(i.id, STAGES[STAGES.findIndex((x) => x.id === s.id) + 1].id)}>
                        انقلها إلى {STAGES[STAGES.findIndex((x) => x.id === s.id) + 1].label}
                      </button>
                    )}
                  </article>
                ))}
                {!list.length && <p className="muted">اسحب بطاقة إلى هنا.</p>}
              </section>
            );
          })}
        </div>
        </>
      ) : (
        <div className="glass pad tablewrap">
          <table>
            <thead><tr><th>العنوان</th><th>المرحلة</th><th>المسؤول</th><th>بدء العمل</th><th>النشر المتوقع</th><th>الملاحظات</th><th><span className="sr">فتح</span></th></tr></thead>
            <tbody>
              {shown.map((i) => (
                <tr key={i.id}>
                  <td style={{ width: "28%" }}><input aria-label="العنوان" value={i.title} onChange={(e) => updateItem(i.id, { title: e.target.value })} /></td>
                  <td>{stageSelect(i)}</td>
                  <td>{ownerSelect(i)}</td>
                  <td><input aria-label="بدء العمل" type="date" value={i.startedAt} onChange={(e) => updateItem(i.id, { startedAt: e.target.value })} /></td>
                  <td><input aria-label="النشر المتوقع" type="date" value={i.due} onChange={(e) => updateItem(i.id, { due: e.target.value })} /></td>
                  <td style={{ width: "28%" }}><input aria-label="الملاحظات" value={i.notes} onChange={(e) => updateItem(i.id, { notes: e.target.value })} /></td>
                  <td><button className="btn small" onClick={() => setOpenId(i.id)}>فتح</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <dialog ref={dialog} onClose={() => setOpenId("")} aria-label="تفاصيل المادة">
        {opened && (
          <div className="fields">
            <label className="field wide">العنوان<input value={opened.title} onChange={(e) => updateItem(opened.id, { title: e.target.value })} /></label>
            <label className="field">المرحلة{stageSelect(opened)}</label>
            <label className="field">المسؤول{ownerSelect(opened)}</label>
            <label className="field">القناة
              <select value={opened.channel} onChange={(e) => updateItem(opened.id, { channel: e.target.value })}>{CHANNELS.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
            <label className="field">تاريخ بدء العمل<input type="date" value={opened.startedAt} onChange={(e) => updateItem(opened.id, { startedAt: e.target.value })} /></label>
            <label className="field">موعد النشر المتوقع<input type="date" value={opened.due} onChange={(e) => updateItem(opened.id, { due: e.target.value })} /></label>
            <label className="field wide">ملاحظات<textarea rows={4} value={opened.notes} onChange={(e) => updateItem(opened.id, { notes: e.target.value })} /></label>
            <div className="row between wide">
              <div className="row">
                <Link className="btn primary" href={`/write?item=${opened.id}`}>افتح في الكتابة</Link>
                <button className="btn" onClick={() => setOpenId("")}>تم</button>
              </div>
              <button className="btn danger" onClick={() => { if (confirm("حذف المادة نهائياً؟")) { setOpenId(""); removeItem(opened.id); } }}>حذف</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

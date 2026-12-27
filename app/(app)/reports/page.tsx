"use client";

import { useState } from "react";
import { METRICS, valueOf } from "@/lib/live";
import { buildReport } from "@/lib/report";
import { useStore } from "@/lib/store";
import { STAGES } from "@/lib/types";
import { download, workbook } from "@/lib/xlsx";

const ymd = (back: number) => new Date(Date.now() - back * 86_400_000).toLocaleDateString("en-CA");
const RANGES: [string, number][] = [["آخر 7 أيام", 6], ["آخر 30 يوماً", 29], ["آخر 90 يوماً", 89], ["سنة", 364]];

export default function Reports() {
  const { items, members, live, cloud, brand } = useStore();
  const [from, setFrom] = useState(() => ymd(29));
  const [to, setTo] = useState(() => ymd(0));
  const [msg, setMsg] = useState("");

  if (cloud && cloud.role !== "manager") return <><div className="pagehead"><h1>التقارير</h1></div><p className="glass pad">التقارير للمدير فقط.</p></>;

  const r = buildReport(items, members, STAGES.map((s) => s.id), from, to, ymd(0));
  const stage = (id: string) => STAGES.find((s) => s.id === id)!.label;
  const owner = (id: string) => members.find((m) => m.id === id)?.name ?? "";
  const readings = (live?.readings ?? []).filter((x) => x.date >= from && x.date <= to).sort((a, b) => a.date.localeCompare(b.date));
  const account = (id: string) => live?.accounts.find((a) => a.id === id);

  async function excel() {
    setMsg("نجهّز الملف…");
    try {
      const file = await workbook([
        { name: "الملخص", rows: [["تقرير", brand.name], ["من", from], ["إلى", to], [], ...r.summary] },
        { name: "الفريق", rows: [["الاسم", "المسمى", "جديدة", "منشورة", "تحت العمل", "متأخرة"], ...r.members.map((m) => [m.name, m.role, m.created, m.published, m.open, m.late])] },
        { name: "المواد", rows: [["العنوان", "المرحلة", "القناة", "المسؤول", "بدأ", "الموعد", "نُشر"], ...r.rows.map((i) => [i.title, stage(i.stage), i.channel, owner(i.assignee), i.startedAt, i.due, i.publishedAt.slice(0, 10)])] },
        { name: "مباشر", rows: [["التاريخ", "المنصة", "الحساب", ...METRICS.map(([, l]) => l)], ...readings.map((x) => [x.date, account(x.account)?.platform ?? "", account(x.account)?.handle ?? "", ...METRICS.map(([k]) => valueOf(x, k))])] },
      ]);
      download(file, `report-${from}-${to}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      setMsg("نزل الملف على جهازك.");
    } catch {
      setMsg("تعذّر التصدير. جرّب مرة ثانية.");
    }
  }

  const max = Math.max(1, ...r.stages.map(([, n]) => n));
  return (
    <>
      <div className="pagehead"><h1>التقارير</h1><button className="btn primary" onClick={excel}>نزّل Excel</button></div>
      <p role="status" className="muted">{msg}</p>
      <section className="glass pad row">
        {RANGES.map(([label, back]) => <button key={back} className={`btn small${from === ymd(back) && to === ymd(0) ? " primary" : ""}`} onClick={() => { setFrom(ymd(back)); setTo(ymd(0)); }}>{label}</button>)}
        <label className="row">من<input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} style={{ width: 160 }} /></label>
        <label className="row">إلى<input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} style={{ width: 160 }} /></label>
      </section>
      <div className="stats">{r.summary.map(([label, n]) => <div key={label} className="glass pad stat"><b>{n}</b>{label}</div>)}</div>
      <section className="glass pad">
        <h2>أداء الفريق</h2>
        <div className="tablewrap">
          <table style={{ minWidth: 560 }}>
            <thead><tr><th>الاسم</th><th>المسمى</th><th>جديدة</th><th>منشورة</th><th>تحت العمل</th><th>متأخرة</th></tr></thead>
            <tbody>{r.members.map((m, i) => <tr key={i}><td>{m.name}</td><td>{m.role}</td><td>{m.created}</td><td>{m.published}</td><td>{m.open}</td><td>{m.late}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <div className="two">
        <section className="glass pad">
          <h2>المواد حسب المرحلة</h2>
          <div className="bars">{r.stages.map(([s, n]) => <div key={s}><span>{n}</span><i style={{ height: `${(n / max) * 75}%`, minHeight: n ? 8 : 2 }} /><span>{stage(s)}</span></div>)}</div>
        </section>
        <section className="glass pad">
          <h2>المنشور حسب القناة</h2>
          <ul className="list">{r.channels.map(([c, n]) => <li key={c}><span>{c}</span><span>{n}</span></li>)}{!r.channels.length && <li className="muted">لا منشورات في هذه الفترة.</li>}</ul>
        </section>
      </div>
    </>
  );
}

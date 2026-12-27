"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Support } from "@/components/support";
import { supabase } from "@/lib/supabase";

type Row = { id: string; title: string; author: string; published_at: string; workspace_id: string; space: string | null };

export default function Nashrat() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [space, setSpace] = useState("");

  useEffect(() => {
    supabase.from("publications").select("id,title,author,published_at,workspace_id,space:brand->>name").eq("listed", true).lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(60)
      .then(({ data, error }) => (error ? setFailed(true) : setRows(data as unknown as Row[])));
  }, []);

  const spaces = [...new Map((rows ?? []).map((r) => [r.workspace_id, r.space])).entries()];
  const shown = rows?.filter((r) => !space || r.workspace_id === space);

  return (
    <main className="landing">
      <nav className="glass row between">
        <Link className="brandmark" style={{ padding: 0 }} href="/"><span className="drop" />المدونة</Link>
        <Link className="btn primary small" href="/dashboard">مساحتي</Link>
      </nav>
      <h1>النشرات</h1>
      {spaces.length > 1 && (
        <div className="row">
          <button className={`btn small${space ? "" : " primary"}`} onClick={() => setSpace("")}>الكل</button>
          {spaces.map(([id, name]) => <button key={id} className={`btn small${space === id ? " primary" : ""}`} onClick={() => setSpace(id)}>{name}</button>)}
        </div>
      )}
      {failed ? <p className="notice">تعذّر تحميل النشرات. حدّث الصفحة.</p>
        : !shown ? <p>لحظة…</p>
        : !shown.length ? <p className="glass pad">لا توجد نشرات منشورة بعد. تظهر هنا نشرات المساحات المعتمدة.</p>
        : (
          <ul className="posts">
            {shown.map((r) => (
              <li key={r.id}>
                <Link className="glass pad" href={`/nashrat/${r.id}`}>
                  <h2>{r.title}</h2>
                  <p className="muted">{r.space}، {r.author}، {new Date(r.published_at).toLocaleDateString("ar-SA-u-ca-gregory", { day: "numeric", month: "long" })}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      <Support />
    </main>
  );
}

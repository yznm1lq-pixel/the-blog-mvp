"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Editor } from "@/components/editor";
import { useStore } from "@/lib/store";
import { STAGES, type Stage } from "@/lib/types";

export default function Write() {
  const { items, addItem, updateItem, brand } = useStore();
  const [id, setId] = useState("");
  const router = useRouter();

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const wanted = p.get("item");
    setId(items.find((i) => i.id === wanted)?.id ?? items.find((i) => i.stage === "writing")?.id ?? items[0]?.id ?? "");
    if (p.get("tab") === "carousel") router.replace(`/slides?item=${wanted ?? ""}`);
    // مرة واحدة عند فتح الصفحة
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const item = items.find((i) => i.id === id);

  return (
    <>
      <div className="pagehead">
        <h1>المحبرة</h1>
        <div className="row">
          <select aria-label="المادة" style={{ width: 260 }} value={id} onChange={(e) => setId(e.target.value)}>
            {!item && <option value="">اختر مادة</option>}
            {items.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
          </select>
          <button className="btn" onClick={() => { setId(addItem({ title: "نشرة جديدة", stage: "writing" })); }}>نشرة جديدة</button>
          {item && (
            <select aria-label="المرحلة" style={{ width: "auto" }} value={item.stage} onChange={(e) => updateItem(item.id, { stage: e.target.value as Stage })}>
              {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          )}
          {item && <Link className="btn primary" href={`/slides?item=${item.id}`}>صمّم الشرائح</Link>}
        </div>
      </div>

      {!item ? (
        <p className="glass pad">اختر مادة أو ابدأ نشرة جديدة.</p>
      ) : (
        <Editor key={item.id} title={item.title} body={item.body} brand={brand} onTitle={(title) => updateItem(item.id, { title })} onBody={(body) => updateItem(item.id, { body })} />
      )}
    </>
  );
}

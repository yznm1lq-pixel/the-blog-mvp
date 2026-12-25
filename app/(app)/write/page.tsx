"use client";

import { useEffect, useState } from "react";
import { Editor } from "@/components/editor";
import { Studio } from "@/components/studio";
import { useStore } from "@/lib/store";
import { STAGES, type Stage } from "@/lib/types";

export default function Write() {
  const { items, addItem, updateItem, brand } = useStore();
  const [id, setId] = useState("");
  const [tab, setTab] = useState<"text" | "carousel">("text");

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const wanted = p.get("item");
    setId(items.find((i) => i.id === wanted)?.id ?? items.find((i) => i.stage === "writing")?.id ?? items[0]?.id ?? "");
    if (p.get("tab") === "carousel") setTab("carousel");
    // مرة واحدة عند فتح الصفحة
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const item = items.find((i) => i.id === id);

  return (
    <>
      <div className="pagehead">
        <h1>منصة الكتابة</h1>
        <div className="row">
          <select aria-label="المادة" style={{ width: 260 }} value={id} onChange={(e) => setId(e.target.value)}>
            {!item && <option value="">اختر مادة</option>}
            {items.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
          </select>
          <button className="btn" onClick={() => { setId(addItem({ title: "نشرة جديدة", stage: "writing" })); setTab("text"); }}>نشرة جديدة</button>
          {item && (
            <select aria-label="المرحلة" style={{ width: "auto" }} value={item.stage} onChange={(e) => updateItem(item.id, { stage: e.target.value as Stage })}>
              {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          )}
          <div className="seg">
            <button aria-pressed={tab === "text"} onClick={() => setTab("text")}>النشرة</button>
            <button aria-pressed={tab === "carousel"} onClick={() => setTab("carousel")}>الشرائح</button>
          </div>
        </div>
      </div>

      {!item ? (
        <p className="glass pad">اختر مادة أو ابدأ نشرة جديدة.</p>
      ) : tab === "carousel" ? (
        <Studio key={item.id} item={item} />
      ) : (
        <Editor key={item.id} title={item.title} body={item.body} brand={brand} onTitle={(title) => updateItem(item.id, { title })} onBody={(body) => updateItem(item.id, { body })} />
      )}
    </>
  );
}

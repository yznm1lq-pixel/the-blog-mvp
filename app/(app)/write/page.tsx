"use client";

import { useEffect, useRef, useState } from "react";
import { CarouselStudio } from "@/components/carousel-studio";
import { useStore } from "@/lib/store";
import { STAGES, type Stage } from "@/lib/types";

export default function Write() {
  const { items, addItem, updateItem } = useStore();
  const [id, setId] = useState("");
  const [tab, setTab] = useState<"text" | "carousel">("text");
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const wanted = p.get("item");
    setId(items.find((i) => i.id === wanted)?.id ?? items.find((i) => i.stage === "writing")?.id ?? items[0]?.id ?? "");
    if (p.get("tab") === "carousel") setTab("carousel");
    // مرة واحدة عند فتح الصفحة
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const item = items.find((i) => i.id === id);
  const words = item?.body.split(/\s+/).filter(Boolean).length ?? 0;

  function insert(prefix: string) {
    const t = area.current;
    if (!t || !item) return;
    const at = t.value.lastIndexOf("\n", t.selectionStart - 1) + 1;
    updateItem(item.id, { body: t.value.slice(0, at) + prefix + t.value.slice(at) });
    requestAnimationFrame(() => { t.focus(); t.selectionStart = t.selectionEnd = at + prefix.length; });
  }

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
          <div className="seg">
            <button aria-pressed={tab === "text"} onClick={() => setTab("text")}>النشرة</button>
            <button aria-pressed={tab === "carousel"} onClick={() => setTab("carousel")}>الكروسيل</button>
          </div>
        </div>
      </div>

      {!item ? (
        <p className="glass pad">اختر مادة أو ابدأ نشرة جديدة.</p>
      ) : tab === "carousel" ? (
        <CarouselStudio key={item.id} title={item.title} body={item.body} />
      ) : (
        <section className="glass pad stack">
          <input className="title-input" aria-label="عنوان النشرة" value={item.title} onChange={(e) => updateItem(item.id, { title: e.target.value })} />
          <div className="row between">
            <div className="row">
              <button className="btn small" onClick={() => insert("## ")}>عنوان فرعي</button>
              <button className="btn small" onClick={() => insert("- ")}>قائمة</button>
              <button className="btn small" onClick={() => insert("> ")}>اقتباس</button>
            </div>
            <label className="row muted">المرحلة
              <select style={{ width: "auto" }} value={item.stage} onChange={(e) => updateItem(item.id, { stage: e.target.value as Stage })}>
                {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
          </div>
          <textarea ref={area} className="paper" aria-label="نص النشرة" placeholder="ابدأ بموقف أو سؤال. اترك سطراً فارغاً بين الفقرات." value={item.body} onChange={(e) => updateItem(item.id, { body: e.target.value })} />
          <div className="row between">
            <span className="muted">{words} كلمة، قراءة {Math.max(1, Math.round(words / 180))} دقيقة. يُحفظ تلقائياً.</span>
            <button className="btn primary" onClick={() => setTab("carousel")}>حوّلها إلى كروسيل</button>
          </div>
        </section>
      )}
    </>
  );
}

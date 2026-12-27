"use client";

// ريشة تصمم بنفسها: ثلاثة خيارات جاهزة، تعتمد واحداً أو تكمل في أداتك
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { renderSlide, SIZES, type Design } from "@/lib/design";
import { loadFonts } from "@/lib/fonts";
import { loadImage } from "@/lib/media";
import { exportPptx } from "@/lib/pptx";
import { useStore } from "@/lib/store";
import { buildDesign, FAMILIES } from "@/lib/templates";
import type { Item } from "@/lib/types";

export function Riisha({ item }: { item: Item }) {
  const { brand, set, updateItem, note } = useStore();
  const [options, setOptions] = useState<Design[]>([]);
  const [logo, setLogo] = useState<HTMLImageElement>();
  const [msg, setMsg] = useState("");
  const refs = useRef<(HTMLCanvasElement | null)[]>([]);
  useEffect(() => { setOptions([]); setMsg(""); }, [item.id]);
  useEffect(() => { if (brand.logo) loadImage(brand.logo).then(setLogo, () => {}); }, [brand.logo]);

  useEffect(() => {
    options.forEach((d, i) => {
      const cv = refs.current[i], c = cv?.getContext("2d");
      if (!cv || !c) return;
      const { w, h } = SIZES[d.size];
      cv.width = w * 0.25; cv.height = h * 0.25; c.scale(0.25, 0.25);
      renderSlide(c, d.slides[0], { brand, mode: d.mode, w, h, images: { logo } });
    });
  }, [options, brand, logo]);

  async function design() {
    await loadFonts(brand.headFont, brand.bodyFont).catch(() => {});
    // قوالب الجهة أولاً، ثم العامة
    const families = [...(brand.styles ?? []).map((s) => `style:${s.id}`), ...FAMILIES.map((f) => f.id)].slice(0, 3);
    setOptions(families.map((f) => buildDesign(f, item.title, item.body, brand)));
    note("ريشة", `صممت ثلاثة خيارات لـ«${item.title}»`);
  }
  const choose = (d: Design) => {
    if (item.design && !confirm("سيُستبدل التصميم الحالي لهذه المادة. متابعة؟")) return;
    updateItem(item.id, { design: d, ...(item.stage === "published" || item.stage === "approved" ? {} : { stage: "design" }) });
    setMsg("اعتمدت التصميم وحفظته مع المادة.");
  };
  const link = brand.designLink?.trim() ?? "";

  return (
    <div className="stack">
      <div className="row">
        <button className="btn primary" onClick={design}>صمّم لي ثلاثة خيارات</button>
        {item.design && <Link className="btn" href={`/slides?item=${item.id}`}>عدّل التصميم</Link>}
        {item.design && <button className="btn" onClick={() => exportPptx(item.design!, brand, { logo }).catch(() => setMsg("تعذّر التصدير."))}>لكانفا (PPTX)</button>}
      </div>
      {!!options.length && (
        <div className="row" style={{ alignItems: "start" }}>
          {options.map((d, i) => (
            <figure key={i} className="sample">
              <canvas ref={(cv) => { refs.current[i] = cv; }} aria-label={`الخيار ${i + 1}`} />
              <button className="btn small" onClick={() => choose(d)}>اعتمد الخيار {i + 1}</button>
            </figure>
          ))}
        </div>
      )}
      <p role="status">{msg}</p>
      <div className="row">
        <label className="field" style={{ flex: 1, minWidth: 240 }}>رابط مجلدكم في كانفا أو أداة التصميم
          <input dir="ltr" type="url" placeholder="https://www.canva.com/folder/…" value={brand.designLink ?? ""} onChange={(e) => set((s) => ({ ...s, brand: { ...s.brand, designLink: e.target.value } }))} />
        </label>
        {/^https:\/\//.test(link) && <a className="btn" target="_blank" rel="noreferrer" href={link}>افتح أداتنا</a>}
      </div>
      <p className="muted">الربط المباشر بحساب كانفا لم يُفعّل بعد. حالياً: نزّل PPTX واستورده في كانفا فتبقى النصوص والأشكال قابلة للتعديل.</p>
    </div>
  );
}

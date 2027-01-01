"use client";

// تصدير قابل للتعديل: النصوص والأشكال تبقى عناصر مستقلة، فيستوردها كانفا أو باوربوينت
import {  fontOf, renderSlide, resolve, SIZES, type Design } from "./design";
import type { Brand } from "./types";

export async function exportPptx(design: Design, brand: Brand, images: Record<string, HTMLImageElement | undefined>) {
  const { default: PptxGen } = await import("pptxgenjs");
  const { w, h } = SIZES[design.size];
  const inch = (px: number) => px / 144;
  const pptx = new PptxGen();
  pptx.defineLayout({ name: "post", width: inch(w), height: inch(h) });
  pptx.layout = "post";
  pptx.rtlMode = true;
  const color = (ref: string) => resolve(ref, brand, design.mode).slice(1).toUpperCase();
  const data = (img?: HTMLImageElement) => (img?.src.startsWith("data:") ? img.src : undefined);
  for (const s of design.slides) {
    const slide = pptx.addSlide();
    slide.background = { color: color(s.bg) };
    const back = s.bgImage ? data(images[s.bgImage]) : undefined;
    if (back) slide.addImage({ data: back, x: 0, y: 0, w: inch(w), h: inch(h), sizing: { type: "cover", w: inch(w), h: inch(h) } });
    for (const e of s.els) {
      const at = { x: inch(e.x), y: inch(e.y), w: inch(e.w), h: inch(e.h), rotate: e.rot ?? 0 };
      const transparency = Math.round((1 - (e.opacity ?? 1)) * 100);
      if (e.type === "text") {
        slide.addText(e.text ?? "", {
          ...at, color: color(e.fill), transparency, rtlMode: true, fit: "shrink", margin: 0, valign: "top",
          align: e.align ?? "right", bold: (e.weight ?? 500) >= 600, fontSize: (e.size ?? 40) / 2,
          fontFace: fontOf(e, brand), lineSpacingMultiple: (e.lh ?? 1.6) / 1.3,
        });
      } else if (e.type === "image") {
        const img = e.src ? images[e.src] : undefined;
        const src = data(img);
        // القص المثلث لا يدعمه الملف، فنرسمه داخل الصورة نفسها
        if (img && (e.mask || e.tone)) {
          const cv = document.createElement("canvas");
          cv.width = e.w; cv.height = e.h;
          renderSlide(cv.getContext("2d")!, { id: "", bg: "#00000000", els: [{ ...e, x: 0, y: 0, rot: 0, opacity: 1 }] }, { brand, mode: design.mode, w: e.w, h: e.h, images });
          slide.addImage({ ...at, data: cv.toDataURL("image/png"), transparency });
        } else if (src) slide.addImage({ ...at, data: src, transparency, ...(e.stretch ? {} : { sizing: { type: e.contain ? "contain" as const : "cover" as const, w: at.w, h: at.h } }) });
        else if (e.src === "logo") slide.addText(brand.name, { ...at, color: color(e.fill), rtlMode: true, align: "right", bold: true, fontSize: 18, fontFace: brand.headFont, margin: 0 });
      } else if (e.type === "tri") {
        // مثلث باوربوينت يشير للأعلى: ندوّره 90 درجة ليشير يميناً ونبدّل أبعاد صندوقه
        const play = (e.mask ?? "play") === "play";
        const box = play ? { x: inch(e.x + (e.w - e.h) / 2), y: inch(e.y + (e.h - e.w) / 2), w: inch(e.h), h: inch(e.w) } : at;
        slide.addShape(pptx.ShapeType.triangle, { ...box, rotate: ((e.rot ?? 0) + (play ? 90 : 0) + 360) % 360, fill: { color: color(e.fill), transparency }, line: { type: "none" } });
      } else {
        const shape = e.type === "ellipse" ? pptx.ShapeType.ellipse : e.radius ? pptx.ShapeType.roundRect : pptx.ShapeType.rect;
        slide.addShape(shape, { ...at, fill: { color: color(e.fill), transparency }, line: { type: "none" }, ...(e.radius ? { rectRadius: inch(e.radius) } : {}) });
      }
    }
  }
  await pptx.writeFile({ fileName: "slides.pptx" });
}

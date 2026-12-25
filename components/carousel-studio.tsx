"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadFonts, recommendedStyle, renderSlide, SIZES, STYLES, type SizeId, type StyleId } from "@/lib/carousel";
import { toSlides, type Slide } from "@/lib/slides";
import { useStore } from "@/lib/store";

type Props = { title: string; body: string };

export function CarouselStudio({ title, body }: Props) {
  const { brand } = useStore();
  const [slides, setSlides] = useState<Slide[]>(() => toSlides(title, body, brand.name));
  const [i, setI] = useState(0);
  const [style, setStyle] = useState<StyleId>(() => recommendedStyle(brand.field));
  const [size, setSize] = useState<SizeId>("portrait");
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("");
  const main = useRef<HTMLCanvasElement>(null);
  const { w, h } = SIZES[size];

  useEffect(() => { loadFonts().finally(() => setReady(true)); }, []);
  useEffect(() => {
    if (!brand.logo) return setLogo(null);
    const img = new Image();
    img.onload = () => setLogo(img);
    img.src = brand.logo;
  }, [brand.logo]);

  const paint = useCallback(
    (cv: HTMLCanvasElement | null, k: number, look: StyleId = style, scale = 1) => {
      const c = cv?.getContext("2d");
      if (!cv || !c || !slides[k]) return;
      cv.width = w * scale;
      cv.height = h * scale;
      c.scale(scale, scale);
      renderSlide(c, slides[k], { brand, style: look, w, h, index: k, total: slides.length, logo });
    },
    [slides, style, brand, w, h, logo],
  );

  useEffect(() => { if (ready) paint(main.current, i); }, [ready, paint, i]);

  const slide = slides[i];
  const edit = (patch: Partial<Slide>) => setSlides((s) => s.map((x, k) => (k === i ? { ...x, ...patch } : x)));

  const blob = (k: number) =>
    new Promise<Blob>((res, rej) => {
      const cv = document.createElement("canvas");
      paint(cv, k);
      cv.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/png");
    });

  function save(b: Blob, name: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  async function exportAll(kind: "pdf" | "zip") {
    setStatus("نجهّز الملف…");
    try {
      if (kind === "zip") {
        const { default: JSZip } = await import("jszip");
        const zip = new JSZip();
        for (let k = 0; k < slides.length; k++) zip.file(`slide-${String(k + 1).padStart(2, "0")}.png`, await blob(k));
        save(await zip.generateAsync({ type: "blob" }), "carousel.zip");
      } else {
        const { jsPDF } = await import("jspdf");
        const pdf = new jsPDF({ unit: "px", format: [w, h], orientation: h >= w ? "p" : "l", hotfixes: ["px_scaling"] });
        for (let k = 0; k < slides.length; k++) {
          const cv = document.createElement("canvas");
          paint(cv, k);
          if (k) pdf.addPage([w, h], h >= w ? "p" : "l");
          pdf.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, w, h);
        }
        pdf.save("carousel.pdf");
      }
      setStatus("نزل الملف على جهازك.");
    } catch {
      setStatus("تعذّر التصدير. جرّب مقاساً أصغر أو متصفحاً آخر.");
    }
  }

  return (
    <div className="stack">
      <section className="glass pad stack">
        <div className="row between">
          <div>
            <h2>اختر شكل الكروسيل</h2>
            <p className="muted">الألوان والشعار من <Link href="/brand"><u>هوية {brand.name}</u></Link>، والمقترح لمجال «{brand.field}» هو {STYLES.find((s) => s.id === recommendedStyle(brand.field))?.name}.</p>
          </div>
          <div className="row">
            <select aria-label="المقاس" style={{ width: "auto" }} value={size} onChange={(e) => setSize(e.target.value as SizeId)}>
              {Object.entries(SIZES).map(([id, s]) => <option key={id} value={id}>{s.label}</option>)}
            </select>
            <button className="btn" onClick={() => { if (confirm("إعادة التوليد من النص تمسح تعديلات الشرائح. متابعة؟")) { setSlides(toSlides(title, body, brand.name)); setI(0); } }}>أعد التوليد من النص</button>
          </div>
        </div>
        <div className="looks">
          {STYLES.map((s) => (
            <button key={s.id} aria-pressed={style === s.id} onClick={() => setStyle(s.id)}>
              <canvas ref={(cv) => { if (ready) paint(cv, 0, s.id, 0.25); }} />
              {s.name}
            </button>
          ))}
        </div>
      </section>

      <div className="studio">
        <div className="glass pad stack">
          <canvas ref={main} className="stage-canvas" role="img" aria-label={`الشريحة ${i + 1}: ${slide?.title ?? ""} ${slide?.body ?? ""}`} />
          <div className="thumbs">
            {slides.map((_, k) => (
              <button key={k} aria-pressed={k === i} aria-label={`الشريحة ${k + 1}`} onClick={() => setI(k)}>
                <canvas ref={(cv) => { if (ready) paint(cv, k, style, 0.16); }} />
              </button>
            ))}
          </div>
        </div>
        <div className="glass pad stack">
          <h2>الشريحة {i + 1} من {slides.length}</h2>
          <label className="field">العنوان<textarea rows={2} value={slide.title} onChange={(e) => edit({ title: e.target.value })} /></label>
          {slide.kind !== "cover" && slide.kind !== "quote" && (
            <label className="field">{slide.kind === "list" ? "العناصر، كل سطر عنصر" : "النص"}<textarea rows={6} value={slide.body} onChange={(e) => edit({ body: e.target.value })} /></label>
          )}
          <div className="row">
            <button className="btn small" onClick={() => { setSlides((s) => [...s.slice(0, i + 1), { kind: "text", title: "عنوان", body: "اكتب النص هنا" }, ...s.slice(i + 1)]); setI(i + 1); }}>أضف شريحة</button>
            <button className="btn small danger" disabled={slides.length < 2} onClick={() => { setSlides((s) => s.filter((_, k) => k !== i)); setI(Math.max(0, i - 1)); }}>احذف الشريحة</button>
          </div>
          <div className="row">
            <button className="btn primary" onClick={() => exportAll("pdf")}>نزّل PDF</button>
            <button className="btn" onClick={() => exportAll("zip")}>نزّل الصور</button>
          </div>
          <p className="muted" role="status">{status}</p>
        </div>
      </div>
    </div>
  );
}

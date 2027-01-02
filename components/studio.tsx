"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EXTRA_FONTS, COLOR_ROLES, imageIds, renderSlide, resolve, SIZES, type Design, type El, type Mode, type Slide } from "@/lib/design";
import { loadFonts } from "@/lib/fonts";
import { exportPptx } from "@/lib/pptx";
import { loadImage, saveImage, useImages } from "@/lib/media";
import { useStore } from "@/lib/store";
import { buildDesign, eid, FAMILIES } from "@/lib/templates";
import type { Brand, Item } from "@/lib/types";

const MODES: [Mode, string][] = [["light", "فاتح"], ["dark", "داكن"], ["color", "لوني"]];
type Drag = { id: string; mode: "move" | "resize"; px: number; py: number; start: El; scale: number };

export type Choice = { id: string; name: string; note: string; mode: Mode };
type Kit = { choices: Choice[]; build: (family: string, size: Design["size"], mode?: Mode) => Design; title: string; hint: React.ReactNode; fillSlot?: (file: File, slot: "fill" | "pop") => Promise<string>;
  /** حقول المحتوى داخل لوحة الشريحة، وبصمة ما يُبنى منه التصميم، والشعارات المتاحة */
  sidebar?: React.ReactNode; footer?: React.ReactNode; source?: string; logos?: { name: string; src: string; ratio: number }[];
};
type ViewProps = { item: Pick<Item, "id" | "title" | "body" | "design">; brand: Brand; updateItem: (id: string, p: { design: Design }) => void; kit: Kit };

/** محرر النشرة داخل المنصة */
export function Studio({ item }: { item: Item }) {
  const { brand, updateItem } = useStore();
  const kit: Kit = {
    choices: [
      ...(brand.styles ?? []).map((s) => ({ id: `style:${s.id}`, name: s.name, note: s.kind === "own" ? "من محتواكم السابق" : "تكوين مستلهم بألوانكم", mode: "light" as Mode })),
      ...brand.samples.map((s, k) => ({ id: `sample:${s}`, name: `قالبكم ${k + 1}`, note: "من منشوراتكم", mode: "light" as Mode })),
      ...FAMILIES.map((f) => ({ id: f.id, name: f.name, note: f.note, mode: f.mode })),
    ],
    build: (family, size, mode) => buildDesign(family, item.title, item.body, brand, size, mode),
    title: "اختر قالباً لنشرتك",
    hint: <>كل معاينة بنصك وهويتك، وكل عنصر قابل للتعديل. تبي قالباً من منشوراتكم؟ <Link href="/brand"><u>ارفعوا ملفاتكم من «هويتنا»</u></Link>.</>,
  };
  return <StudioView item={item} brand={brand} updateItem={updateItem} kit={kit} />;
}

export function StudioView({ item, brand, updateItem, kit }: ViewProps) {
  const [design, setDesign] = useState<Design>(() => item.design ?? kit.build(kit.choices[0].id, "portrait", kit.choices[0].mode));
  const [index, setIndex] = useState(0);
  const [sel, setSel] = useState("");
  const [editing, setEditing] = useState(false);
  const [gallery, setGallery] = useState(!item.design);
  const [fontsReady, setFontsReady] = useState(false);
  const [status, setStatus] = useState("");
  const [guides, setGuides] = useState({ x: false, y: false });
  const [, setHistoryLen] = useState(0);
  const past = useRef<Design[]>([]);
  const future = useRef<Design[]>([]);
  const drag = useRef<Drag | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef(design);
  current.current = design;

  const { w, h } = SIZES[design.size];
  const i = Math.min(index, design.slides.length - 1);
  const slide = design.slides[i];
  const el = slide.els.find((e) => e.id === sel);

  // صور المعاينات أيضاً، حتى تظهر الشعارات والصور المضافة قبل اختيار القالب
  const offered = gallery ? kit.choices.flatMap((f) => imageIds(kit.build(f.id, design.size, f.mode))) : [];
  const stored = useImages([...imageIds(design), ...offered, ...brand.samples]);
  const [logo, setLogo] = useState<HTMLImageElement>();
  useEffect(() => {
    if (brand.logo) loadImage(brand.logo).then(setLogo, () => setLogo(undefined));
    else setLogo(undefined);
  }, [brand.logo]);
  const images = useMemo(() => ({ ...stored, logo }), [stored, logo]);

  useEffect(() => { loadFonts(brand.headFont, brand.bodyFont, ...Object.values(EXTRA_FONTS)).finally(() => setFontsReady(true)); }, [brand.headFont, brand.bodyFont]);

  // حفظ التصميم مع المادة
  const initial = useRef(design);
  useEffect(() => {
    // لا نحفظ قبل أول تعديل، ولا أثناء السحب
    if (design !== initial.current && !drag.current) updateItem(item.id, { design });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design]);

  const checkpoint = () => {
    past.current = [...past.current.slice(-60), current.current];
    future.current = [];
    setHistoryLen(past.current.length);
  };
  const change = (fn: (d: Design) => Design, record = true) => { if (record) checkpoint(); setDesign((d) => ({ ...fn(d), manual: true })); };
  const patchSlide = (fn: (s: Slide) => Slide, record = true) => change((d) => ({ ...d, slides: d.slides.map((s, k) => (k === i ? fn(s) : s)) }), record);
  const patchEl = (id: string, p: Partial<El>, record = true) => patchSlide((s) => ({ ...s, els: s.els.map((e) => (e.id === id ? { ...e, ...p } : e)) }), record);
  const undo = () => { const d = past.current.pop(); if (d) { future.current.push(current.current); setDesign(d); setHistoryLen(past.current.length); } };
  const redo = () => { const d = future.current.pop(); if (d) { past.current.push(current.current); setDesign(d); setHistoryLen(past.current.length); } };

  const paint = useCallback(
    (cv: HTMLCanvasElement | null, s: Slide, scale: number, d: Design, hide?: string) => {
      const c = cv?.getContext("2d");
      if (!cv || !c) return;
      const size = SIZES[d.size];
      cv.width = size.w * scale;
      cv.height = size.h * scale;
      c.scale(scale, scale);
      renderSlide(c, hide ? { ...s, els: s.els.filter((e) => e.id !== hide) } : s, { brand, mode: d.mode, w: size.w, h: size.h, images });
    },
    [brand, images],
  );
  useEffect(() => { if (fontsReady && !gallery) paint(canvas.current, slide, 1, design, editing ? sel : undefined); }, [fontsReady, gallery, paint, slide, design, editing, sel]);

  function add(partial: Partial<El> & Pick<El, "type">) {
    const id = eid();
    const base: El = { id, x: 340, y: h / 2 - 150, w: 400, h: 300, fill: "secondary", ...partial };
    patchSlide((s) => ({ ...s, els: [...s.els, base] }));
    setSel(id);
  }
  const isLogo = (e: El) => e.type === "image" && !!e.contain;
  /** يضع الشعار في الزاوية العلوية المقابلة للشعار الموجود، وعلى مستواه */
  function addLogo(src: string, ratio: number) {
    const other = slide.els.find(isLogo);
    const lh = other?.h ?? 100, lw = Math.round(Math.min(lh * ratio, 340));
    const left = !other || other.x + other.w / 2 >= w / 2;
    add({ type: "image", src, contain: true, fill: "fg", w: lw, h: lh, x: left ? 60 : w - 60 - lw, y: other?.y ?? 50 });
  }
  const corner = (side: "right" | "left", top: boolean) => el && patchEl(el.id, { x: side === "right" ? w - 60 - el.w : 60, y: top ? 50 : h - 110 - el.h });
  /** يكبّر الشعار حول مركزه */
  const resizeLogo = (nh: number, record = true) => el && patchEl(el.id, { h: nh, w: Math.round((el.w * nh) / el.h), x: Math.round(el.x + (el.w - (el.w * nh) / el.h) / 2), y: Math.round(el.y + (el.h - nh) / 2) }, record);
  const remove = () => { if (el) { patchSlide((s) => ({ ...s, els: s.els.filter((e) => e.id !== el.id) })); setSel(""); } };
  const duplicate = () => { if (el) add({ ...el, x: el.x + 30, y: el.y + 30 }); };
  const layer = (dir: "front" | "back" | "up" | "down") => {
    if (!el) return;
    patchSlide((s) => {
      const els = s.els.filter((e) => e.id !== el.id);
      const at = s.els.findIndex((e) => e.id === el.id);
      const to = dir === "front" ? els.length : dir === "back" ? 0 : Math.max(0, Math.min(els.length, at + (dir === "up" ? 1 : -1)));
      els.splice(to, 0, el);
      return { ...s, els };
    });
  };

  async function upload(file: File | undefined, use: (id: string) => void) {
    if (!file) return;
    try { use(await saveImage(file)); }
    catch { setStatus("تعذّرت قراءة الصورة. جرّب PNG أو JPG."); }
  }

  async function fill(e: El, file: File) {
    setStatus(e.slot === "pop" ? "نفرّغ خلفية الصورة…" : "نرفع الصورة…");
    try {
      const src = await (kit.fillSlot ? kit.fillSlot(file, e.slot!) : saveImage(file));
      patchSlide((s) => ({
        ...s,
        els: s.els.flatMap((x) => (x.id !== e.id ? [x]
          : e.slot === "pop" ? [{ ...x, slot: undefined }, { id: eid(), type: "image" as const, mask: (x.rot === 180 ? "pop-left" : "pop") as El["mask"], src, x: x.x, y: x.y - 80, w: x.w, h: x.h + 80, fill: x.fill }]
          : [{ ...x, type: "image" as const, src, slot: undefined, mask: undefined }])),
      }));
      setStatus("");
    } catch {
      setStatus("تعذّرت معالجة الصورة. جرّب صورة أوضح بصيغة PNG أو JPG.");
    }
  }

  /* السحب وتغيير الحجم */
  function down(ev: React.PointerEvent, e: El, mode: Drag["mode"]) {
    ev.stopPropagation();
    if (editing && e.id === sel) return;
    setSel(e.id); setEditing(false);
    const box = canvas.current!.getBoundingClientRect();
    drag.current = { id: e.id, mode, px: ev.clientX, py: ev.clientY, start: e, scale: w / box.width };
    (ev.target as HTMLElement).setPointerCapture(ev.pointerId);
  }
  function move(ev: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    let dx = (ev.clientX - d.px) * d.scale, dy = (ev.clientY - d.py) * d.scale;
    if (!dx && !dy) return;
    if (!("moved" in d)) { checkpoint(); Object.assign(d, { moved: true }); }
    const s = d.start;
    if (d.mode === "move") {
      let x = Math.round(s.x + dx), y = Math.round(s.y + dy);
      const cx = Math.abs(x + s.w / 2 - w / 2) < 12, cy = Math.abs(y + s.h / 2 - h / 2) < 12;
      if (cx) x = (w - s.w) / 2;
      if (cy) y = (h - s.h) / 2;
      setGuides({ x: cx, y: cy });
      patchEl(d.id, { x, y }, false);
    } else {
      // المقبض أسفل اليسار (بداية القراءة العربية من اليمين)
      const a = (-(s.rot ?? 0) * Math.PI) / 180;
      [dx, dy] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
      const nw = Math.max(20, Math.round(s.w - dx)), nh = Math.max(4, Math.round(s.h + dy));
      patchEl(d.id, { x: s.x + (s.w - nw), w: nw, h: nh }, false);
    }
  }
  const up = () => {
    if (drag.current && "moved" in drag.current) updateItem(item.id, { design: current.current });
    drag.current = null;
    setGuides({ x: false, y: false });
  };

  function keys(ev: React.KeyboardEvent) {
    if ((ev.target as HTMLElement).matches("input, textarea, select")) return;
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "z") { ev.preventDefault(); ev.shiftKey ? redo() : undo(); return; }
    if (!el) return;
    const step = ev.shiftKey ? 20 : 2;
    const moves: Record<string, Partial<El>> = { ArrowUp: { y: el.y - step }, ArrowDown: { y: el.y + step }, ArrowLeft: { x: el.x - step }, ArrowRight: { x: el.x + step } };
    if (moves[ev.key]) { ev.preventDefault(); patchEl(el.id, moves[ev.key]); }
    else if (ev.key === "Delete" || ev.key === "Backspace") { ev.preventDefault(); remove(); }
    else if (ev.key === "Escape") setSel("");
  }

  /* الشرائح */
  const slidesOp = (fn: (s: Slide[]) => Slide[], to: number) => { change((d) => ({ ...d, slides: fn([...d.slides]) })); setIndex(to); setSel(""); };
  const copy = (s: Slide): Slide => ({ ...s, id: eid(), els: s.els.map((e) => ({ ...e, id: eid() })) });
  const shift = (by: number) => slidesOp((s) => { const [x] = s.splice(i, 1); s.splice(i + by, 0, x); return s; }, i + by);

  const built = (family: string, size: Design["size"], mode?: Mode): Design => ({ ...kit.build(family, size, mode), manual: false, source: kit.source });
  // تصميم لم يُعدَّل يدوياً يتبع المحتوى أولاً بأول
  useEffect(() => {
    if (!kit.source || !item.design || design.manual !== false || design.source === kit.source) return;
    setDesign(built(design.family, design.size, design.mode));
    setSel("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kit.source, design]);

  function regenerate(family: string, mode?: Mode, size = design.size) {
    checkpoint();
    setDesign(built(family, size, mode));
    setIndex(0); setSel(""); setGallery(false);
  }

  const toBlob = (s: Slide, type = "image/png") =>
    new Promise<Blob>((res, rej) => {
      const cv = document.createElement("canvas");
      paint(cv, s, 1, design);
      cv.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), type, 0.92);
    });

  async function exportAll(kind: "pdf" | "zip" | "png" | "pptx") {
    setStatus("نجهّز الملف…");
    try {
      const save = (b: Blob, name: string) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(b); a.download = name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      };
      if (kind === "pptx") await exportPptx(design, brand, images);
      else if (kind === "png") save(await toBlob(slide), `slide-${i + 1}.png`);
      else if (kind === "zip") {
        const { default: JSZip } = await import("jszip");
        const zip = new JSZip();
        for (const [k, s] of design.slides.entries()) zip.file(`slide-${String(k + 1).padStart(2, "0")}.png`, await toBlob(s));
        save(await zip.generateAsync({ type: "blob" }), "slides.zip");
      } else {
        const { jsPDF } = await import("jspdf");
        const o = h >= w ? "p" : "l";
        const pdf = new jsPDF({ unit: "px", format: [w, h], orientation: o, hotfixes: ["px_scaling"] });
        for (const [k, s] of design.slides.entries()) {
          if (k) pdf.addPage([w, h], o);
          const cv = document.createElement("canvas");
          paint(cv, s, 1, design);
          pdf.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, w, h);
        }
        pdf.save("slides.pdf");
      }
      setStatus("نزل الملف على جهازك.");
    } catch {
      setStatus("تعذّر التصدير. جرّب مرة ثانية.");
    }
  }

  const swatches = (value: string, pick: (v: string) => void) => (
    <div className="swatches">
      {COLOR_ROLES.map(([ref, label]) => (
        <button key={ref} title={label} aria-label={label} aria-pressed={value === ref} style={{ background: resolve(ref, brand, design.mode) }} onClick={() => pick(ref)} />
      ))}
      {brand.palette.map((c) => <button key={c} title={c} aria-label={`لون الشعار ${c}`} aria-pressed={value === c} style={{ background: c }} onClick={() => pick(c)} />)}
      <input type="color" aria-label="لون مخصص" value={resolve(value, brand, design.mode)} onChange={(e) => pick(e.target.value)} />
    </div>
  );

  const range = (label: string, key: keyof El, min: number, max: number, step: number, fallback: number) => (
    <label className="field">{label}
      <input type="range" min={min} max={max} step={step} value={(el?.[key] as number) ?? fallback} onPointerDown={checkpoint} onChange={(e) => patchEl(el!.id, { [key]: Number(e.target.value) }, false)} />
    </label>
  );

  if (gallery)
    return (
      <div className={kit.sidebar ? "studio" : "stack"}>
      <section className="glass pad stack">
        <div className="row between">
          <div>
            <h2>{kit.title}</h2>
            <p className="muted">{kit.hint}</p>
          </div>
          {item.design && <button className="btn" onClick={() => setGallery(false)}>رجوع للتصميم الحالي</button>}
        </div>
        <div className="gallery">
          {kit.choices.map((f) => {
            const d = kit.build(f.id, design.size, f.mode);
            const extra = d.slides.find((s, k) => k > 0 && s.els.length > 3) ?? d.slides[1];
            return (
              <button key={f.id} className="tpl" onClick={() => { if (!item.design || confirm("سيُستبدل تصميمك الحالي بالقالب الجديد. يمكنك التراجع بعدها. متابعة؟")) regenerate(f.id, f.mode); }}>
                <span className="pair">
                  <canvas ref={(cv) => { if (fontsReady) paint(cv, d.slides[0], 0.25, d); }} />
                  {extra && <canvas ref={(cv) => { if (fontsReady) paint(cv, extra, 0.25, d); }} />}
                </span>
                <b>{f.name}</b><span className="muted">{f.note}</span>
              </button>
            );
          })}
        </div>
        {kit.footer}
      </section>
      {kit.sidebar && <aside className="glass pad stack panel"><h2>محتوى الشريحة</h2>{kit.sidebar}</aside>}
      </div>
    );

  return (
    <div className="stack" onKeyDown={keys}>
      <div className="glass toolbar">
        <button className="btn small primary" onClick={() => setGallery(true)}>القوالب</button>
        <button className="btn small" onClick={() => add({ type: "text", text: "اكتب هنا", w: 700, h: 120, x: 190, fill: "fg", size: 56, weight: 700, font: "head", align: "center" })}>+ نص</button>
        <label className="btn small">+ صورة<input type="file" hidden accept="image/*" onChange={(e) => { upload(e.target.files?.[0], (id) => add({ type: "image", src: id, w: 640, h: 480, x: 220 })); e.target.value = ""; }} /></label>
        <button className="btn small" onClick={() => add({ type: "rect", radius: 24 })}>+ مستطيل</button>
        <button className="btn small" onClick={() => add({ type: "ellipse", w: 300 })}>+ دائرة</button>
        <button className="btn small" onClick={() => add({ type: "tri", w: 320, h: 360 })}>+ مثلث</button>
        <button className="btn small" onClick={() => addLogo("logo", 2.2)}>+ شعار الجهة</button>
        {!!kit.logos?.length && (
          <select aria-label="أضف شعاراً محفوظاً" style={{ width: "auto" }} value="" onChange={(e) => { const l = kit.logos!.find((x) => x.src === e.target.value); if (l) addLogo(l.src, l.ratio); }}>
            <option value="">+ شعار محفوظ</option>
            {kit.logos.map((l) => <option key={l.src} value={l.src}>{l.name}</option>)}
          </select>
        )}
        <span className="sep" />
        <button className="btn small" disabled={!past.current.length} onClick={undo}>تراجع</button>
        <button className="btn small" disabled={!future.current.length} onClick={redo}>إعادة</button>
        <span className="sep" />
        <div className="seg">{MODES.map(([m, label]) => <button key={m} aria-pressed={design.mode === m} onClick={() => change((d) => ({ ...d, mode: m }))}>{label}</button>)}</div>
        <select aria-label="المقاس" style={{ width: "auto" }} value={design.size} onChange={(e) => { if (confirm("تغيير المقاس يعيد ترتيب الشرائح من النص. يمكنك التراجع. متابعة؟")) regenerate(design.family, design.mode, e.target.value as Design["size"]); }}>
          {Object.entries(SIZES).map(([id, s]) => <option key={id} value={id}>{s.label}</option>)}
        </select>
      </div>

      <div className="studio">
        <div className="stack">
          <div className="glass pad">
            <div className="artboard" style={{ aspectRatio: `${w} / ${h}`, maxWidth: design.size === "square" ? 600 : 520 }} tabIndex={0} onPointerDown={() => { setSel(""); setEditing(false); }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
              <canvas ref={canvas} role="img" aria-label={`الشريحة ${i + 1}`} />
              {slide.els.map((e) => {
                const on = e.id === sel;
                const full = e.w >= w * 0.98 && e.h >= h * 0.98;
                const thin = e.h < 8 || e.w < 8;
                return (
                  <div key={e.id} className={`hit${on ? " on" : ""}`}
                    style={{ left: `${(e.x / w) * 100}%`, top: `${(e.y / h) * 100}%`, width: `${(e.w / w) * 100}%`, height: `${(e.h / h) * 100}%`, transform: `rotate(${e.rot ?? 0}deg)`, pointerEvents: (full || thin) && !on ? "none" : "auto" }}
                    onPointerDown={(ev) => down(ev, e, "move")}
                    onDoubleClick={() => { if (e.type === "text") { checkpoint(); setEditing(true); } }}>
                    {on && editing && e.type === "text" && (
                      <textarea autoFocus dir="rtl" value={e.text} style={{ fontSize: `${((e.size ?? 40) / w) * 100}cqw`, lineHeight: e.lh ?? 1.6, textAlign: e.align ?? "right", color: resolve(e.fill, brand, design.mode), fontFamily: e.font === "body" ? brand.bodyFont : brand.headFont, fontWeight: e.weight }}
                        onPointerDown={(ev) => ev.stopPropagation()} onChange={(ev) => patchEl(e.id, { text: ev.target.value }, false)} onBlur={() => setEditing(false)} />
                    )}
                    {e.slot && (
                      <label className="slot" dir="rtl" onPointerDown={(ev) => ev.stopPropagation()}>
                        + ارفع صورة
                        <input type="file" hidden accept="image/*" onChange={(ev) => { const f = ev.target.files?.[0]; ev.target.value = ""; if (f) fill(e, f); }} />
                      </label>
                    )}
                    {on && !editing && <span className="handle" onPointerDown={(ev) => down(ev, e, "resize")} />}
                  </div>
                );
              })}
              {guides.x && <span className="guide v" />}
              {guides.y && <span className="guide hz" />}
            </div>
            <p className="muted center">اضغط على أي عنصر واسحبه، وانقر مرتين على النص لتكتب فيه.</p>
          </div>

          <div className="glass pad">
            <div className="thumbs">
              {design.slides.map((s, k) => (
                <button key={s.id} aria-pressed={k === i} aria-label={`الشريحة ${k + 1}`} onClick={() => { setIndex(k); setSel(""); }}>
                  <canvas ref={(cv) => { if (fontsReady) paint(cv, s, 0.16, design); }} />
                </button>
              ))}
            </div>
            <div className="row">
              <button className="btn small" onClick={() => slidesOp((s) => (s.splice(i + 1, 0, copy(s[i])), s), i + 1)}>كرّر الشريحة</button>
              <button className="btn small" onClick={() => slidesOp((s) => (s.splice(i + 1, 0, { id: eid(), bg: "bg", els: [] }), s), i + 1)}>شريحة فارغة</button>
              <button className="btn small" disabled={i === 0} onClick={() => shift(-1)}>قدّمها</button>
              <button className="btn small" disabled={i === design.slides.length - 1} onClick={() => shift(1)}>أخّرها</button>
              <button className="btn small danger" disabled={design.slides.length < 2} onClick={() => slidesOp((s) => (s.splice(i, 1), s), Math.max(0, i - 1))}>احذفها</button>
            </div>
          </div>
        </div>

        <aside className="glass pad stack panel">
          {el ? (
            <>
              {kit.sidebar && <button className="btn small" style={{ justifySelf: "start" }} onClick={() => setSel("")}>رجوع للمحتوى</button>}
              <h2>{el.type === "text" ? "النص" : el.type === "image" ? "الصورة" : "الشكل"}</h2>
              {el.type === "text" && (
                <>
                  <textarea aria-label="محتوى النص" rows={4} value={el.text} onFocus={checkpoint} onChange={(e) => patchEl(el.id, { text: e.target.value }, false)} />
                  <div className="row">
                    <select aria-label="الخط" style={{ width: "auto" }} value={el.font ?? "body"} onChange={(e) => patchEl(el.id, { font: e.target.value as El["font"] })}><option value="head">خط العناوين</option><option value="body">خط النص</option></select>
                    <select aria-label="السماكة" style={{ width: "auto" }} value={el.weight ?? 500} onChange={(e) => patchEl(el.id, { weight: Number(e.target.value) })}><option value={400}>خفيف</option><option value={500}>عادي</option><option value={700}>عريض</option><option value={800}>ثقيل</option></select>
                  </div>
                  <div className="seg">{([["right", "يمين"], ["center", "وسط"], ["left", "يسار"]] as const).map(([a, l]) => <button key={a} aria-pressed={(el.align ?? "right") === a} onClick={() => patchEl(el.id, { align: a })}>{l}</button>)}</div>
                  {range("حجم الخط", "size", 16, 380, 2, 40)}
                  {range("تباعد الأسطر", "lh", 1, 2.4, 0.05, 1.6)}
                </>
              )}
              {el.type === "image" && el.src !== "logo" && (
                <label className="btn">{el.src ? "بدّل الصورة" : "ارفع صورة"}<input type="file" hidden accept="image/*" onChange={(e) => { upload(e.target.files?.[0], (id) => patchEl(el.id, { src: id, opacity: 1 })); e.target.value = ""; }} /></label>
              )}
              {el.type === "image" && <label className="row muted"><input type="checkbox" style={{ width: "auto" }} checked={!!el.contain} onChange={(e) => patchEl(el.id, { contain: e.target.checked })} />إظهار الصورة كاملة بدون قص</label>}
              {isLogo(el) && (
                <div className="stack">
                  <p className="muted">موازنة الشعار</p>
                  <div className="row">
                    {([["أعلى اليمين", "right", true], ["أعلى اليسار", "left", true], ["أسفل اليمين", "right", false], ["أسفل اليسار", "left", false]] as const).map(([l, side, top]) => <button key={l} className="btn small" onClick={() => corner(side, top)}>{l}</button>)}
                  </div>
                  <label className="field">حجم الشعار<input type="range" min={30} max={320} value={el.h} onPointerDown={checkpoint} onChange={(e) => resizeLogo(Number(e.target.value), false)} /></label>
                  {slide.els.some((e) => isLogo(e) && e.id !== el.id) && <button className="btn small" onClick={() => resizeLogo(slide.els.find((e) => isLogo(e) && e.id !== el.id)!.h)}>بارتفاع الشعار الآخر</button>}
                </div>
              )}
              <div><p className="muted">اللون</p>{swatches(el.fill, (v) => patchEl(el.id, { fill: v }))}</div>
              {(el.type === "rect" || el.type === "image") && range("استدارة الزوايا", "radius", 0, 540, 2, 0)}
              {range("الشفافية", "opacity", 0.05, 1, 0.05, 1)}
              {range("الدوران", "rot", -180, 180, 1, 0)}
              <div className="nums">
                {([["x", "أفقي"], ["y", "رأسي"], ["w", "العرض"], ["h", "الارتفاع"]] as const).map(([k, l]) => (
                  <label key={k} className="field">{l}<input type="number" value={Math.round(el[k])} onChange={(e) => patchEl(el.id, { [k]: Number(e.target.value) })} /></label>
                ))}
              </div>
              <div className="row">
                <button className="btn small" onClick={() => layer("front")}>للأمام كلياً</button>
                <button className="btn small" onClick={() => layer("up")}>خطوة للأمام</button>
                <button className="btn small" onClick={() => layer("down")}>خطوة للخلف</button>
                <button className="btn small" onClick={() => layer("back")}>للخلف كلياً</button>
                <button className="btn small" onClick={duplicate}>كرّر</button>
                <button className="btn small danger" onClick={remove}>احذف</button>
              </div>
            </>
          ) : kit.sidebar ? (
            <>
              <h2>محتوى الشريحة</h2>
              {design.manual !== false && <p className="muted">عدّلت الشرائح يدوياً، فلن تتبع الحقول حتى تضغط «حدّث من المحتوى».</p>}
              {kit.sidebar}
              <details>
                <summary>خلفية الشريحة</summary>
                <div className="stack">
                  {swatches(slide.bg, (v) => patchSlide((s) => ({ ...s, bg: v, bgImage: undefined })))}
              <div className="row">
                <label className="btn small">صورة خلفية<input type="file" hidden accept="image/*" onChange={(e) => { upload(e.target.files?.[0], (id) => patchSlide((s) => ({ ...s, bgImage: id }))); e.target.value = ""; }} /></label>
                {slide.bgImage && <button className="btn small" onClick={() => patchSlide((s) => ({ ...s, bgImage: undefined }))}>أزل الصورة</button>}
                <button className="btn small" onClick={() => change((d) => ({ ...d, slides: d.slides.map((s) => ({ ...s, bg: slide.bg, bgImage: slide.bgImage })) }))}>طبّقها على الكل</button>
              </div>
                </div>
              </details>
            </>
          ) : (
            <>
              <h2>خلفية الشريحة</h2>
              {swatches(slide.bg, (v) => patchSlide((s) => ({ ...s, bg: v, bgImage: undefined })))}
              <div className="row">
                <label className="btn small">صورة خلفية<input type="file" hidden accept="image/*" onChange={(e) => { upload(e.target.files?.[0], (id) => patchSlide((s) => ({ ...s, bgImage: id }))); e.target.value = ""; }} /></label>
                {slide.bgImage && <button className="btn small" onClick={() => patchSlide((s) => ({ ...s, bgImage: undefined }))}>أزل الصورة</button>}
                <button className="btn small" onClick={() => change((d) => ({ ...d, slides: d.slides.map((s) => ({ ...s, bg: slide.bg, bgImage: slide.bgImage })) }))}>طبّقها على الكل</button>
              </div>
              <h2>محتوى الشريحة</h2>
              <ul className="layers">
                {slide.els.filter((e) => e.type === "text" || e.type === "image").map((e) => (
                  <li key={e.id}><button className="btn small" onClick={() => setSel(e.id)}>{e.type === "text" ? e.text?.slice(0, 34) || "نص فارغ" : e.src === "logo" ? "الشعار" : "صورة"}</button></li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </div>

      <div className="glass pad row between">
        <button className="btn small" onClick={() => { if (confirm("إعادة التوليد من المحتوى تمسح تعديلاتك على الشرائح. متابعة؟")) regenerate(design.family, design.mode); }}>حدّث من المحتوى</button>
        <span className="muted" role="status">{status}</span>
        <div className="row">
          <button className="btn small" onClick={() => exportAll("png")}>هذه الشريحة</button>
          <button className="btn small" onClick={() => exportAll("zip")}>كل الصور</button>
          <button className="btn primary" onClick={() => exportAll("pdf")}>نزّل PDF</button>
          <button className="btn" title="ملف قابل للتعديل: استورده في كانفا" onClick={() => exportAll("pptx")}>لكانفا (PPTX)</button>
        </div>
      </div>
    </div>
  );
}

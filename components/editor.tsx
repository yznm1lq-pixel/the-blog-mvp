"use client";

// محرر النشرة بالأقسام. يقرأ ويكتب النص نفسه الذي تستخدمه الشرائح والوكلاء.
import { useEffect, useRef, useState } from "react";
import { parseBlocks, serialize, type Block, type BlockType } from "@/lib/blocks";
import { saveImage, useImages } from "@/lib/media";
import type { Brand } from "@/lib/types";

const KINDS: [BlockType, string][] = [["p", "فقرة"], ["h", "عنوان"], ["list", "قائمة"], ["quote", "اقتباس"], ["image", "صورة"], ["hr", "فاصل"]];
const HINTS: Record<BlockType, string> = {
  p: "اكتب الفقرة…", h: "عنوان القسم", list: "كل سطر عنصر", quote: "جملة تستحق أن تبرز", image: "وصف الصورة", hr: "",
};

function Auto({ value, onChange, ...rest }: { value: string; onChange: (v: string) => void } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange">) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const t = ref.current;
    if (t) { t.style.height = "0"; t.style.height = `${t.scrollHeight}px`; }
  }, [value]);
  return <textarea ref={ref} rows={1} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />;
}

export function Editor({ title, body, brand, onTitle, onBody }: { title: string; body: string; brand: Brand; onTitle: (v: string) => void; onBody: (v: string) => void }) {
  const [blocks, setBlocks] = useState<Block[]>(() => parseBlocks(body));
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const sent = useRef(body);
  const images = useImages(blocks.map((b) => b.src ?? "").filter(Boolean));

  // تغيير من خارج المحرر (وكيل أو تبويب آخر)
  useEffect(() => {
    if (body !== sent.current) { sent.current = body; setBlocks(parseBlocks(body)); }
  }, [body]);

  const commit = (next: Block[]) => {
    setBlocks(next);
    sent.current = serialize(next);
    onBody(sent.current);
  };
  const patch = (i: number, p: Partial<Block>) => commit(blocks.map((b, k) => (k === i ? { ...b, ...p } : b)));
  const insert = (at: number, type: BlockType) => commit([...blocks.slice(0, at), { id: Math.random().toString(36).slice(2), type, text: "" }, ...blocks.slice(at)]);
  const swap = (i: number, by: number) => {
    const next = [...blocks];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    commit(next);
  };

  async function pick(i: number, file?: File) {
    if (!file) return;
    try { patch(i, { src: await saveImage(file) }); setError(""); }
    catch { setError("تعذّرت قراءة الصورة. جرّب PNG أو JPG."); }
  }

  const adder = (at: number) => (
    <div className="adder">
      {KINDS.map(([t, l]) => <button key={t} type="button" onClick={() => insert(at, t)}>+ {l}</button>)}
    </div>
  );

  const words = body.replace(/!\[[^\]]*\]\([^)]*\)/g, "").split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;
  const outline = blocks.filter((b) => b.type === "h" && b.text);

  return (
    <div className="writer">
      <section className="glass sheet">
        <div className="row between">
          <div className="seg">
            <button aria-pressed={!preview} onClick={() => setPreview(false)}>تحرير</button>
            <button aria-pressed={preview} onClick={() => setPreview(true)}>معاينة كما تصل للقارئ</button>
          </div>
          <span className="muted">{words} كلمة، قراءة {Math.max(1, Math.round(words / 180))} دقيقة. يُحفظ تلقائياً.</span>
        </div>
        {preview ? (
          <article className="mail" style={{ "--p": brand.roles.primary, "--a": brand.roles.accent, "--i": brand.roles.ink, "--s": brand.roles.soft, fontFamily: brand.bodyFont } as React.CSSProperties}>
            <header>{brand.logo ? <img src={brand.logo} alt={brand.name} /> : <b>{brand.name}</b>}<span>{brand.tagline}</span></header>
            <h2 style={{ fontFamily: brand.headFont }}>{title}</h2>
            {blocks.map((b) =>
              b.type === "h" ? <h3 key={b.id} style={{ fontFamily: brand.headFont }}>{b.text}</h3>
              : b.type === "list" ? <ul key={b.id}>{b.text.split("\n").filter(Boolean).map((t, k) => <li key={k}>{t}</li>)}</ul>
              : b.type === "quote" ? <blockquote key={b.id}>{b.text}</blockquote>
              : b.type === "hr" ? <hr key={b.id} />
              : b.type === "image" ? (b.src && images[b.src] ? <figure key={b.id}><img src={images[b.src].src} alt={b.text} /><figcaption>{b.text}</figcaption></figure> : null)
              : <p key={b.id}>{b.text}</p>,
            )}
            <footer>{brand.name} {brand.handle && <bdi dir="ltr">{brand.handle}</bdi>}</footer>
          </article>
        ) : (
          <div className="doc">
            <Auto className="doc-title" aria-label="عنوان النشرة" placeholder="عنوان النشرة" value={title} onChange={onTitle} />
            {blocks.map((b, i) => (
              <div key={b.id} className={`blk ${b.type}`} id={`blk-${b.id}`}>
                <div className="tools">
                  <button aria-label="للأعلى" disabled={!i} onClick={() => swap(i, -1)}>↑</button>
                  <button aria-label="للأسفل" disabled={i === blocks.length - 1} onClick={() => swap(i, 1)}>↓</button>
                  <button aria-label="احذف القسم" onClick={() => commit(blocks.filter((_, k) => k !== i))}>×</button>
                </div>
                {b.type === "hr" ? <hr /> : b.type === "image" ? (
                  <div className="stack">
                    <label className="drop-zone">
                      {b.src && images[b.src] ? <img src={images[b.src].src} alt={b.text} /> : <span>اضغط لرفع صورة</span>}
                      <input type="file" hidden accept="image/*" onChange={(e) => { pick(i, e.target.files?.[0]); e.target.value = ""; }} />
                    </label>
                    <input aria-label="وصف الصورة" placeholder={HINTS.image} value={b.text} onChange={(e) => patch(i, { text: e.target.value.replace(/[\[\]]/g, "") })} />
                  </div>
                ) : <Auto aria-label={KINDS.find((k) => k[0] === b.type)![1]} placeholder={HINTS[b.type]} value={b.text} onChange={(v) => patch(i, { text: b.type === "h" ? v.replace(/\n/g, " ") : v })} />}
              </div>
            ))}
            <p className="muted">{blocks.length ? "أضف قسماً:" : "ابدأ بأول قسم:"}</p>
            {adder(blocks.length)}
            <p className="muted" role="status">{error}</p>
          </div>
        )}
      </section>
      <aside className="glass pad stack outline">
        <h3>فهرس النشرة</h3>
        {outline.length ? outline.map((b) => <button key={b.id} onClick={() => { setPreview(false); requestAnimationFrame(() => document.getElementById(`blk-${b.id}`)?.scrollIntoView({ block: "center", behavior: "smooth" })); }}>{b.text}</button>) : <p className="muted">أضف عناوين ليظهر الفهرس.</p>}
        <h3>قبل الإرسال</h3>
        <ul className="checks">
          {([["عنوان واضح", title.trim().length > 8], ["150 كلمة على الأقل", words >= 150], ["عناوين فرعية", outline.length > 0], ["صورة", blocks.some((b) => b.type === "image" && b.src)]] as const).map(([l, ok]) => <li key={l} data-ok={ok}>{l}</li>)}
        </ul>
      </aside>
    </div>
  );
}

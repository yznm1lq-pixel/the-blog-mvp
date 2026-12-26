"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { analyze } from "@/lib/analyze";
import { assess, deriveRoles, extractSwatches, type Swatch } from "@/lib/color";
import { renderSlide, SIZES } from "@/lib/design";
import { FONTS, loadFonts } from "@/lib/fonts";
import { loadImage, saveImage, shrink, useImages } from "@/lib/media";
import { useStore } from "@/lib/store";
import { pagesFrom } from "@/lib/files";
import { inspire, mergeDNA, readDNA, type Style } from "@/lib/style";
import { buildDesign, FAMILIES, FIELDS } from "@/lib/templates";
import type { Brand, Roles } from "@/lib/types";

const TONES = ["رسمية", "ودّية", "ملهمة", "تعليمية", "جريئة", "هادئة", "تحليلية", "مرحة"];
const ROLE_LABELS: [keyof Roles, string, string][] = [
  ["primary", "الأساسي", "العناوين والمساحات الكبيرة"],
  ["secondary", "الثاني", "الأشكال والعلامات"],
  ["accent", "التمييز", "اللمسات الصغيرة"],
  ["ink", "الداكن", "النص، وخلفية الوضع الداكن"],
  ["bg", "الخلفية", "خلفية الوضع الفاتح"],
  ["soft", "الفاتح", "الخطوط والبطاقات"],
];

async function swatchesOf(dataUrl: string): Promise<Swatch[]> {
  const img = await loadImage(dataUrl);
  const k = Math.min(1, 160 / Math.max(img.naturalWidth, img.naturalHeight));
  const cv = document.createElement("canvas");
  cv.width = Math.max(1, Math.round(img.naturalWidth * k));
  cv.height = Math.max(1, Math.round(img.naturalHeight * k));
  const c = cv.getContext("2d")!;
  c.drawImage(img, 0, 0, cv.width, cv.height);
  return extractSwatches(c.getImageData(0, 0, cv.width, cv.height).data);
}

async function pixelsOf(file: Blob) {
  const img = await loadImage(await shrink(file, 1600));
  const cv = document.createElement("canvas");
  cv.width = 270;
  cv.height = Math.max(1, Math.round((270 * img.naturalHeight) / img.naturalWidth));
  const c = cv.getContext("2d")!;
  c.drawImage(img, 0, 0, cv.width, cv.height);
  return { data: c.getImageData(0, 0, cv.width, cv.height).data, width: cv.width, height: cv.height };
}

/** معاينة قالب خاص: غلاف وشريحة قائمة */
function StylePreview({ style, brand }: { style: Style; brand: Brand }) {
  const refs = useRef<(HTMLCanvasElement | null)[]>([]);
  useEffect(() => {
    let live = true;
    Promise.all([loadFonts(brand.headFont, brand.bodyFont), brand.logo ? loadImage(brand.logo).catch(() => undefined) : undefined]).then(([, logo]) => {
      if (!live) return;
      const text = "هكذا يظهر محتواكم.\n\n## ما نقدمه\n- محتوى منتظم\n- هوية ثابتة\n- جمهور يعرفكم";
      const d = buildDesign(`style:${style.id}`, "عنوان منشوركم القادم", text, brand);
      const list = [d.slides[0], d.slides.find((s) => s.els.some((e) => e.text === "محتوى منتظم")) ?? d.slides[1]];
      list.forEach((s, k) => {
        const cv = refs.current[k], c = cv?.getContext("2d");
        if (!cv || !c) return;
        const { w, h } = SIZES[d.size];
        cv.width = w * 0.25; cv.height = h * 0.25; c.scale(0.25, 0.25);
        renderSlide(c, s, { brand, mode: d.mode, w, h, images: { logo } });
      });
    });
    return () => { live = false; };
  }, [style, brand]);
  return <div className="row">{[0, 1].map((k) => <canvas key={k} ref={(cv) => { refs.current[k] = cv; }} aria-label={style.name} />)}</div>;
}

/** القالب الناتج من منشور سابق، بنص تجريبي */
function Processed({ id, brand, image }: { id: string; brand: Brand; image?: HTMLImageElement }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    loadFonts(brand.headFont, brand.bodyFont).then(() => {
      const cv = ref.current, c = cv?.getContext("2d");
      if (!cv || !c || !image) return;
      const d = buildDesign(`sample:${id}`, "عنوان منشوركم الجديد", "نص", brand);
      const { w, h } = SIZES[d.size];
      cv.width = w * 0.25; cv.height = h * 0.25; c.scale(0.25, 0.25);
      renderSlide(c, d.slides[0], { brand, mode: d.mode, w, h, images: { [id]: image } });
    });
  }, [id, brand, image]);
  return <canvas ref={ref} aria-label="القالب الناتج" />;
}

function Preview({ brand }: { brand: Brand }) {
  const refs = useRef<(HTMLCanvasElement | null)[]>([]);
  const [logo, setLogo] = useState<HTMLImageElement>();
  useEffect(() => {
    if (brand.logo) loadImage(brand.logo).then(setLogo, () => setLogo(undefined));
    else setLogo(undefined);
  }, [brand.logo]);
  useEffect(() => {
    let live = true;
    loadFonts(brand.headFont, brand.bodyFont).then(() => {
      if (!live) return;
      const sample = `${brand.about || "هنا يظهر نص نشرتكم بخطكم وألوانكم."}\n\n## ما نقدمه\n- محتوى منتظم\n- هوية ثابتة\n- جمهور يعرفكم`;
      const d = buildDesign(FAMILIES[0].id, brand.tagline || "أول منشور بهويتكم", sample, brand);
      const list = [d.slides[0], d.slides.find((s) => s.els.some((e) => e.text === "محتوى منتظم")) ?? d.slides[1], d.slides[d.slides.length - 1]];
      list.forEach((s, k) => {
        const cv = refs.current[k], c = cv?.getContext("2d");
        if (!cv || !c) return;
        const { w, h } = SIZES[d.size];
        cv.width = w * 0.3; cv.height = h * 0.3; c.scale(0.3, 0.3);
        renderSlide(c, s, { brand, mode: d.mode, w, h, images: { logo } });
      });
    });
    return () => { live = false; };
  }, [brand, logo]);
  return <div className="preview">{[0, 1, 2].map((k) => <canvas key={k} ref={(cv) => { refs.current[k] = cv; }} />)}</div>;
}

export default function BrandPage() {
  const { brand, set } = useStore();
  const router = useRouter();
  const [welcome, setWelcome] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const samples = useImages(brand.samples);
  useEffect(() => setWelcome(!brand.configured), []); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (patch: Partial<Brand>) => set((s) => ({ ...s, brand: { ...s.brand, ...patch } }));

  async function uploadLogo(file?: File) {
    if (!file) return;
    try {
      const logo = await shrink(file.type === "image/svg+xml" ? file : new Blob([file], { type: "image/png" }), 500);
      const sw = await swatchesOf(logo);
      const roles = deriveRoles(sw, brand.roles);
      update({ logo, roles, palette: sw.map((s) => s.hex), theme: "brand" });
      setNotes(assess(sw, roles));
      setMsg("");
    } catch {
      setMsg("تعذّرت قراءة الشعار. ارفعه بصيغة PNG أو JPG أو SVG.");
    }
  }

  const [busy, setBusy] = useState(false);

  /** يقرأ كل الصفحات (صور أو PDF) ويستخرج بصمتها */
  async function readFiles(files: File[]) {
    const pages: Blob[] = [];
    const dnas = [];
    let failed = 0;
    for (const f of files.slice(0, 12)) {
      try {
        for (const page of await pagesFrom(f)) {
          const px = await pixelsOf(page);
          pages.push(page);
          dnas.push(readDNA(px.data, px.width, px.height));
        }
      } catch {
        failed++;
      }
    }
    setMsg(failed ? "تعذّرت قراءة أحد الملفات. المقبول: PNG وJPG وPDF." : "");
    return { pages, dnas };
  }

  async function uploadPrevious(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    try {
      const { pages, dnas } = await readFiles(files);
      if (!dnas.length) return;
      const style: Style = { id: `own-${Date.now()}`, name: `قالب ${brand.name.trim() || "جهتكم"}`, kind: "own", dna: mergeDNA(dnas) };
      set((s) => ({ ...s, brand: { ...s.brand, styles: [style, ...(s.brand.styles ?? []).filter((x) => x.kind !== "own")] } }));
      for (const page of pages.slice(0, 6 - brand.samples.length)) {
        const px = await pixelsOf(page);
        const info = analyze(px.data, px.width, px.height);
        const id = await saveImage(page);
        set((s) => ({ ...s, brand: { ...s.brand, samples: [...s.brand.samples, id], sampleInfo: { ...s.brand.sampleInfo, [id]: info } } }));
      }
    } catch {
      setMsg("تعذّر حفظ الصفحات. جرّب ملفاً أصغر.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadInspiration(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    try {
      const { dnas } = await readFiles(files);
      if (!dnas.length) return;
      const list: Style[] = inspire(dnas[0].motif ? dnas[0] : mergeDNA(dnas)).map((dna, k) => ({ id: `in-${Date.now()}-${k}`, name: `مستلهم ${k + 1}`, kind: "inspired", dna }));
      set((s) => ({ ...s, brand: { ...s.brand, styles: [...(s.brand.styles ?? []).filter((x) => x.kind === "own"), ...list] } }));
    } finally {
      setBusy(false);
    }
  }

  const picker = (label: string, use: (f: File[]) => void) => (
    <label className="drop-zone small" aria-busy={busy}>
      <span>{busy ? "نقرأ الملفات…" : label}</span>
      <input type="file" hidden multiple disabled={busy} accept="image/png,image/jpeg,image/webp,application/pdf" onChange={(e) => { use([...(e.target.files ?? [])]); e.target.value = ""; }} />
    </label>
  );

  const checks = [brand.name, brand.field, brand.tagline, brand.about, brand.audience, brand.tone.length, brand.logo, brand.handle];
  const done = Math.round((checks.filter(Boolean).length / checks.length) * 100);

  const finish = () => {
    update({ configured: true });
    router.push("/dashboard");
  };

  return (
    <>
      <div className="pagehead">
        <div>
          <h1>{welcome ? "نبدأ بهويتكم" : "هوية الجهة"}</h1>
          <p className="muted">كل شريحة ونشرة تُبنى على ما تعبّئه هنا.</p>
        </div>
        <div className="row">
          {welcome && <button className="btn" onClick={finish}>تخطَّ الآن</button>}
          <button className="btn primary" disabled={!brand.name.trim()} onClick={finish}>{welcome ? "احفظ وابدأ" : "تم"}</button>
        </div>
      </div>
      <div className="meter" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${done}%` }} /><span>اكتمال الهوية {done}%</span></div>

      <section className="glass pad row between">
        <div><h2>ألوان المنصة</h2><p className="muted">اختر «هويتنا» لتتلون المنصة كلها بألوانكم وخطوطكم وشعاركم.</p></div>
        <div className="seg">
          <button aria-pressed={brand.theme !== "brand"} onClick={() => update({ theme: "house" })}>المدونة</button>
          <button aria-pressed={brand.theme === "brand"} onClick={() => update({ theme: "brand" })}>هويتنا</button>
        </div>
      </section>

      <section className="glass pad stack">
        <h2>الشعار والألوان</h2>
        <div className="row">
          <label className="drop-zone">
            {brand.logo ? <img src={brand.logo} alt="شعار الجهة" /> : <span>ارفع الشعار ونستخرج منه الهوية اللونية</span>}
            <input type="file" hidden accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => { uploadLogo(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {brand.logo && <button className="btn small" onClick={() => { update({ logo: "" }); setNotes([]); }}>أزل الشعار</button>}
          {notes.length > 0 && <ul className="assess">{notes.map((n) => <li key={n}>{n}</li>)}</ul>}
        </div>
        <p className="muted">ألوان الهوية. اضغط على اللون لتعرف رمزه، ثم وزّعه على الأدوار تحت.</p>
        <div className="row">
          {brand.palette.map((c, k) => (
            <span key={`${c}-${k}`} className="chip">
              <input type="color" aria-label={`اللون ${k + 1}`} value={c} onChange={(e) => update({ palette: brand.palette.map((x, j) => (j === k ? e.target.value : x)) })} />
              <bdi dir="ltr">{c}</bdi>
              <button aria-label={`احذف ${c}`} onClick={() => update({ palette: brand.palette.filter((_, j) => j !== k) })}>×</button>
            </span>
          ))}
          {brand.palette.length < 10 && <button className="btn small" onClick={() => update({ palette: [...brand.palette, "#888888"] })}>+ لون</button>}
        </div>
      </section>

      <section className="glass pad stack">
        <h2>توزيع الألوان</h2>
        <div className="roles">
          {ROLE_LABELS.map(([key, label, use]) => (
            <div key={key} className="role">
              <input type="color" aria-label={label} value={brand.roles[key]} onChange={(e) => update({ roles: { ...brand.roles, [key]: e.target.value } })} />
              <div><b>{label}</b><p className="muted">{use}</p></div>
              <div className="swatches">
                {brand.palette.map((c, k) => <button key={`${c}-${k}`} aria-label={`اجعل ${c} ${label}`} aria-pressed={brand.roles[key] === c} style={{ background: c }} onClick={() => update({ roles: { ...brand.roles, [key]: c } })} />)}
              </div>
            </div>
          ))}
        </div>
        <Preview brand={brand} />
      </section>

      <section className="glass pad fields">
        <h2 className="wide">عن الجهة</h2>
        <label className="field">اسم الجهة<input value={brand.name} onChange={(e) => update({ name: e.target.value })} /></label>
        <label className="field">المجال<select value={brand.field} onChange={(e) => update({ field: e.target.value })}>{FIELDS.map((f) => <option key={f}>{f}</option>)}</select></label>
        <label className="field">العبارة التعريفية<input maxLength={70} value={brand.tagline} onChange={(e) => update({ tagline: e.target.value })} /></label>
        <label className="field">المعرّف في الشبكات<input dir="ltr" value={brand.handle} onChange={(e) => update({ handle: e.target.value })} /></label>
        <label className="field wide">الموقع<input dir="ltr" type="url" placeholder="https://" value={brand.website} onChange={(e) => update({ website: e.target.value })} /></label>
        <label className="field wide">وش تقدمون؟<textarea rows={3} value={brand.about} onChange={(e) => update({ about: e.target.value })} /></label>
        <label className="field wide">من جمهوركم؟<textarea rows={2} value={brand.audience} onChange={(e) => update({ audience: e.target.value })} /></label>
        <fieldset className="wide tones">
          <legend>نبرة الصوت</legend>
          {TONES.map((t) => (
            <button type="button" key={t} aria-pressed={brand.tone.includes(t)} onClick={() => update({ tone: brand.tone.includes(t) ? brand.tone.filter((x) => x !== t) : [...brand.tone, t] })}>{t}</button>
          ))}
        </fieldset>
        <label className="field wide">كلمات أو أساليب تتجنبونها<input value={brand.avoid} onChange={(e) => update({ avoid: e.target.value })} /></label>
      </section>

      <section className="glass pad fields">
        <h2 className="wide">الخطوط</h2>
        {([["headFont", "خط العناوين"], ["bodyFont", "خط النص"]] as const).map(([k, l]) => (
          <label key={k} className="field">{l}
            <select value={brand[k]} onChange={(e) => update({ [k]: e.target.value })}>{FONTS.map((f) => <option key={f}>{f}</option>)}</select>
            <span style={{ fontFamily: brand[k], fontSize: 24, color: "var(--ink)", fontWeight: k === "headFont" ? 800 : 400 }}>محتوى يشبهكم</span>
          </label>
        ))}
      </section>

      <section className="glass pad stack">
        <div>
          <h2>قوالبكم الخاصة</h2>
          <p className="muted">ملفاتكم تُقرأ على جهازكم. المقبول: صور وPDF (صدّر العرض التقديمي PDF أولاً).</p>
        </div>
        <div className="uploads">
          <div className="stack">
            <b>من محتواكم السابق</b>
            <p className="muted">ارفعوا منشورات أو ملفات قديمة، ونستخرج منها قالباً باسم الجهة: الخلفية والألوان ومكان العنوان والشعار.</p>
            {picker("+ ارفع المحتوى السابق", uploadPrevious)}
          </div>
          <div className="stack">
            <b>من مصدر إلهام</b>
            <p className="muted">ارفعوا أي شي يلهمكم: تصميم، منظر، قماش، مبنى. من التصميم نأخذ تكوينه، ومن الصورة ألوانها واتجاه خطوطها، ونطلع ثلاث نسخ بشعاركم.</p>
            {picker("+ ارفع مصدر الإلهام", uploadInspiration)}
          </div>
        </div>
        <div className="row" style={{ alignItems: "start" }}>
          {(brand.styles ?? []).map((st) => (
            <figure key={st.id} className="sample">
              <StylePreview style={st} brand={brand} />
              <figcaption><b>{st.name}</b></figcaption>
              <button className="btn small danger" onClick={() => update({ styles: brand.styles!.filter((x) => x.id !== st.id) })}>أزله</button>
            </figure>
          ))}
        </div>
        {brand.samples.length > 0 && <div><b>اكتبوا فوق منشوراتكم نفسها</b><p className="muted">نمسح النص القديم من وسط الصفحة ونبقي الأطراف. أدق ما يكون مع الخلفيات السادة.</p></div>}
        <div className="row" style={{ alignItems: "start" }}>
          {brand.samples.map((id) => {
            const info = brand.sampleInfo[id];
            return (
              <figure key={id} className="sample">
                <div className="row">
                  {samples[id] && <img src={samples[id].src} alt="المنشور الأصلي" />}
                  <Processed id={id} brand={brand} image={samples[id]} />
                </div>
                <figcaption className="muted">{!info ? "خلفية كما هي" : !info.flat ? "خلفية مزدحمة: النص على بطاقة" : info.keep ? "التصميم كما هو" : "مُسح النص القديم"}</figcaption>
                <div className="row">
                  {info?.flat && <button className="btn small" onClick={() => update({ sampleInfo: { ...brand.sampleInfo, [id]: { ...info, keep: !info.keep } } })}>{info.keep ? "امسح النص القديم" : "أبقِ التصميم كما هو"}</button>}
                  <button className="btn small danger" onClick={() => update({ samples: brand.samples.filter((x) => x !== id) })}>أزله</button>
                </div>
              </figure>
            );
          })}
        </div>
        <p role="status" className="muted">{msg}</p>
        <div className="row"><button className="btn primary" disabled={!brand.name.trim()} onClick={finish}>{welcome ? "احفظ وابدأ" : "تم"}</button></div>
      </section>
    </>
  );
}

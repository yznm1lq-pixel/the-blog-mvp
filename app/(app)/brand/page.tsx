"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { assess, deriveRoles, extractSwatches, type Swatch } from "@/lib/color";
import { renderSlide, SIZES } from "@/lib/design";
import { FONTS, loadFonts } from "@/lib/fonts";
import { loadImage, saveImage, shrink, useImages } from "@/lib/media";
import { useStore } from "@/lib/store";
import { buildDesign, familyFor, FIELDS } from "@/lib/templates";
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
      const d = buildDesign(familyFor(brand.field).id, brand.tagline || "أول منشور بهويتكم", sample, brand);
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
      update({ logo, roles, palette: sw.map((s) => s.hex) });
      setNotes(assess(sw, roles));
      setMsg("");
    } catch {
      setMsg("تعذّرت قراءة الشعار. ارفعه بصيغة PNG أو JPG أو SVG.");
    }
  }

  async function uploadSamples(files: FileList | null) {
    if (!files) return;
    const added: string[] = [];
    for (const f of [...files].slice(0, 6 - brand.samples.length)) {
      try { added.push(await saveImage(f)); } catch { setMsg("إحدى الصور لم تُقرأ. ارفع التصاميم كصور PNG أو JPG."); }
    }
    if (added.length) set((s) => ({ ...s, brand: { ...s.brand, samples: [...s.brand.samples, ...added] } }));
  }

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
          <h2>تصاميمكم السابقة</h2>
          <p className="muted">ارفع حتى 6 صور من شرائحكم. تظهر في معرض القوالب باسم «قالبكم» وتصير خلفية تكتبون فوقها. يُفضّل خلفية بدون نص.</p>
        </div>
        <div className="row">
          {brand.samples.map((id) => (
            <figure key={id} className="sample">
              {samples[id] && <img src={samples[id].src} alt="تصميم سابق" />}
              <button className="btn small danger" onClick={() => update({ samples: brand.samples.filter((x) => x !== id) })}>أزله</button>
            </figure>
          ))}
          {brand.samples.length < 6 && <label className="drop-zone small"><span>+ أضف صوراً</span><input type="file" hidden multiple accept="image/*" onChange={(e) => { uploadSamples(e.target.files); e.target.value = ""; }} /></label>}
        </div>
        <p role="status" className="muted">{msg}</p>
        <div className="row"><button className="btn primary" disabled={!brand.name.trim()} onClick={finish}>{welcome ? "احفظ وابدأ" : "تم"}</button></div>
      </section>
    </>
  );
}

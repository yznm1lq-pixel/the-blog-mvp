"use client";

// بناء هوية الجهة داخل الموقع: خطوط مرفوعة، ألوان، ومعاينة حية
import { useEffect, useState } from "react";
import { contrast, extractSwatches } from "@/lib/color";
import { FONTS } from "@/lib/fonts";
import { FONT_LIMIT, fontFamily, loadOwnFonts, MAX_COLORS, MAX_FONTS, PALETTES, suggest } from "@/lib/identity";
import { loadImage, mediaData, put } from "@/lib/media";
import type { Identity } from "@/lib/rowad";
import { rolesOf } from "@/lib/spaces";

type Colors = NonNullable<Identity["colors"]>;
const FIELDS: [keyof Colors, string][] = [["primary", "الأساسي"], ["secondary", "الثاني"], ["accent", "المساند"], ["ink", "النص"], ["bg", "الخلفية"]];

export function IdentityBuilder({ who, change }: { who: Identity; change: (p: Partial<Identity>) => void }) {
  const [msg, setMsg] = useState("");
  const [logo, setLogo] = useState("");
  const own = who.fonts ?? [];
  const roles = rolesOf(who);
  const extra = who.extra ?? [];
  const mark = who.logo !== "logo" ? who.logo : who.logoLight !== "logo" ? who.logoLight : "";
  useEffect(() => { loadOwnFonts(own); }, [own.map((f) => f.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (mark) mediaData(mark).then((d) => setLogo(d ?? ""), () => setLogo("")); else setLogo(""); }, [mark]);

  const color = (key: keyof Colors, value: string) => change({ colors: { ...who.colors!, [key]: value } });

  async function fromLogo() {
    try {
      const img = await loadImage(logo);
      const cv = document.createElement("canvas");
      cv.width = cv.height = 120;
      const c = cv.getContext("2d")!;
      c.drawImage(img, 0, 0, 120, 120);
      change({ colors: suggest(extractSwatches(c.getImageData(0, 0, 120, 120).data)) });
      setMsg("اقترحنا ألواناً من شعارك. عدّل اللي ما يعجبك.");
    } catch {
      setMsg("ما قدرنا نقرأ ألوان الشعار.");
    }
  }

  async function upload(file?: File) {
    if (!file) return;
    const name = file.name.replace(/\.[^.]+$/, "").slice(0, 40);
    if (!/\.(woff2?|ttf|otf)$/i.test(file.name)) return setMsg("ملف الخط لازم يكون woff أو woff2 أو ttf أو otf.");
    if (file.size > FONT_LIMIT) return setMsg("ملف الخط أكبر من 2 ميجا.");
    const id = "m" + Math.random().toString(36).slice(2, 10).padEnd(8, "0");
    try {
      const data = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
      await new FontFace(fontFamily(id), `url(${data})`).load();
      await put(id, data);
      change({ fonts: [...own, { id, name }], font: own.length ? who.font : fontFamily(id) });
      setMsg(`أضفنا «${name}».`);
    } catch {
      setMsg("ملف الخط ما انقرأ. جرّب ملفاً ثانياً.");
    }
  }
  function remove(id: string) {
    const gone = fontFamily(id);
    change({ fonts: own.filter((f) => f.id !== id), ...(who.font === gone ? { font: "Changa" } : {}), ...(who.bodyFont === gone ? { bodyFont: undefined } : {}) });
  }

  const fontSelect = (label: string, value: string, set: (v: string) => void) => (
    <label className="field">{label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {own.length > 0 && <optgroup label="خطوطك">{own.map((f) => <option key={f.id} value={fontFamily(f.id)}>{f.name}</option>)}</optgroup>}
        <optgroup label="خطوط جاهزة">{FONTS.map((f) => <option key={f}>{f}</option>)}</optgroup>
      </select>
    </label>
  );

  return (
    <>
      <h2>الخطوط</h2>
      <div className="fields">
        {fontSelect("خط العناوين", who.font, (v) => change({ font: v }))}
        {fontSelect("خط النصوص", who.bodyFont ?? who.font, (v) => change({ bodyFont: v }))}
      </div>
      <div className="row">
        {own.length < MAX_FONTS && <label className="btn small primary">ارفع خطك<input type="file" hidden accept=".woff,.woff2,.ttf,.otf" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} /></label>}
        {own.map((f) => <span key={f.id} className="chip">{f.name} <button type="button" className="btn small" aria-label={`احذف خط ${f.name}`} onClick={() => remove(f.id)}>احذف</button></span>)}
      </div>

      <h2>الألوان</h2>
      {who.colors ? (
        <>
          <div className="row">
            {PALETTES.map((p) => (
              <button type="button" key={p.name} className="btn small palette" onClick={() => { change({ colors: p.colors }); setMsg(""); }}>
                <span aria-hidden="true">{[p.colors.primary, p.colors.secondary, p.colors.accent!, p.colors.bg!].map((c, i) => <i key={i} style={{ background: c }} />)}</span>{p.name}
              </button>
            ))}
            {logo && <button type="button" className="btn small primary" onClick={fromLogo}>اقترح من شعاري</button>}
          </div>
          <div className="swatches">
            {FIELDS.map(([key, label]) => (
              <label key={key} className="field">{label}<input type="color" value={who.colors![key] ?? roles[key]} onChange={(e) => color(key, e.target.value)} /><bdi dir="ltr" className="muted">{who.colors![key] ?? roles[key]}</bdi></label>
            ))}
          </div>
          <div className="row">
            {extra.map((c, i) => (
              <span key={i} className="extra">
                <input type="color" aria-label={`لون إضافي ${i + 1}`} value={c} onChange={(e) => change({ extra: extra.map((x, j) => (j === i ? e.target.value : x)) })} />
                <button type="button" className="btn small" aria-label={`احذف اللون الإضافي ${i + 1}`} onClick={() => change({ extra: extra.filter((_, j) => j !== i) })}>×</button>
              </span>
            ))}
            {extra.length < MAX_COLORS && <button type="button" className="btn small" onClick={() => change({ extra: [...extra, roles.secondary] })}>أضف لوناً</button>}
          </div>
          {contrast(roles.ink, roles.bg) < 4.5 && <p className="notice">لون النص ضعيف على الخلفية، وبيصعب قراءته.</p>}
        </>
      ) : <p className="muted">ألوان أكاديمية رواد معتمدة وثابتة.</p>}

      <h2>معاينة الهوية</h2>
      <div className="id-preview" style={{ background: roles.bg, color: roles.ink }}>
        {logo && <img src={logo} alt="" />}
        <h3 style={{ fontFamily: `"${who.font}"`, color: roles.primary }}>{who.name || "اسم الجهة"}</h3>
        <p style={{ fontFamily: `"${who.bodyFont ?? who.font}"` }}>هكذا تطلع عناوينك ونصوصك بخطك وألوانك.</p>
        <div className="row">
          {[roles.primary, roles.secondary, roles.accent, ...extra].map((c, i) => <i key={i} style={{ background: c }} />)}
          <small dir="ltr">{who.handle}</small><small>{who.hashtag}</small>
        </div>
      </div>
      <p role="status" className="muted">{msg}</p>
    </>
  );
}

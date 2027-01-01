"use client";

import { useCallback, useEffect, useState } from "react";
import { StudioView } from "@/components/studio";
import { deriveRoles, extractSwatches } from "@/lib/color";
import type { Design } from "@/lib/design";
import { FONTS } from "@/lib/fonts";
import { loadImage, mediaData, saveImage } from "@/lib/media";
import { buildRowad, ROWAD, SAMPLE, TEMPLATES, type Content, type Identity } from "@/lib/rowad";
import { defaultBrand } from "@/lib/seed";

const KEY = "rowad-media:v1";
type Saved = { identity: Identity; content: Content; design?: Design };

/** هل خلفية الصورة شفافة (مفرغة)؟ نفحص زاويتيها العلويتين */
async function isCutout(id: string) {
  const img = await loadImage((await mediaData(id))!);
  const cv = document.createElement("canvas");
  cv.width = cv.height = 20;
  const g = cv.getContext("2d")!;
  g.drawImage(img, 0, 0, 20, 20);
  return [0, 19].every((x) => g.getImageData(x, 0, 1, 1).data[3] < 40);
}

/** يولّد خلفيتين بألوان هوية مرفوعة، بنفس روح خلفيات الأكاديمية */
async function backgrounds(primary: string, secondary: string) {
  const make = async (paint: (c: CanvasRenderingContext2D) => void) => {
    const cv = document.createElement("canvas");
    cv.width = 1080; cv.height = 1350;
    paint(cv.getContext("2d")!);
    return saveImage(await new Promise<Blob>((res) => cv.toBlob((b) => res(b!), "image/jpeg", 0.9)));
  };
  const glow = await make((c) => {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, 1080, 1350);
    const g = c.createRadialGradient(1010, 1230, 0, 1010, 1230, 600);
    g.addColorStop(0, secondary + "66"); g.addColorStop(0.55, secondary + "40"); g.addColorStop(1, secondary + "00");
    c.fillStyle = g; c.fillRect(0, 0, 1080, 1350);
  });
  const grad = await make((c) => {
    const g = c.createLinearGradient(0, 0, 1080, 1350);
    g.addColorStop(0, secondary); g.addColorStop(0.35, primary); g.addColorStop(0.75, secondary); g.addColorStop(1, primary);
    c.fillStyle = g; c.fillRect(0, 0, 1080, 1350);
  });
  return { glow, grad, grad2: grad };
}

export default function RowadMedia() {
  const [state, setState] = useState<Saved | null>(null);
  const [status, setStatus] = useState("");
  const [round, setRound] = useState(0);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
      if (s?.identity?.roles && s.content) return setState(s);
    } catch {}
    setState({ identity: ROWAD, content: SAMPLE });
  }, []);
  useEffect(() => {
    if (!state) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { setStatus("مساحة المتصفح ممتلئة، فلن يُحفظ آخر تعديل."); }
  }, [state]);

  const identity = useCallback((p: Partial<Identity>) => setState((s) => s && { ...s, identity: { ...s.identity, ...p } }), []);
  const content = (p: Partial<Content>) => setState((s) => s && { ...s, content: { ...s.content, ...p } });
  const saveDesign = useCallback((_: string, p: { design: Design }) => setState((s) => s && { ...s, design: p.design }), []);

  if (!state) return <div className="boot" role="status">لحظة…</div>;
  const { identity: who, content: c, design } = state;
  const brand = { ...defaultBrand(), name: who.name, handle: who.handle, tagline: who.hashtag, logo: who.logo, roles: who.roles, palette: [who.roles.primary, who.roles.secondary, "#ffffff", who.roles.ink], headFont: who.font, bodyFont: who.font };

  async function uploadLogo(file?: File) {
    if (!file) return;
    setStatus("نقرأ الهوية…");
    try {
      const data = await mediaData(await saveImage(file));
      const img = await loadImage(data!);
      const cv = document.createElement("canvas");
      cv.width = 200; cv.height = Math.max(1, Math.round((200 * img.naturalHeight) / img.naturalWidth));
      const g = cv.getContext("2d")!;
      g.drawImage(img, 0, 0, cv.width, cv.height);
      const roles = { ...deriveRoles(extractSwatches(g.getImageData(0, 0, cv.width, cv.height).data), who.roles), bg: "#ffffff" };
      // صورة صغيرة تُحفظ مع الإعدادات
      identity({ logo: data!, roles, ...(await backgrounds(roles.primary, roles.secondary)) });
      setRound((r) => r + 1);
      setStatus("طبّقنا ألوان الشعار على القوالب. عدّلها إن شئت.");
    } catch {
      setStatus("تعذّرت قراءة الشعار. جرّب PNG أو JPG.");
    }
  }

  const field = (label: string, key: keyof Content, wide = false) => (
    <label className={`field${wide ? " wide" : ""}`}>{label}<input value={String(c[key] ?? "")} onChange={(e) => content({ [key]: e.target.value })} /></label>
  );

  return (
    <main className="rowad" style={{ "--p": who.roles.primary, "--ink": who.roles.ink, "--a": who.roles.secondary, "--soft": who.roles.soft, "--line": who.roles.soft, "--head": `"${who.font}"`, "--body": `"${who.font}"` } as React.CSSProperties}>
      <header className="row between">
        <div><h1>رواد ميديا</h1><p className="muted">ارفع الهوية، اكتب المحتوى، واختر القالب.</p></div>
        {who.logo && <img src={who.logo} alt={who.name} />}
      </header>

      <section className="glass pad stack">
        <h2>الهوية</h2>
        <div className="row">
          <label className="btn primary">ارفع شعاراً<input type="file" hidden accept="image/*" onChange={(e) => { uploadLogo(e.target.files?.[0]); e.target.value = ""; }} /></label>
          <button className="btn" onClick={() => { identity(ROWAD); setRound((r) => r + 1); setStatus("رجعنا لهوية الأكاديمية."); }}>هوية أكاديمية رواد</button>
          {([["primary", "الأساسي"], ["secondary", "الثاني"], ["ink", "النص"]] as const).map(([k, l]) => (
            <label key={k} className="color"><input type="color" value={who.roles[k]} onChange={(e) => identity({ roles: { ...who.roles, [k]: e.target.value, ...(k === "secondary" ? { accent: e.target.value } : {}) } })} />{l}</label>
          ))}
          <span className="muted" role="status">{status}</span>
        </div>
        <div className="fields">
          <label className="field">اسم الجهة<input value={who.name} onChange={(e) => identity({ name: e.target.value })} /></label>
          <label className="field">الحساب<input dir="ltr" value={who.handle} onChange={(e) => identity({ handle: e.target.value })} /></label>
          <label className="field">الوسم<input value={who.hashtag} onChange={(e) => identity({ hashtag: e.target.value })} /></label>
          <label className="field">الخط<select value={who.font} onChange={(e) => identity({ font: e.target.value })}>{FONTS.map((f) => <option key={f}>{f}</option>)}</select></label>
        </div>
      </section>

      <section className="glass pad stack">
        <h2>المحتوى</h2>
        <div className="fields">
          {field("العنوان", "title", true)}
          {field("التصنيف (كيف؟ / ورشة عمل)", "tag")}
          {field("المقدّم أو الكاتب", "presenter")}
          <label className="field wide">المتن<textarea rows={12} value={c.body} onChange={(e) => content({ body: e.target.value })} /></label>
          <p className="muted wide">ابدأ عنوان النقطة بـ ## ، والقائمة بـ - ، والاقتباس بـ &gt; .</p>
        </div>
        <details>
          <summary>تفاصيل الإعلان والصورة</summary>
          <div className="fields">
            {field("نبذة المقدّم", "bio", true)}
            {field("التاريخ", "date")}
            {field("الوقت", "time")}
            {field("المكان", "place")}
            <div className="row">
              <label className="btn small">{c.photo ? "بدّل الصورة" : "ارفع صورة"}<input type="file" hidden accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { const photo = await saveImage(f); content({ photo, cut: await isCutout(photo) }); } catch { setStatus("تعذّرت قراءة الصورة."); } }} /></label>
              {c.photo && <button className="btn small" onClick={() => content({ photo: "" })}>أزلها</button>}
            </div>
          </div>
        </details>
      </section>

      <StudioView
        key={round}
        brand={brand}
        updateItem={saveDesign}
        item={{ id: "rowad", title: c.title, body: c.body, design }}
        kit={{
          choices: TEMPLATES,
          build: (family, size, mode) => buildRowad(family, c, who, size, mode),
          title: "القوالب",
          hint: "كل معاينة بمحتواك وهويتك. اختر قالباً ثم عدّل أي عنصر فيه. بعد تغيير المحتوى اضغط «حدّث من المحتوى».",
        }}
      />
      <p className="muted center">عملك محفوظ في هذا المتصفح فقط.</p>
    </main>
  );
}

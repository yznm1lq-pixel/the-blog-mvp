"use client";

// شعار نصي بلا خلفية: يرفع المستخدم خطه، ويكتب اسم البرنامج، وينزّله PNG شفافة
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { trim } from "@/lib/cutout";
import { loadFonts, FONTS } from "@/lib/fonts";
import { mediaData, put, saveImage } from "@/lib/media";
import { ROLES, ROWAD, SAMPLE } from "@/lib/rowad";

const KEY = "rowad-wordmark:v1", FONT_ID = "rowad-font";
const COLORS = [ROLES.primary, ROLES.secondary, ROLES.ink, "#ffffff"];
type Mark = "none" | "right" | "left";
type Settings = { name: string; sub: string; font: string; fontName: string; color: string; subColor: string; subScale: number; mark: Mark };
const START: Settings = { name: "رحلة ريادي", sub: "أكاديمية رُوّاد", font: "Changa", fontName: "", color: ROLES.primary, subColor: ROLES.ink, subScale: 0.34, mark: "right" };
const UPLOADED = "UploadedFont";

/** يسجّل الخط المرفوع ليستعمله الرسم */
async function register(data: string) {
  const face = new FontFace(UPLOADED, await (await fetch(data)).arrayBuffer());
  await face.load();
  document.fonts.forEach((f) => { if (f.family === UPLOADED) document.fonts.delete(f); });
  document.fonts.add(face);
}

function draw(s: Settings): HTMLCanvasElement {
  const size = 260, small = Math.round(size * s.subScale), pad = 120;
  const font = (px: number) => `800 ${px}px "${s.font}"`;
  const probe = document.createElement("canvas").getContext("2d")!;
  const width = (t: string, px: number) => { probe.font = font(px); return probe.measureText(t).width; };
  const text = Math.max(width(s.name, size), width(s.sub, small), 10);
  const markW = s.mark === "none" ? 0 : size * 0.72;
  const cv = document.createElement("canvas");
  cv.width = Math.min(6000, Math.ceil(text + markW + pad * 2));
  cv.height = Math.ceil(size * 1.7 + (s.sub ? small * 1.8 : 0) + pad * 2);
  const c = cv.getContext("2d")!;
  c.direction = "rtl"; c.textAlign = "center"; c.textBaseline = "middle";
  const center = pad + (s.mark === "left" ? markW : 0) + text / 2;
  c.font = font(size); c.fillStyle = s.color; c.fillText(s.name, center, pad + size * 0.85);
  if (s.sub) { c.font = font(small); c.fillStyle = s.subColor; c.fillText(s.sub, center, pad + size * 1.7 + small * 0.7); }
  if (markW) {
    // مثلث الأكاديمية بجانب الاسم، يشير نحوه
    const h = size * 0.62, w = h * 0.9, x = s.mark === "right" ? center + text / 2 + size * 0.14 : center - text / 2 - size * 0.14 - w, y = pad + size * 0.85 - h / 2;
    const p: [number, number][] = s.mark === "right" ? [[x + w, y], [x, y + h / 2], [x + w, y + h]] : [[x, y], [x + w, y + h / 2], [x, y + h]];
    c.beginPath(); c.moveTo((p[2][0] + p[0][0]) / 2, (p[2][1] + p[0][1]) / 2);
    for (let k = 0; k < 3; k++) c.arcTo(...p[k], ...p[(k + 1) % 3], h * 0.12);
    c.closePath(); c.fillStyle = ROLES.secondary; c.fill();
  }
  return trim(cv);
}

const toBlob = (cv: HTMLCanvasElement) => new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/png"));
/** اسم ملف آمن من اسم البرنامج */
const fileName = (name: string) => `${name.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "logo"}.png`;

export default function Wordmark() {
  const [s, setS] = useState<Settings | null>(null);
  const [dark, setDark] = useState(false);
  const [status, setStatus] = useState("");
  const [fontRound, setFontRound] = useState(0);
  const preview = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    (async () => {
      let saved = START;
      try { saved = { ...START, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch {}
      if (saved.fontName) {
        const data = await mediaData(FONT_ID).catch(() => undefined);
        if (data) await register(data).catch(() => {});
        else saved = { ...saved, font: START.font, fontName: "" };
      }
      setS(saved);
    })();
  }, []);

  useEffect(() => {
    if (!s) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
    let live = true;
    (s.font === UPLOADED ? Promise.resolve() : loadFonts(s.font)).finally(() => {
      const cv = preview.current;
      if (!live || !cv) return;
      try {
        const out = draw(s);
        cv.width = out.width; cv.height = out.height;
        cv.getContext("2d")!.drawImage(out, 0, 0);
      } catch {
        cv.width = cv.height = 0; // لا نص بعد
      }
    });
    return () => { live = false; };
  }, [s, fontRound]);

  if (!s) return <div className="boot" role="status">لحظة…</div>;
  const set = (p: Partial<Settings>) => setS({ ...s, ...p });

  async function upload(file?: File) {
    if (!file) return;
    try {
      const data = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
      await register(data);
      await put(FONT_ID, data);
      set({ font: UPLOADED, fontName: file.name });
      setFontRound((n) => n + 1);
      setStatus("الخط جاهز. إن لم يتغير الشكل فالخط لا يدعم العربية.");
    } catch {
      setStatus("تعذّرت قراءة الخط. ارفع ملف TTF أو OTF أو WOFF.");
    }
  }

  async function download() {
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await toBlob(draw(s!)));
      a.download = fileName(s!.name);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      setStatus(`نزل الملف باسم «${fileName(s!.name)}».`);
    } catch {
      setStatus("اكتب اسم البرنامج أولاً.");
    }
  }

  async function useInDesigns() {
    try {
      const programLogo = await saveImage(await toBlob(draw(s!)));
      const saved = JSON.parse(localStorage.getItem("rowad-media:v2") ?? "null") ?? { identity: ROWAD, content: SAMPLE };
      localStorage.setItem("rowad-media:v2", JSON.stringify({ ...saved, content: { ...saved.content, program: s!.name, programLogo } }));
      setStatus("أضفناه لقالب «رحلة ريادي».");
    } catch {
      setStatus("تعذّرت الإضافة. اكتب الاسم وجرّب مرة ثانية.");
    }
  }

  const colors = (label: string, value: string, pick: (v: string) => void) => (
    <div><p className="muted">{label}</p><div className="swatches">
      {COLORS.map((c) => <button key={c} aria-label={c} aria-pressed={value === c} style={{ background: c }} onClick={() => pick(c)} />)}
      <input type="color" aria-label={`${label}: لون مخصص`} value={value} onChange={(e) => pick(e.target.value)} />
    </div></div>
  );

  return (
    <main className="rowad" style={{ "--p": ROLES.primary, "--ink": ROLES.ink, "--a": ROLES.secondary, "--soft": ROLES.soft, "--line": ROLES.soft, "--head": '"Changa"', "--body": '"Changa"' } as React.CSSProperties}>
      <header className="row between">
        <a className="sitename" href="/"><span className="drop" />المدونة</a>
        <Link className="btn small" href="/rowad">مصمم الشرائح</Link>
      </header>
      <section className="glass pad stack">
        <h1>شعار نصي بلا خلفية</h1>
        <div className={`wordmark${dark ? " dark" : ""}`}><canvas ref={preview} role="img" aria-label={`شعار ${s.name}`} /></div>
        <button className="btn small" aria-pressed={dark} onClick={() => setDark(!dark)}>{dark ? "عاينه على فاتح" : "عاينه على داكن"}</button>
        <div className="fields">
          <label className="field">اسم البرنامج<input value={s.name} maxLength={40} onChange={(e) => set({ name: e.target.value })} /></label>
          <label className="field">سطر ثانٍ (اختياري)<input value={s.sub} maxLength={60} onChange={(e) => set({ sub: e.target.value })} /></label>
          <label className="field">الخط<select value={s.font} onChange={(e) => set({ font: e.target.value })}>
            {s.fontName && <option value={UPLOADED}>{s.fontName}</option>}
            {FONTS.map((f) => <option key={f}>{f}</option>)}
          </select></label>
          <div className="field">خطكم<label className="btn">ارفع ملف الخط<input type="file" hidden accept=".ttf,.otf,.woff,.woff2" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} /></label></div>
          {colors("لون الاسم", s.color, (color) => set({ color }))}
          {colors("لون السطر الثاني", s.subColor, (subColor) => set({ subColor }))}
          <label className="field">حجم السطر الثاني<input type="range" min={0.2} max={0.6} step={0.02} value={s.subScale} onChange={(e) => set({ subScale: Number(e.target.value) })} /></label>
          <label className="field">المثلث<select value={s.mark} onChange={(e) => set({ mark: e.target.value as Mark })}><option value="right">يمين الاسم</option><option value="left">يسار الاسم</option><option value="none">بدون</option></select></label>
        </div>
        <div className="row">
          <button className="btn primary" onClick={download}>نزّل PNG بلا خلفية</button>
          <button className="btn" onClick={useInDesigns}>استخدمه في «رحلة ريادي»</button>
          <span className="muted" role="status">{status}</span>
        </div>
      </section>
    </main>
  );
}

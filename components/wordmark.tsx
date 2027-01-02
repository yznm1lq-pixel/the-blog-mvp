"use client";

// شعار نصي بلا خلفية: يرفع المستخدم خطه، ويكتب اسم البرنامج، وينزّله PNG شفافة
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { trim } from "@/lib/cutout";
import { loadFonts, FONTS } from "@/lib/fonts";
import { loadLogos, logoId, MAX_ON_PAGE, storeLogos, type SavedLogo, type TextLogo } from "@/lib/logos";
import { loadImage, mediaData, put, saveImage } from "@/lib/media";
import { loadState } from "@/lib/rowad-state";
import { rolesOf, SPACES, spaceKeys, type SpaceId } from "@/lib/spaces";
import { ensureFont } from "@/lib/studio-cloud";
import type { Session } from "@/components/gate";

type Settings = TextLogo;
const SYMBOLS: [Settings["symbol"], string][] = [["none", "بدون رمز"], ["triangle", "مثلث"], ["dot", "دائرة"], ["ring", "حلقة"], ["spark", "نجمة رباعية"], ["chevron", "سهم"], ["line", "خط تحت الاسم"], ["custom", "رمز أرفعه"]];
const UPLOADED = "UploadedFont";

/** يسجّل الخط المرفوع ليستعمله الرسم */
async function register(data: string) {
  const face = new FontFace(UPLOADED, await (await fetch(data)).arrayBuffer());
  await face.load();
  document.fonts.forEach((f) => { if (f.family === UPLOADED) document.fonts.delete(f); });
  document.fonts.add(face);
}

/** يرسم الرمز داخل مربع */
function symbol(c: CanvasRenderingContext2D, s: Settings, img: HTMLImageElement | null, x: number, y: number, d: number) {
  c.fillStyle = c.strokeStyle = s.symbolColor;
  c.lineJoin = c.lineCap = "round";
  const cx = x + d / 2, cy = y + d / 2, right = s.side === "right";
  c.beginPath();
  if (s.symbol === "custom") {
    if (!img) return;
    const k = Math.min(d / img.naturalWidth, d / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
    c.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  } else if (s.symbol === "triangle") {
    // يشير نحو الاسم
    const p: [number, number][] = right ? [[x + d, y], [x, cy], [x + d, y + d]] : [[x, y], [x + d, cy], [x, y + d]];
    c.moveTo((p[2][0] + p[0][0]) / 2, (p[2][1] + p[0][1]) / 2);
    for (let k = 0; k < 3; k++) c.arcTo(...p[k], ...p[(k + 1) % 3], d * 0.12);
    c.closePath(); c.fill();
  } else if (s.symbol === "dot") {
    c.arc(cx, cy, d * 0.36, 0, Math.PI * 2); c.fill();
  } else if (s.symbol === "ring") {
    c.lineWidth = d * 0.17; c.arc(cx, cy, d * 0.38, 0, Math.PI * 2); c.stroke();
  } else if (s.symbol === "spark") {
    c.moveTo(cx, y);
    c.quadraticCurveTo(cx, cy, x + d, cy); c.quadraticCurveTo(cx, cy, cx, y + d);
    c.quadraticCurveTo(cx, cy, x, cy); c.quadraticCurveTo(cx, cy, cx, y);
    c.fill();
  } else if (s.symbol === "chevron") {
    c.lineWidth = d * 0.2;
    const tip = right ? x + d * 0.25 : x + d * 0.75, back = right ? x + d * 0.75 : x + d * 0.25;
    c.moveTo(back, y + d * 0.12); c.lineTo(tip, cy); c.lineTo(back, y + d * 0.88); c.stroke();
  }
}

function draw(s: Settings, img: HTMLImageElement | null): HTMLCanvasElement {
  const size = 260, small = Math.round(size * s.subScale), pad = 120;
  const font = (px: number) => `800 ${px}px "${s.font}"`;
  const probe = document.createElement("canvas").getContext("2d")!;
  const width = (t: string, px: number) => { probe.font = font(px); return probe.measureText(t).width; };
  const name = width(s.name, size);
  const text = Math.max(name, width(s.sub, small), 10);
  const beside = !["none", "line"].includes(s.symbol) && (s.symbol !== "custom" || !!img);
  const mark = size * 0.62, gap = size * 0.16, markW = beside ? mark + gap : 0;
  const under = s.symbol === "line" ? size * 0.22 : 0;
  const cv = document.createElement("canvas");
  cv.width = Math.min(6000, Math.ceil(text + markW + pad * 2));
  cv.height = Math.ceil(size * 1.7 + under + (s.sub ? small * 1.8 : 0) + pad * 2);
  const c = cv.getContext("2d")!;
  c.direction = "rtl"; c.textAlign = "center"; c.textBaseline = "middle";
  const center = pad + (beside && s.side === "left" ? markW : 0) + text / 2;
  c.font = font(size); c.fillStyle = s.color; c.fillText(s.name, center, pad + size * 0.85);
  if (under) { c.fillStyle = s.symbolColor; c.fillRect(center - name * 0.3, pad + size * 1.7, name * 0.6, size * 0.08); }
  if (s.sub) { c.font = font(small); c.fillStyle = s.subColor; c.fillText(s.sub, center, pad + size * 1.7 + under + small * 0.7); }
  if (beside) symbol(c, s, img, s.side === "right" ? center + text / 2 + gap : center - text / 2 - gap - mark, pad + size * 0.85 - mark / 2, mark);
  return trim(cv);
}

const toBlob = (cv: HTMLCanvasElement) => new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/png"));
/** اسم ملف آمن من اسم البرنامج */
const fileName = (name: string) => `${name.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "logo"}.png`;

export function Wordmark({ space, session }: { space: SpaceId; session: Session }) {
  const keys = spaceKeys(space);
  const roles = rolesOf(loadState(space).identity);
  const COLORS = [roles.primary, roles.secondary, roles.ink, "#ffffff"];
  // الشعار نص فقط، والرمز إضافة اختيارية
  const START: Settings = { name: SPACES[space].program, sub: "", font: "Changa", fontName: "", color: roles.primary, subColor: roles.ink, subScale: 0.34, symbol: "none", side: "right", symbolColor: roles.secondary, symbolSrc: "" };
  const [s, setS] = useState<Settings | null>(null);
  const [dark, setDark] = useState(false);
  const [status, setStatus] = useState("");
  const [fontRound, setFontRound] = useState(0);
  const preview = useRef<HTMLCanvasElement>(null);
  const [logos, setLogos] = useState<SavedLogo[]>([]);
  const [editing, setEditing] = useState("");
  const [mark, setMark] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    (async () => {
      let saved = START;
      const list = loadLogos(keys.logos);
      const target = list.find((l) => l.id === new URLSearchParams(location.search).get("edit") && l.text);
      try { saved = { ...START, ...JSON.parse(localStorage.getItem(keys.wordmark) ?? "{}") }; } catch {}
      if (target?.text) { saved = { ...START, ...target.text }; setEditing(target.id); }
      setLogos(list);
      if (saved.fontName) {
        await ensureFont(space).catch(() => {});
        const data = await mediaData(keys.font).catch(() => undefined);
        if (data) await register(data).catch(() => {});
        else saved = { ...saved, font: START.font, fontName: "" };
      }
      setS(saved);
    })();
  }, []);

  const symbolSrc = s?.symbol === "custom" ? s.symbolSrc : "";
  useEffect(() => {
    let live = true;
    setMark(null);
    if (symbolSrc) mediaData(symbolSrc).then((d) => (d ? loadImage(d) : null)).then((i) => { if (live) setMark(i); }, () => {});
    return () => { live = false; };
  }, [symbolSrc]);

  useEffect(() => {
    if (!s) return;
    try { localStorage.setItem(keys.wordmark, JSON.stringify(s)); } catch {}
    let live = true;
    (s.font === UPLOADED ? Promise.resolve() : loadFonts(s.font)).finally(() => {
      const cv = preview.current;
      if (!live || !cv) return;
      try {
        const out = draw(s, mark);
        cv.width = out.width; cv.height = out.height;
        cv.getContext("2d")!.drawImage(out, 0, 0);
      } catch {
        cv.width = cv.height = 0; // لا نص بعد
      }
    });
    return () => { live = false; };
  }, [s, fontRound, mark]);

  if (!s) return <div className="boot" role="status">لحظة…</div>;
  const set = (p: Partial<Settings>) => setS({ ...s, ...p });

  async function upload(file?: File) {
    if (!file) return;
    try {
      const data = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
      await register(data);
      await put(keys.font, data);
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
      a.href = URL.createObjectURL(await toBlob(draw(s!, mark)));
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
      const programLogo = await saveImage(await toBlob(draw(s!, mark)));
      const saved = loadState(space);
      saved.contents.session = { ...saved.contents.session, program: s!.name, programLogo };
      localStorage.setItem(keys.state, JSON.stringify(saved));
      setStatus("أضفناه لقالب محطات الضيف.");
    } catch {
      setStatus("تعذّرت الإضافة. اكتب الاسم وجرّب مرة ثانية.");
    }
  }

  /** يحفظ شعاراً جديداً، أو يحدّث المفتوح للتعديل */
  async function save(id: string) {
    try {
      const out = draw(s!, mark);
      const src = await saveImage(await toBlob(out));
      const entry: SavedLogo = { id: id || logoId(), name: s!.name, src, ratio: out.width / out.height, text: s! };
      const current = loadLogos(keys.logos);
      const next = current.some((l) => l.id === entry.id) ? current.map((l) => (l.id === entry.id ? entry : l)) : [...current, entry];
      if (!storeLogos(keys.logos, next)) return setStatus("تعذّر الحفظ في هذا المتصفح.");
      setLogos(next);
      setEditing(entry.id);
      // الشعار الجديد يظهر في القوالب مباشرة ما دام هناك متسع
      let shown = !!id;
      if (!id) {
        const state = loadState(space), selected = state.marks.selected.filter((x) => next.some((l) => l.id === x));
        if (selected.length < MAX_ON_PAGE) {
          localStorage.setItem(keys.state, JSON.stringify({ ...state, marks: { ...state.marks, selected: [...selected, entry.id] } }));
          shown = true;
        }
      }
      setStatus(id ? `حدّثنا «${entry.name}».` : `حفظنا «${entry.name}»${shown ? " وأضفناه للقوالب." : ". فعّله من مصمم الشرائح."}`);
    } catch {
      setStatus("تعذّر الحفظ. اكتب الاسم وجرّب مرة ثانية.");
    }
  }

  async function uploadSymbol(file?: File) {
    if (!file) return;
    try { set({ symbol: "custom", symbolSrc: await saveImage(file) }); }
    catch { setStatus("تعذّرت قراءة الرمز. جرّب PNG أو SVG."); }
  }

  const open = (l: SavedLogo) => { setS({ ...START, ...l.text }); setEditing(l.id); setStatus(`تعدّل الآن «${l.name}».`); };
  const current = logos.find((l) => l.id === editing);
  const colors = (label: string, value: string, pick: (v: string) => void) => (
    <div><p className="muted">{label}</p><div className="swatches">
      {COLORS.map((c) => <button key={c} aria-label={c} aria-pressed={value === c} style={{ background: c }} onClick={() => pick(c)} />)}
      <input type="color" aria-label={`${label}: لون مخصص`} value={value} onChange={(e) => pick(e.target.value)} />
    </div></div>
  );

  return (
    <main className="rowad" style={{ "--p": roles.primary, "--ink": roles.ink, "--a": roles.secondary, "--soft": roles.soft, "--line": roles.soft, "--head": '"Changa"', "--body": '"Changa"' } as React.CSSProperties}>
      <header className="row between">
        <a className="sitename" href="/"><span className="drop" />المدونة</a>
        <div className="row">
          <span className="muted" role="status">{session.saved}</span>
          <Link className="btn small" href={`/${space}`}>مصمم الشرائح</Link>
        </div>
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
          <label className="field">رمز (اختياري)<select value={s.symbol} onChange={(e) => set({ symbol: e.target.value as Settings["symbol"] })}>{SYMBOLS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          {s.symbol !== "none" && s.symbol !== "line" && <label className="field">مكان الرمز<select value={s.side} onChange={(e) => set({ side: e.target.value as Settings["side"] })}><option value="right">يمين الاسم</option><option value="left">يسار الاسم</option></select></label>}
          {s.symbol !== "none" && s.symbol !== "custom" && colors("لون الرمز", s.symbolColor, (symbolColor) => set({ symbolColor }))}
          {s.symbol === "custom" && <div className="field">صورة الرمز<label className="btn">{s.symbolSrc ? "بدّل الرمز" : "ارفع الرمز"}<input type="file" hidden accept="image/*" onChange={(e) => { uploadSymbol(e.target.files?.[0]); e.target.value = ""; }} /></label></div>}
        </div>
        <div className="row">
          <button className="btn primary" onClick={download}>نزّل PNG بلا خلفية</button>
          {current && <button className="btn" onClick={() => save(current.id)}>حدّث «{current.name}»</button>}
          <button className="btn" onClick={() => save("")}>{current ? "احفظه شعاراً جديداً" : "احفظ في الشعارات"}</button>
          <button className="btn" onClick={useInDesigns}>استخدمه في محطات الضيف</button>
          <span className="muted" role="status">{status}</span>
        </div>
      </section>
      {logos.some((l) => l.text) && (
        <section className="glass pad stack">
          <h2>شعاراتك النصية المحفوظة</h2>
          <div className="row">{logos.filter((l) => l.text).map((l) => <button key={l.id} className="btn small" aria-pressed={l.id === editing} onClick={() => open(l)}>{l.name}</button>)}</div>
        </section>
      )}
    </main>
  );
}

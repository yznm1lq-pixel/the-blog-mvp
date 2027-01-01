"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { StudioView } from "@/components/studio";
import { cutout } from "@/lib/cutout";
import type { Design } from "@/lib/design";
import { FONTS } from "@/lib/fonts";
import { loadLogos, logoId as newLogoId, MAX_ON_PAGE, NO_MARKS, storeLogos, type Marks, type SavedLogo } from "@/lib/logos";
import { loadImage, mediaData, saveImage } from "@/lib/media";
import { buildRowad, ROLES, ROWAD, SAMPLE, TEMPLATES, type Content, type Identity, type Kind } from "@/lib/rowad";
import { defaultBrand } from "@/lib/seed";

const KEY = "rowad-media:v2";
type Saved = { identity: Identity; content: Content; design?: Design; marks?: Marks };

export default function RowadMedia() {
  const [state, setState] = useState<Saved | null>(null);
  const [status, setStatus] = useState("");
  const [round, setRound] = useState(0);
  const [logos, setLogos] = useState<SavedLogo[]>([]);
  useEffect(() => setLogos(loadLogos()), []);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
      if (saved?.identity && saved.content) return setState({ ...saved, identity: { ...ROWAD, ...saved.identity }, content: { ...SAMPLE, ...saved.content } });
    } catch {}
    setState({ identity: ROWAD, content: SAMPLE });
  }, []);
  useEffect(() => {
    if (!state) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { setStatus("مساحة المتصفح ممتلئة، فلن يُحفظ آخر تعديل."); }
  }, [state]);

  // الشعار الداكن يُرسم عنصراً باسم logo في المحرر، فنحتاج بياناته
  const logoId = state?.identity.logo;
  const [logoData, setLogoData] = useState("");
  useEffect(() => {
    if (logoId) mediaData(logoId).then((d) => setLogoData(d ?? ""), () => setLogoData(""));
  }, [logoId]);

  const identity = useCallback((p: Partial<Identity>) => setState((s) => s && { ...s, identity: { ...s.identity, ...p } }), []);
  const content = (p: Partial<Content>) => setState((s) => s && { ...s, content: { ...s.content, ...p } });
  const saveDesign = useCallback((_: string, p: { design: Design }) => setState((s) => s && { ...s, design: p.design }), []);

  if (!state) return <div className="boot" role="status">لحظة…</div>;
  const { identity: who, content: c, design } = state;
  const marks = { ...NO_MARKS, ...state.marks };
  const setMarks = (p: Partial<Marks>) => setState((s) => s && { ...s, marks: { ...NO_MARKS, ...s.marks, ...p } });
  function keep(next: SavedLogo[], done: string) {
    setLogos(next);
    setStatus(storeLogos(next) ? done : "تعذّر الحفظ في هذا المتصفح.");
  }
  /** يرفع شعاراً جديداً، أو يستبدل صورة شعار محفوظ */
  async function saveLogo(file?: File, id?: string) {
    if (!file) return;
    try {
      const src = await saveImage(file);
      const img = await loadImage((await mediaData(src))!);
      const ratio = img.naturalWidth / img.naturalHeight || 1;
      if (id) keep(logos.map((l) => (l.id === id ? { id, name: l.name, src, ratio } : l)), "حدّثنا الشعار. اضغط «حدّث من المحتوى» ليظهر في التصميم المفتوح.");
      else {
        const added = { id: newLogoId(), name: file.name.replace(/\.[^.]+$/, ""), src, ratio };
        keep([...logos, added], "حفظنا الشعار.");
        if (marks.selected.length < MAX_ON_PAGE) setMarks({ selected: [...marks.selected, added.id] });
      }
    } catch {
      setStatus("تعذّرت قراءة الشعار. جرّب PNG أو JPG.");
    }
  }
  const shownIds = marks.selected.filter((id) => logos.some((l) => l.id === id));
  const brand = { ...defaultBrand(), name: who.name, handle: who.handle, tagline: who.hashtag, logo: logoData, roles: ROLES, palette: [ROLES.primary, ROLES.secondary, "#ffffff", ROLES.ink], headFont: who.font, bodyFont: who.font };

  /** يبدل الهوية أو نوع التصميم ويرجع لمعرض القوالب */
  function restart(patch: (s: Saved) => Saved) {
    if (design && !confirm("سيُعاد بناء التصميم وتضيع تعديلاتك عليه. متابعة؟")) return;
    setState((s) => s && { ...patch(s), design: undefined });
    setRound((r) => r + 1);
  }

  async function uploadLogo(key: "logo" | "logoLight", file?: File) {
    if (!file) return;
    try {
      const src = await saveImage(file);
      restart((s) => ({ ...s, identity: { ...s.identity, [key]: src } }));
      setStatus("تم رفع الشعار.");
    } catch {
      setStatus("تعذّرت قراءة الشعار. جرّب PNG أو JPG.");
    }
  }

  const person = async (file: File) => saveImage(await cutout(file));

  async function photo(key: "photo" | "cover" | "hostPhoto", file?: File) {
    if (!file) return;
    setStatus(key !== "cover" ? "نفرّغ خلفية الصورة… أول مرة تأخذ وقتاً أطول." : "نرفع الصورة…");
    try {
      content({ [key]: key !== "cover" ? await person(file) : await saveImage(file) });
      setStatus("الصورة جاهزة. إن كان القالب مفتوحاً اضغط «حدّث من المحتوى».");
    } catch {
      setStatus("تعذّرت معالجة الصورة. جرّب صورة أوضح بصيغة PNG أو JPG.");
    }
  }

  const field = (label: string, key: "title" | "tag" | "presenter" | "closing" | "bio" | "event" | "date" | "time" | "place" | "host" | "hostBio" | "program", wide = false) => (
    <label className={`field${wide ? " wide" : ""}`}>{label}<input value={c[key]} onChange={(e) => content({ [key]: e.target.value })} /></label>
  );
  const picker = (key: "photo" | "cover" | "hostPhoto", label: string, hint: string) => (
    <div className="drop-slot">
      <b>{label}</b><span className="muted">{hint}</span>
      <div className="row">
        <label className="btn small primary">{c[key] ? "بدّلها" : "ارفع صورة"}<input type="file" hidden accept="image/*" onChange={(e) => { photo(key, e.target.files?.[0]); e.target.value = ""; }} /></label>
        {c[key] && <button className="btn small" onClick={() => content({ [key]: "" })}>أزلها</button>}
        {c[key] && <span className="chip">مرفوعة</span>}
      </div>
    </div>
  );
  const logoPicker = (key: "logo" | "logoLight", label: string, dark: boolean) => (
    <div className={`drop-slot${dark ? " dark" : ""}`}>
      <b>{label}</b>
      <LogoPreview src={who[key]} />
      <label className="btn small">ارفع<input type="file" hidden accept="image/*" onChange={(e) => { uploadLogo(key, e.target.files?.[0]); e.target.value = ""; }} /></label>
    </div>
  );

  return (
    <main className="rowad" style={{ "--p": ROLES.primary, "--ink": ROLES.ink, "--a": ROLES.secondary, "--soft": ROLES.soft, "--line": ROLES.soft, "--head": `"${who.font}"`, "--body": `"${who.font}"` } as React.CSSProperties}>
      <header className="row between">
        <a className="sitename" href="/"><span className="drop" />المدونة</a>
        <Link className="btn small" href="/rowad/logo">الشعارات النصية</Link>
      </header>

      <section className="glass pad stack">
        <div className="row between">
          <h2>الهوية</h2>
          <button className="btn small" onClick={() => restart((s) => ({ ...s, identity: ROWAD }))}>هوية أكاديمية رواد</button>
        </div>
        <div className="two-slots">
          {logoPicker("logo", "الشعار الداكن، للخلفيات الفاتحة", false)}
          {logoPicker("logoLight", "الشعار الفاتح، للخلفيات الداكنة", true)}
        </div>
        <div className="fields">
          <label className="field">اسم الجهة<input value={who.name} onChange={(e) => identity({ name: e.target.value })} /></label>
          <label className="field">الحساب<input dir="ltr" value={who.handle} onChange={(e) => identity({ handle: e.target.value })} /></label>
          <label className="field">الوسم<input value={who.hashtag} onChange={(e) => identity({ hashtag: e.target.value })} /></label>
          <label className="field">الخط<select value={who.font} onChange={(e) => identity({ font: e.target.value })}>{FONTS.map((f) => <option key={f}>{f}</option>)}</select></label>
        </div>
      </section>

      <section className="glass pad stack">
        <div className="row between">
          <h2>الشعارات المحفوظة</h2>
          <div className="row">
            <label className="btn small primary">ارفع شعاراً<input type="file" hidden accept="image/*" onChange={(e) => { saveLogo(e.target.files?.[0]); e.target.value = ""; }} /></label>
            <Link className="btn small" href="/rowad/logo">صمّم شعاراً نصياً</Link>
          </div>
        </div>
        <p className="muted">اختيارية. فعّل ما تريد ظهوره في القوالب، وبحد أقصى {MAX_ON_PAGE} شعارات.</p>
        {logos.length === 0 && <p className="muted">لا شعارات محفوظة بعد.</p>}
        <ul className="logo-list">
          {logos.map((l) => (
            <li key={l.id}>
              <div className="thumb"><LogoPreview src={l.src} /></div>
              <input aria-label="اسم الشعار" value={l.name} maxLength={40} onChange={(e) => keep(logos.map((x) => (x.id === l.id ? { ...x, name: e.target.value } : x)), "")} />
              <label className="check"><input type="checkbox" checked={shownIds.includes(l.id)} disabled={!shownIds.includes(l.id) && shownIds.length >= MAX_ON_PAGE} onChange={(e) => setMarks({ selected: e.target.checked ? [...shownIds, l.id] : shownIds.filter((x) => x !== l.id) })} />يظهر في القوالب</label>
              <div className="row">
                {l.text && <Link className="btn small" href={`/rowad/logo?edit=${l.id}`}>عدّل النص</Link>}
                <label className="btn small">استبدل الصورة<input type="file" hidden accept="image/*" onChange={(e) => { saveLogo(e.target.files?.[0], l.id); e.target.value = ""; }} /></label>
                <button className="btn small" onClick={() => { if (confirm(`حذف «${l.name}» من الشعارات المحفوظة؟`)) { keep(logos.filter((x) => x.id !== l.id), "حذفنا الشعار."); setMarks({ selected: shownIds.filter((x) => x !== l.id) }); } }}>احذف</button>
              </div>
            </li>
          ))}
        </ul>
        <div className="fields">
          <label className="field">مكان ظهورها<select value={marks.on} onChange={(e) => setMarks({ on: e.target.value as Marks["on"] })}><option value="ends">الغلاف والخاتمة</option><option value="all">كل الصفحات</option></select></label>
          <label className="check"><input type="checkbox" checked={!marks.hideOrg} onChange={(e) => setMarks({ hideOrg: !e.target.checked })} />أظهر شعار الجهة</label>
        </div>
      </section>

      <section className="glass pad stack">
        <div className="row between">
          <h2>المحتوى</h2>
          <div className="seg" role="group" aria-label="نوع التصميم">
            {([["image", "صورة"], ["slides", "شرائح"]] as [Kind, string][]).map(([k, l]) => <button key={k} aria-pressed={c.kind === k} onClick={() => c.kind !== k && restart((s) => ({ ...s, content: { ...s.content, kind: k } }))}>{l}</button>)}
          </div>
        </div>
        <div className="fields">
          {field("العنوان", "title", true)}
          {field("التصنيف", "tag")}
          {field("المقدّم أو الكاتب أو الضيف", "presenter")}
          <label className="field wide">المتن<textarea rows={12} value={c.body} onChange={(e) => content({ body: e.target.value })} /></label>
          <p className="muted wide">ابدأ عنوان النقطة بـ ## ، والقائمة بـ - ، والاقتباس بـ &gt; . الاقتباس يظهر في الخاتمة.</p>
          {c.kind === "slides" && field("جملة الخاتمة", "closing", true)}
        </div>
        <div className="two-slots">
          {picker("photo", "صورة المقدّم أو الضيف", "نفرّغ خلفيتها تلقائياً داخل متصفحك.")}
          {picker("hostPhoto", "صورة المحاور", "للجلسات الحوارية، وتتفرغ تلقائياً.")}
          {picker("cover", "صورة الغلاف", "تظهر كما هي في إطارات النشرة والمجلة والقصاصات.")}
        </div>
        <details>
          <summary>رحلة ريادي: محطات الضيف</summary>
          <div className="fields">
            {field("اسم البرنامج", "program", true)}
            <label className="field wide">المحطات<textarea rows={6} value={c.stations} onChange={(e) => content({ stations: e.target.value })} /></label>
            <p className="muted wide">كل سطر محطة: السنة | العنوان | الوصف</p>
            <div className="row wide">
              <Link className="btn small" href="/rowad/logo">صمّم شعاراً نصياً للبرنامج</Link>
              {c.programLogo && <><span className="chip">شعار البرنامج مضاف</span><button className="btn small" onClick={() => content({ programLogo: "" })}>أزله</button></>}
            </div>
          </div>
        </details>
        <details>
          <summary>تفاصيل الورشة والجلسة الحوارية</summary>
          <div className="fields">
            {field("نوع الفعالية", "event")}
            {field("نبذة المقدّم أو الضيف", "bio")}
            {field("اسم المحاور", "host")}
            {field("نبذة المحاور", "hostBio")}
            {field("التاريخ", "date")}
            {field("الوقت", "time")}
            {field("المكان", "place")}
          </div>
        </details>
        <p role="status" className="muted">{status}</p>
      </section>

      <StudioView
        key={`${round}-${logoData.length}`}
        brand={brand}
        updateItem={saveDesign}
        item={{ id: "rowad", title: c.title, body: c.body, design }}
        kit={{
          choices: TEMPLATES,
          build: (family, size, mode) => buildRowad(family, c, who, size, mode, marks, logos),
          fillSlot: async (file, slot) => (slot === "pop" ? person(file) : saveImage(file)),
          title: "القوالب",
          hint: "كل معاينة بمحتواك وهويتك. اختر قالباً ثم عدّل أي عنصر فيه. بعد تغيير المحتوى اضغط «حدّث من المحتوى».",
        }}
      />
      <p className="muted center">عملك محفوظ في هذا المتصفح فقط.</p>
    </main>
  );
}

function LogoPreview({ src }: { src: string }) {
  const [data, setData] = useState("");
  useEffect(() => { mediaData(src).then((d) => setData(d ?? ""), () => setData("")); }, [src]);
  return data ? <img src={data} alt="" /> : null;
}

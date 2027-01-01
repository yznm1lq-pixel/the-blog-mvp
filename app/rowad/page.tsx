"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { StudioView } from "@/components/studio";
import { cutout } from "@/lib/cutout";
import { SIZES, type Design } from "@/lib/design";
import { FONTS } from "@/lib/fonts";
import { applyMarks, loadLogos, logoId as newLogoId, MAX_ON_PAGE, storeLogos, type Marks, type SavedLogo } from "@/lib/logos";
import { loadImage, mediaData, saveImage } from "@/lib/media";
import { buildRowad, CATS, ROLES, ROWAD, TEMPLATES, type Cat, type Content, type Identity, type Kind } from "@/lib/rowad";
import { loadState, STATE_KEY, type Saved } from "@/lib/rowad-state";
import { defaultBrand } from "@/lib/seed";

const TITLES: Record<Cat, string> = { workshop: "قوالب الورش", session: "قوالب الجلسات", knowledge: "قوالب المحتوى المعرفي" };

export default function RowadMedia() {
  const [state, setState] = useState<Saved | null>(null);
  const [status, setStatus] = useState("");
  const [round, setRound] = useState(0);
  const [logos, setLogos] = useState<SavedLogo[]>([]);

  useEffect(() => { setLogos(loadLogos()); setState(loadState()); }, []);
  useEffect(() => {
    if (!state) return;
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch { setStatus("مساحة المتصفح ممتلئة، فلن يُحفظ آخر تعديل."); }
  }, [state]);

  // أي تغيير في الشعارات ينعكس فوراً على التصاميم المفتوحة
  const sig = state ? JSON.stringify([state.marks.hideOrg, state.marks.on, state.marks.selected.map((id) => logos.find((l) => l.id === id)?.src)]) : "";
  useEffect(() => {
    if (!state || state.sig === sig) return;
    const orgSrcs = ["logo", state.identity.logo, state.identity.logoLight];
    const designs = Object.fromEntries(Object.entries(state.designs).map(([cat, d]) => [cat, { ...d!, slides: applyMarks(d!.slides, state.marks, logos, orgSrcs, SIZES[d!.size].h) }]));
    setState({ ...state, designs, sig });
    setRound((r) => r + 1);
  }, [state, sig, logos]);

  // الشعار الداكن يُرسم عنصراً باسم logo في المحرر، فنحتاج بياناته
  const logoId = state?.identity.logo;
  const [logoData, setLogoData] = useState("");
  useEffect(() => {
    if (logoId) mediaData(logoId).then((d) => setLogoData(d ?? ""), () => setLogoData(""));
  }, [logoId]);

  const identity = useCallback((p: Partial<Identity>) => setState((s) => s && { ...s, identity: { ...s.identity, ...p } }), []);
  const content = (p: Partial<Content>) => setState((s) => s && { ...s, contents: { ...s.contents, [s.cat]: { ...s.contents[s.cat], ...p } } });
  const saveDesign = useCallback((_: string, p: { design: Design }) => setState((s) => s && { ...s, designs: { ...s.designs, [s.cat]: p.design } }), []);

  if (!state) return <div className="boot" role="status">لحظة…</div>;
  const { identity: who, cat, marks } = state;
  const c = state.contents[cat], design = state.designs[cat];
  const setMarks = (p: Partial<Marks>) => setState((s) => s && { ...s, marks: { ...s.marks, ...p } });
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
      if (id) keep(logos.map((l) => (l.id === id ? { id, name: l.name, src, ratio } : l)), "حدّثنا الشعار.");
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

  /** يبدل الهوية (لكل الأقسام) أو نوع التصميم (للقسم الحالي) ويرجع لمعرض القوالب */
  function restart(patch: (s: Saved) => Saved, all = true) {
    const built = all ? Object.keys(state!.designs).length > 0 : !!design;
    if (built && !confirm("سيُعاد بناء التصميم وتضيع تعديلاتك عليه. متابعة؟")) return;
    setState((s) => s && { ...patch(s), designs: all ? {} : { ...s.designs, [s.cat]: undefined } });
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

      <div className="seg cats" role="group" aria-label="قسم المحتوى">
        {CATS.map((x) => <button key={x.id} aria-pressed={cat === x.id} onClick={() => { setStatus(""); setState((s) => s && { ...s, cat: x.id }); }}>{x.name}</button>)}
      </div>

      <section className="glass pad stack">
        <div className="row between">
          <h2>المحتوى</h2>
          <div className="seg" role="group" aria-label="نوع التصميم">
            {([["image", "صورة"], ["slides", "شرائح"]] as [Kind, string][]).map(([k, l]) => <button key={k} aria-pressed={c.kind === k} onClick={() => c.kind !== k && restart((s) => ({ ...s, contents: { ...s.contents, [s.cat]: { ...s.contents[s.cat], kind: k } } }), false)}>{l}</button>)}
          </div>
        </div>
        <div className="fields">
          {field("العنوان", "title", true)}
          {cat === "knowledge" && <>{field("التصنيف", "tag")}{field("الكاتب", "presenter")}{field("التاريخ", "date")}</>}
          {cat === "workshop" && <>{field("نوع الفعالية", "event")}{field("المقدّم", "presenter")}{field("نبذة المقدّم", "bio")}</>}
          {cat === "session" && <>{field("الضيف", "presenter")}{field("نبذة الضيف", "bio")}{field("اسم المحاور", "host")}{field("نبذة المحاور", "hostBio")}</>}
          {cat !== "knowledge" && <>{field("التاريخ", "date")}{field("الوقت", "time")}{field("المكان", "place")}</>}
          <label className="field wide">{cat === "knowledge" ? "المتن" : "المحاور"}<textarea rows={10} value={c.body} onChange={(e) => content({ body: e.target.value })} /></label>
          <p className="muted wide">ابدأ عنوان النقطة بـ ## ، والقائمة بـ - ، والاقتباس بـ &gt; . الاقتباس يظهر في الخاتمة.</p>
          {c.kind === "slides" && field("جملة الخاتمة", "closing", true)}
        </div>
        <div className="two-slots">
          {cat === "workshop" && picker("photo", "صورة المقدّم", "نفرّغ خلفيتها تلقائياً داخل متصفحك.")}
          {cat === "session" && picker("photo", "صورة الضيف", "نفرّغ خلفيتها تلقائياً داخل متصفحك.")}
          {cat === "session" && picker("hostPhoto", "صورة المحاور", "تتفرغ تلقائياً.")}
          {cat === "knowledge" && picker("cover", "صورة الغلاف", "تظهر كما هي في إطارات النشرة والمجلة والقصاصات.")}
        </div>
        {cat === "session" && (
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
        )}
        <p role="status" className="muted">{status}</p>
      </section>

      <StudioView
        key={`${cat}-${round}-${logoData.length}`}
        brand={brand}
        updateItem={saveDesign}
        item={{ id: "rowad", title: c.title, body: c.body, design }}
        kit={{
          choices: TEMPLATES.filter((t) => t.cat === cat),
          build: (family, size, mode) => buildRowad(family, c, who, size, mode, marks, logos),
          fillSlot: async (file, slot) => (slot === "pop" ? person(file) : saveImage(file)),
          title: TITLES[cat],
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

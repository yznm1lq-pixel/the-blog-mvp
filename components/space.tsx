"use client";

import Link from "next/link";
import type { Session } from "@/components/gate";
import { Offers } from "@/components/proposals";
import { RequestTemplate } from "@/components/requests";
import { supabase } from "@/lib/supabase";
import { useCallback, useEffect, useState } from "react";
import { Support } from "@/components/support";
import { Team } from "@/components/team";
import dynamic from "next/dynamic";
import { Board, MyDesk, Numbers } from "@/components/hub";
import { Track } from "@/components/track";
import { Writer } from "@/components/writer";
import { draftFromIdea, draftOf, followDrafts, startDraft, trackDraft } from "@/lib/flow";
import { saying } from "@/lib/sayings";
import { MyFile, People, Settings } from "@/components/profile-card";
import { Archive, Calendar, Caption, Feedback, Ideas, Occasions, STAGES } from "@/components/tools";
import { upcoming } from "@/lib/occasions";
import { caption } from "@/lib/caption";
import { cutout } from "@/lib/cutout";
import { SIZES, type Design } from "@/lib/design";
import { IdentityBuilder } from "@/components/identity";
import { loadOwnFonts } from "@/lib/identity";
import { applyMarks, loadLogos, logoId as newLogoId, MAX_ON_PAGE, storeLogos, type Marks, type SavedLogo } from "@/lib/logos";
import { loadImage, mediaData, saveImage } from "@/lib/media";
import { buildRowad, CATS, TEMPLATES, type Cat, type Content, type Identity, type Kind } from "@/lib/rowad";
import { loadState, type Archived, type Planned, type Saved } from "@/lib/rowad-state";
import { rolesOf, SPACES, spaceKeys, type SpaceId } from "@/lib/spaces";
import { defaultBrand } from "@/lib/seed";

/** المصمم أثقل جزء، فلا يُحمَّل إلا عند فتحه */
const StudioView = dynamic(() => import("@/components/studio").then((m) => m.StudioView), { ssr: false, loading: () => <div className="skeleton" role="status">نجهز المصمم…</div> });

const TONES = ["lime", "violet", "tangerine", "cobalt", "mint", "pink"];
const TITLES: Record<Cat, string> = { workshop: "قوالب الورش", session: "قوالب الجلسات", knowledge: "قوالب المحتوى المعرفي" };

const GROUPS = [
  { title: "من الفكرة للنشر", ids: ["ideas", "write", "design", "track", "calendar", "numbers"] },
  { title: "جهتك", ids: ["me", "team", "identity", "logos", "archive", "occasions"] },
];
const NAV = [["", "مكتبي"], ["ideas", "الأفكار"], ["write", "المحبرة"], ["design", "المصمم"], ["track", "المسار"], ["calendar", "التقويم"], ["numbers", "الأرقام"], ["identity", "الهوية"], ["team", "الفريق"], ["me", "ملفي"], ["settings", "الإعدادات"]];

/** بصمة قصيرة لما يُبنى منه التصميم */
const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h.toString(36); };

/** التحية والساعة */
function Greeting({ name, who }: { name: string; who: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 10_000); return () => clearInterval(t); }, []);
  const date = (calendar: string, o: Intl.DateTimeFormatOptions) => now.toLocaleDateString(`ar-SA-u-nu-latn-ca-${calendar}`, o);
  return (
    <section className="greet">
      <div className="greet-who">
        <h1>{now.getHours() < 12 ? "صباح الإبداع" : "مساء الإبداع"}</h1>
        <p>أهلاً ب{/^[\u0600-\u06FF]/.test(name) ? "" : "ـ"}{name}</p>
        <span className="chip">{who}</span>
      </div>
      <time className="greet-when" dateTime={now.toISOString()}>
        <b>{now.toLocaleTimeString("ar-SA-u-nu-latn", { hour: "numeric", minute: "2-digit" })}</b>
        <span>{date("gregory", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
        <small>{date("islamic-umalqura", { day: "numeric", month: "long", year: "numeric" })}</small>
      </time>
      <p className="saying"><b>يقولون</b>{saying(now.toLocaleDateString("en-CA"))}<small className="muted">من كتابة المدونة، وتتغير كل يوم</small></p>
    </section>
  );
}

/** القسم المفتوح محفوظ في عنوان الصفحة، فيعمل زر الرجوع */
function useView() {
  const [view, setView] = useState("");
  useEffect(() => {
    const read = () => { setView(location.hash.slice(1)); window.scrollTo(0, 0); };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  return view;
}

export function SpaceStudio({ space, session }: { space: SpaceId; session: Session }) {
  const keys = spaceKeys(space);
  const view = useView();
  const [open, setOpen] = useState<Cat | null>(null);
  const [state, setState] = useState<Saved | null>(null);
  const [status, setStatus] = useState("");
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState("");
  const [logos, setLogos] = useState<SavedLogo[]>([]);

  useEffect(() => { setLogos(loadLogos(keys.logos)); setState(loadState(space)); }, [space, keys.logos]);
  useEffect(() => {
    if (!state) return;
    try { localStorage.setItem(keys.state, JSON.stringify(state)); } catch { setStatus("مساحة المتصفح ممتلئة، فلن يُحفظ آخر تعديل."); }
  }, [state, keys.state]);

  // خطوط الجهة تُحمّل قبل رسم التصاميم
  const ownFonts = state?.identity.fonts?.map((f) => f.id).join() ?? "";
  useEffect(() => {
    if (ownFonts) loadOwnFonts(ownFonts.split(",").map((id) => ({ id }))).then((fresh) => fresh && setRound((r) => r + 1));
  }, [ownFonts]);

  // أي تغيير في الشعارات ينعكس فوراً على التصاميم المفتوحة
  const sig = state ? JSON.stringify([state.marks, state.marks.selected.map((id) => logos.find((l) => l.id === id)?.src)]) : "";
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
  const { identity: who, marks } = state;
  // الصفحة صاحبة القوالب الخاصة لا ترى غيرها
  const mine = TEMPLATES.filter((t) => (SPACES[space].own ? t.space === space : !t.space));
  const cats = CATS.filter((x) => mine.some((t) => t.cat === x.id));
  const chosen = cats.length === 1 ? cats[0].id : open;
  const cat = chosen ?? state.cat;
  const roles = rolesOf(who);
  const c = state.contents[cat], design = state.designs[cat];
  const setMarks = (p: Partial<Marks>) => setState((s) => s && { ...s, marks: { ...s.marks, ...p } });
  function keep(next: SavedLogo[], done: string) {
    setLogos(next);
    setStatus(storeLogos(keys.logos, next) ? done : "تعذّر الحفظ في هذا المتصفح.");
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
  const brand = { ...defaultBrand(), name: who.name, handle: who.handle, tagline: who.hashtag, logo: logoData, roles, palette: [roles.primary, roles.secondary, "#ffffff", roles.ink], headFont: who.font, bodyFont: who.bodyFont ?? who.font };

  async function uploadLogo(key: "logo" | "logoLight", file?: File) {
    if (!file) return;
    try {
      const src = await saveImage(file);
      identity({ [key]: src });
      setStatus("تم رفع الشعار.");
    } catch {
      setStatus("تعذّرت قراءة الشعار. جرّب PNG أو JPG.");
    }
  }

  /** الحفظ تلقائي، وهذا يؤكده فوراً ويعمّم اسم الحساب على كل مكان */
  async function saveIdentity() {
    setStatus("نحفظ…");
    const name = who.name.trim();
    if (!name) return setStatus("اكتب اسم الحساب أولاً.");
    const renamed = name !== SPACES[space].name;
    if (renamed && session.manager) {
      const { error } = await supabase.rpc("rename_space", { p_slug: space, p_name: name });
      if (error) return setStatus("ما انحفظ الاسم. جرّب مرة ثانية.");
      SPACES[space].name = name;
    }
    if (!(await session.save())) return setStatus("ما انحفظ. تأكد من الاتصال وجرّب مرة ثانية.");
    setStatus(renamed && !session.manager ? "انحفظت الهوية. تغيير اسم الحساب نفسه عند المدير." : "انحفظت الهوية.");
  }

  const archive = state.archive ?? [], plan = state.plan ?? [];
  function store() {
    if (!design) return setStatus("اختر قالباً أولاً.");
    const entry: Archived = { id: `a${Date.now().toString(36)}`, name: c.title || "بلا عنوان", cat, at: new Date().toISOString(), design };
    setState((s) => s && { ...s, archive: [entry, ...(s.archive ?? [])].slice(0, 30) });
    setStatus(archive.length >= 30 ? "حفظناه، وشلنا أقدم تصميم لأن الأرشيف يتسع لثلاثين." : "حفظناه في أرشيفك.");
  }
  function restore(a: Archived) {
    // تصميم مستعاد لا يتبع حقول المحتوى حتى لا تتغير نسخته
    setState((s) => s && { ...s, cat: a.cat, designs: { ...s.designs, [a.cat]: { ...a.design, manual: true } } });
    setOpen(a.cat);
    setRound((r) => r + 1);
    location.hash = "design";
  }

  const person = async (file: File) => saveImage(await cutout(file));

  async function photo(key: "photo" | "cover" | "hostPhoto", file?: File) {
    if (!file) return;
    setStatus(key !== "cover" && space !== "yazan" ? "نفرّغ خلفية الصورة… أول مرة تأخذ وقتاً أطول." : "نرفع الصورة…");
    try {
      content({ [key]: key !== "cover" && !(space === "yazan" && key === "photo") ? await person(file) : await saveImage(file) });
      setStatus("الصورة جاهزة.");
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

  const shown = logos.filter((l) => shownIds.includes(l.id));
  const source = hash(JSON.stringify([c, who, marks, shown.map((l) => l.src)]));

  const sizes = [["0.75", "صغير"], ["1", "متوازن"], ["1.3", "كبير"]] as const;
  const sizeSelect = (label: string, value: number, set: (v: number) => void) => (
    <label className="field">{label}<select value={String(value)} onChange={(e) => set(Number(e.target.value))}>{sizes.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
  );
  const drafts = state.drafts ?? [];
  const unwritten = (state.plan ?? []).filter((p) => p.status !== "published" && !draftOf(p, drafts));
  const form = (
    <div className="stack">
      <div className="seg" role="group" aria-label="نوع التصميم" style={{ justifySelf: "start" }}>
        {([["image", "صورة"], ["slides", "شرائح"]] as [Kind, string][]).map(([k, l]) => <button key={k} aria-pressed={c.kind === k} onClick={() => content({ kind: k })}>{l}</button>)}
      </div>
      {(drafts.some((d) => d.title) || unwritten.length > 0) && (
        <label className="field">خذ النص من المحبرة
          <select value="" onChange={(e) => { const card = unwritten.find((x) => x.id === e.target.value); const d = card ? textOf(card) : drafts.find((x) => x.id === e.target.value); if (d) fromWriter(d, cat); }}>
            <option value="">اختر نصاً…</option>
            {drafts.filter((d) => d.title).map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
            {unwritten.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </label>
      )}
      <div className="fields one">
        {field("العنوان", "title")}
        {cat === "knowledge" && <>{field(space === "yazan" ? "رقم الدرس" : "التصنيف", "tag")}{field("الكاتب", "presenter")}{field("التاريخ", "date")}</>}
        {cat === "workshop" && <>{field("نوع الفعالية", "event")}{field("المقدّم", "presenter")}{field("نبذة المقدّم", "bio")}</>}
        {cat === "session" && <>{field("الضيف", "presenter")}{field("نبذة الضيف", "bio")}{field("اسم المحاور", "host")}{field("نبذة المحاور", "hostBio")}</>}
        {cat !== "knowledge" && <>{field("التاريخ", "date")}{field("الوقت", "time")}{field("المكان", "place")}</>}
        <label className="field">{cat === "knowledge" ? "المتن" : "المحاور"}<textarea rows={9} value={c.body} onChange={(e) => content({ body: e.target.value })} /></label>
        <p className="muted">ابدأ عنوان النقطة بـ ## ، والقائمة بـ - ، والاقتباس بـ &gt; . الاقتباس يظهر في الخاتمة.</p>
        {c.kind === "slides" && field("جملة الخاتمة", "closing")}
      </div>
      {cat === "workshop" && picker("photo", "صورة المقدّم", "نفرّغ خلفيتها تلقائياً داخل متصفحك.")}
      {cat === "session" && picker("photo", "صورة الضيف", "نفرّغ خلفيتها تلقائياً داخل متصفحك.")}
      {cat === "session" && picker("hostPhoto", "صورة المحاور", "تتفرغ تلقائياً.")}
      {cat === "knowledge" && picker("cover", "صورة الغلاف", space === "yazan" ? "اختيارية، تظهر خلف العنوان." : "تظهر في إطارات الصور بالقوالب.")}
      {space === "yazan" && picker("photo", "صورتك في التوقيع", "دائرة صغيرة جنب اسمك.")}
      {cat === "session" && (
        <details>
          <summary>محطات الضيف</summary>
          <div className="fields one">
            {field("اسم البرنامج", "program")}
            <label className="field">المحطات<textarea rows={6} value={c.stations} onChange={(e) => content({ stations: e.target.value })} /></label>
            <p className="muted">كل سطر محطة: السنة | العنوان | الوصف</p>
            <div className="row">
              <Link className="btn small" href={`/${space}/logo`}>صمّم شعاراً نصياً للبرنامج</Link>
              {c.programLogo && <><span className="chip">شعار البرنامج مضاف</span><button className="btn small" onClick={() => content({ programLogo: "" })}>أزله</button></>}
            </div>
          </div>
        </details>
      )}
      <p role="status" className="muted">{status}</p>
    </div>
  );

  const templates = SPACES[space].templates;
  const next = [...plan].filter((x) => x.status !== "published").sort((x, y) => (x.date || "9999").localeCompare(y.date || "9999"))[0];
  const solo = session.mode === "personal";
  const ideas = plan.filter((p) => p.status === "idea");
  const today = new Date().toLocaleDateString("en-CA");
  const own = state.occasions ?? [];
  const soon = upcoming(today, own)[0];
  const review = plan.filter((x) => x.status === "review").length;
  const addPlan = (title: string, date: string) => setState((s) => s && { ...s, plan: [...(s.plan ?? []), { id: `t${Date.now().toString(36)}${date}`, title, date, status: "idea" }] });
  const tiles = [
    { id: "design", tone: "tangerine", title: templates ? "صمّم منشور" : "قوالبك", text: templates ? "اختر النوع، اكتب، ونزّل." : "اطلب قالبك ونصممه لك." },
    { id: "calendar", tone: "mint", title: "تقويم المحتوى", text: session.manager && review ? `بانتظار اعتمادك: ${review}` : next ? `التالي: ${next.title} (${STAGES[next.status]})` : "رتّب وش بتنشر ومتى." },
    { id: "ideas", tone: "lime", title: "بنك الأفكار", text: ideas.length ? `أفكار تنتظر: ${ideas.length}` : "اكتب الفكرة وشرحها باختصار." },
    { id: "occasions", tone: "cobalt", title: "المناسبات", text: soon ? `الجاية: ${soon.name}` : "مواسم السنة جاهزة لك." },
    { id: "team", tone: "violet", title: "الفريق", text: session.manager ? "ادعُ أعضاءك وحدد أدوارهم." : "شوف من معك." },
    ...(templates ? [{ id: "archive", tone: "pink", title: "أرشيفي", text: archive.length ? `تصاميمك المحفوظة: ${archive.length}` : "تصاميمك المحفوظة ترجع لها." }] : []),
    { id: "identity", tone: "violet", title: "الهوية", text: "شعارك وخطوطك وألوانك." },
    { id: "logos", tone: "pink", title: "الشعارات المحفوظة", text: logos.length ? `محفوظ: ${logos.length}` : "شعارات الشركاء والبرامج." },
    { id: "write", tone: "violet", title: "المحبرة", text: drafts.length ? `نصوصك: ${drafts.length}` : "من الفكرة لنص جاهز للتصميم." },
    { id: "track", tone: "cobalt", title: "المسار", text: "اسحب كل مادة لمرحلتها." },
    { id: "numbers", tone: "pink", title: "الأرقام", text: "وش طلع، ووش تأخر." },
    { id: "me", tone: "tangerine", title: "ملفي", text: "صورتك ومهامك ونصوصك." },
    { id: "settings", tone: "lime", title: "الإعدادات", text: solo ? "حساب شخصي" : "حساب فريق" },
    { id: "feedback", tone: "mint", title: "رأيك يهمنا", text: "قيّم التجربة وقل وش ناقصك." },
  ];
  const setPlan = (next: NonNullable<Saved["plan"]>) => setState((s) => s && { ...s, plan: next });
  const addIdea = (title: string, note: string) => setState((s) => s && { ...s, plan: [...(s.plan ?? []), { id: `i${Date.now().toString(36)}`, title, date: "", status: "idea", by: session.name, ...(note ? { note } : {}) }] });
  type D = NonNullable<Saved["drafts"]>[number];
  const newId = () => `t${Date.now().toString(36)}`;
  function sendDraft(d: D, status: "writing" | "review") {
    setState((s) => s && { ...s, plan: trackDraft(s.plan ?? [], d, status, newId(), session.name) });
  }
  /** نص المحبرة يدخل المصمم في القسم المطلوب، وبطاقته تنتقل لقيد التصميم */
  function fromWriter(d: D, into: Cat) {
    setState((s) => s && { ...s, cat: into, drafts: s.drafts?.some((x) => x.id === d.id) ? s.drafts : [d, ...(s.drafts ?? [])], contents: { ...s.contents, [into]: { ...s.contents[into], title: d.title, body: d.body } }, plan: trackDraft(s.plan ?? [], d, "design", newId(), session.name) });
    setOpen(into);
    setRound((r) => r + 1);
  }
  function designDraft(d: D) {
    fromWriter(d, "knowledge");
    location.hash = "design";
  }
  /** نص البطاقة، أو مسودة جديدة لها */
  const textOf = (card: Planned) => draftOf(card, drafts) ?? draftFromIdea(card, session.name, `d${Date.now().toString(36)}`, new Date().toISOString());
  function writeIdea(card: Planned) {
    const d = textOf(card);
    if (!drafts.some((x) => x.id === d.id)) setState((s) => s && { ...s, drafts: [d, ...(s.drafts ?? [])], plan: startDraft(s.plan ?? [], card.id, d.id) });
    setPicked(d.id);
    location.hash = "write";
  }
  const openDraft = (id: string) => { setPicked(id); location.hash = "write"; };
  /** اللون حسب مكان البطاقة في مجموعتها، فلا يتكرر داخلها */
  const toneOf = (id: string) => {
    for (const g of GROUPS) { const i = fill(g.ids).findIndex((t) => t.id === id); if (i >= 0) return TONES[i % TONES.length]; }
    return tiles.find((t) => t.id === id)?.tone ?? "lime";
  };
  const tile = (t: (typeof tiles)[number], tone: string) => (
    <a key={t.id} className="tile" href={`#${t.id}`} style={{ "--c": `var(--${tone})` } as React.CSSProperties}><b>{t.title}</b><span>{t.text}</span></a>
  );
  /** كل مجموعة ست بطاقات: الإعدادات تأخذ مكان اللي ما ينطبق على الحساب */
  function fill(ids: string[]) {
    const list = ids.filter((id) => !(solo && id === "team")).map((id) => tiles.find((t) => t.id === id)).filter((t) => !!t);
    return list.length < ids.length ? [...list, tiles.find((t) => t.id === "settings")!] : list;
  }
  const current = tiles.find((t) => t.id === view);
  const panel = (id: string, children: React.ReactNode) => view === id && <section className="glass pad stack">{children}</section>;

  return (
    <main className="rowad">
      <header className="row between">
        <div className="brands">
          <a className="sitename" href="/"><span className="drop" />المدونة</a>
          <a className="org" href="#identity" title="هوية الجهة"><EntityLogo dark={who.logo} light={who.logoLight} />{who.name}</a>
        </div>
        <div className="row">
          <span className="muted" role="status">{session.saved}</span>
          <button className="btn small" title={session.email} onClick={session.signOut}>خروج</button>
        </div>
      </header>

      <nav className="appnav" aria-label="أقسام المنصة">
        {NAV.filter(([id]) => !(solo && id === "team")).map(([id, label]) => <a key={id} href={id ? `#${id}` : "#"} aria-current={view === id ? "page" : undefined}>{label}</a>)}
      </nav>

      {current ? (
        <div className="viewbar" style={{ "--c": `var(--${toneOf(current.id)})` } as React.CSSProperties}>
          <h1>{current.title}</h1>
        </div>
      ) : (
        <>
          <Greeting name={who.name} who={`${session.name}، ${session.manager ? "مدير الحساب" : "عضو"}`} />
          <Offers space={space} brief />
          <Board plan={plan} occasions={own} today={today} write={writeIdea} addIdea={addIdea} />
          <MyDesk plan={plan} name={session.name} manager={session.manager} today={today} />
          {GROUPS.map((g) => (
            <section key={g.title} className="group">
              <h2>{g.title}</h2>
              <nav className="tiles" aria-label={g.title}>{fill(g.ids).map((t, i) => tile(t, TONES[i % TONES.length]))}</nav>
            </section>
          ))}
          <a className="feedback-strip" href="#feedback"><b>رأيك يهمنا</b><span>قيّم التجربة وقل وش ناقصك.</span></a>
        </>
      )}

      {panel("calendar", <Calendar plan={plan} occasions={own} today={today} team={solo ? [] : session.team} manager={session.manager} change={(next) => setState((s) => s && { ...s, plan: next })} />)}
      {panel("ideas", <Ideas plan={plan} drafts={drafts} add={addIdea} change={setPlan} write={writeIdea} />)}
      {panel("occasions", <Occasions today={today} add={addPlan} space={space} own={own} change={(next) => setState((s) => s && { ...s, occasions: next })} />)}
      {panel("team", <><People space={space} /><Team space={space} manager={session.manager} org={who.name} /></>)}
      {view === "write" && (
        <section className="glass pad">
          <Writer drafts={drafts} cards={plan} by={session.name} selected={picked} select={setPicked} change={(next) => setState((s) => s && { ...s, drafts: next, plan: followDrafts(s.plan ?? [], s.drafts ?? [], next) })} fromIdea={writeIdea} send={sendDraft} design={templates ? designDraft : undefined} />
        </section>
      )}
      {panel("track", <Track write={writeIdea} plan={plan} manager={session.manager} change={setPlan} drafts={drafts} open={openDraft} />)}
      {panel("numbers", <Numbers plan={plan} archive={archive} today={today} team={solo ? [] : session.team} />)}
      {panel("me", <MyFile space={space} session={session} plan={plan} drafts={drafts} />)}
      {panel("settings", <Settings space={space} session={session} />)}
      {panel("archive", <Archive list={archive} open={restore} remove={(id) => setState((s) => s && { ...s, archive: (s.archive ?? []).filter((x) => x.id !== id) })} />)}
      {panel("feedback", <Feedback space={space} />)}

      {view === "identity" && (
        <section className="glass pad stack">
        <div className="two-slots">
          {logoPicker("logo", "الشعار الداكن، للخلفيات الفاتحة", false)}
          {logoPicker("logoLight", "الشعار الفاتح، للخلفيات الداكنة", true)}
        </div>
        <div className="fields">
          <label className="field">اسم الحساب<input maxLength={60} value={who.name} onChange={(e) => identity({ name: e.target.value })} /></label>
          <label className="field">الحساب<input dir="ltr" value={who.handle} onChange={(e) => identity({ handle: e.target.value })} /></label>
          <label className="field">الوسم<input value={who.hashtag} onChange={(e) => identity({ hashtag: e.target.value })} /></label>
        </div>
        <div className="row">
          {who.logo !== "logo" && <button type="button" className="btn small" onClick={() => identity({ logo: "logo" })}>أزل الشعار الداكن</button>}
          {who.logoLight !== "logo" && <button type="button" className="btn small" onClick={() => identity({ logoLight: "logo" })}>أزل الشعار الفاتح</button>}
          <a className="btn small" href="#logos">الشعارات المحفوظة للشركاء والبرامج</a>
        </div>
        <IdentityBuilder who={who} change={identity} />
        <div className="row savebar">
          <button type="button" className="btn primary" onClick={saveIdentity}>احفظ الهوية</button>
          <span role="status">{status}</span>
        </div>
          <button className="btn small" style={{ justifySelf: "start" }} onClick={() => identity({ bodyFont: undefined, extra: undefined, ...SPACES[space].identity })}>{space === "rowad" ? "هوية أكاديمية رواد" : "أعد الهوية المبدئية"}</button>
        </section>
      )}

      {view === "logos" && (
        <section className="glass pad stack">
          <div className="row">
            <label className="btn small primary">ارفع شعاراً<input type="file" hidden accept="image/*" onChange={(e) => { saveLogo(e.target.files?.[0]); e.target.value = ""; }} /></label>
            <Link className="btn small" href={`/${space}/logo`}>صمّم شعاراً نصياً</Link>
          </div>
        <p className="muted">اختيارية، وبحد أقصى {MAX_ON_PAGE}. تظهر في الزاوية المقابلة لشعار الجهة.</p>
        {logos.length === 0 && <p className="muted">لا شعارات محفوظة بعد.</p>}
        <ul className="logo-list">
          {logos.map((l) => (
            <li key={l.id}>
              <div className="thumb"><LogoPreview src={l.src} /></div>
              <input aria-label="اسم الشعار" value={l.name} maxLength={40} onChange={(e) => keep(logos.map((x) => (x.id === l.id ? { ...x, name: e.target.value } : x)), "")} />
              <label className="check"><input type="checkbox" checked={shownIds.includes(l.id)} disabled={!shownIds.includes(l.id) && shownIds.length >= MAX_ON_PAGE} onChange={(e) => setMarks({ selected: e.target.checked ? [...shownIds, l.id] : shownIds.filter((x) => x !== l.id) })} />يظهر في القوالب</label>
              {shownIds.includes(l.id) && sizeSelect("حجمه", marks.sizes[l.id] ?? 1, (v) => setMarks({ sizes: { ...marks.sizes, [l.id]: v } }))}
              <div className="row">
                {l.text && <Link className="btn small" href={`/${space}/logo?edit=${l.id}`}>عدّل النص</Link>}
                <label className="btn small">استبدل الصورة<input type="file" hidden accept="image/*" onChange={(e) => { saveLogo(e.target.files?.[0], l.id); e.target.value = ""; }} /></label>
                <button className="btn small" onClick={() => { if (confirm(`حذف «${l.name}» من الشعارات المحفوظة؟`)) { keep(logos.filter((x) => x.id !== l.id), "حذفنا الشعار."); setMarks({ selected: shownIds.filter((x) => x !== l.id) }); } }}>احذف</button>
              </div>
            </li>
          ))}
        </ul>
        <div className="fields">
          <label className="field">مكان ظهورها<select value={marks.on} onChange={(e) => setMarks({ on: e.target.value as Marks["on"] })}><option value="ends">الغلاف والخاتمة</option><option value="all">كل الصفحات</option></select></label>
          <label className="check"><input type="checkbox" checked={!marks.hideOrg} onChange={(e) => setMarks({ hideOrg: !e.target.checked })} />أظهر شعار الجهة</label>
          <label className="field">جهة شعار الجهة<select value={marks.orgSide} onChange={(e) => setMarks({ orgSide: e.target.value as Marks["orgSide"] })}><option value="">حسب القالب</option><option value="right">اليمين</option><option value="left">اليسار</option></select></label>
          {sizeSelect("حجم شعار الجهة", marks.orgScale, (v) => setMarks({ orgScale: v }))}
        </div>
          <p role="status" className="muted">{status}</p>
        </section>
      )}

      {view === "design" && <Offers space={space} />}

      {view === "design" && (templates ? (
        <>
          {cats.length > 1 && <div className="seg cats" role="group" aria-label="اختر نوع المحتوى">
            {cats.map((x) => <button key={x.id} aria-pressed={chosen === x.id} onClick={() => { setStatus(""); setOpen(x.id); setState((s) => s && { ...s, cat: x.id }); }}>{x.name}</button>)}
          </div>}
          {!chosen && <p className="muted" style={{ textAlign: "center" }}>اختر نوع المحتوى عشان تظهر القوالب.</p>}
          {!chosen && (drafts.some((d) => d.title) || unwritten.length > 0) && (
            <section className="glass pad stack">
              <h2>من المحبرة والبنك</h2>
              <ul className="items">{drafts.filter((d) => d.title).slice(0, 6).map((d) => (
                <li key={d.id}><strong>{d.title}</strong><span className="muted">{d.by}</span><button className="btn small primary" onClick={() => fromWriter(d, "knowledge")}>صمّمها</button></li>
              ))}{unwritten.slice(0, 6).map((p) => (
                <li key={p.id}><strong>{p.title}</strong><span className="chip">{STAGES[p.status]}</span><button className="btn small primary" onClick={() => fromWriter(textOf(p), "knowledge")}>صمّمها</button></li>
              ))}</ul>
            </section>
          )}
          {chosen && (
            <>
              <StudioView
                key={`${cat}-${round}-${logoData.length}`}
                brand={brand}
                updateItem={saveDesign}
                item={{ id: space, title: c.title, body: c.body, design }}
                kit={{
                  choices: mine.filter((t) => t.cat === cat),
                  build: (family, size, mode) => buildRowad(family, c, who, size, mode, marks, logos),
                  fillSlot: async (file, slot) => (slot === "pop" ? person(file) : saveImage(file)),
                  title: TITLES[cat],
                  hint: "اختر قالباً. المعاينة تتحدث مع كل ما تكتبه في الحقول.",
                  sidebar: form,
                  source,
                  logos,
                  footer: <RequestTemplate space={space} />,
                }}
              />
              <section className="glass pad stack">
                <div className="row between">
                  <h2>قبل تنشر</h2>
                  <div className="row">
                    <button className="btn small" onClick={store}>احفظ في أرشيفي</button>
                    <a className="btn small" href="#calendar">أضف موعده للتقويم</a>
                  </div>
                </div>
                <p role="status" className="muted">{status}</p>
                <Caption text={caption(c, who, cat)} />
              </section>
            </>
          )}
        </>
      ) : (
        <section className="glass pad stack">
          <p>ما فيه قوالب بعد. صف لنا اللي تبيه ونصممه لك.</p>
          <RequestTemplate space={space} open />
        </section>
      ))}
      <Support user={session.email} />
    </main>
  );
}

function LogoPreview({ src }: { src: string }) {
  const [data, setData] = useState("");
  useEffect(() => { mediaData(src).then((d) => setData(d ?? ""), () => setData("")); }, [src]);
  return data ? <img src={data} alt="" /> : null;
}

/** شعار الجهة كما رُفع: الداكن على الفاتح، والفاتح في الوضع الداكن */
function EntityLogo({ dark, light }: { dark: string; light: string }) {
  const own = (v: string) => (v && v !== "logo" ? v : "");
  const a = own(dark) || own(light), b = own(light) || own(dark);
  if (!a) return null;
  return (
    <span className={`entity${own(dark) && own(light) ? "" : " one"}`}>
      <span className="on-light"><LogoPreview src={a} /></span>
      <span className="on-dark"><LogoPreview src={b} /></span>
    </span>
  );
}

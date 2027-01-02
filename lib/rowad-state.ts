// ما يُحفظ لكل صفحة خاصة: محتوى وتصميم مستقل لكل قسم
import type { Design } from "./design";
import { NO_MARKS, type Marks } from "./logos.ts";
import { SPACES, spaceKeys, type SpaceId } from "./spaces.ts";
import { unify } from "./flow.ts";
import { catOf, CATS, LESSON, SAMPLE, SAMPLES, type Cat, type Content, type Identity } from "./rowad.ts";

export type Archived = { id: string; name: string; cat: Cat; at: string; design: Design };
export type Planned = { id: string; title: string; date: string; status: "idea" | "writing" | "design" | "review" | "ready" | "published"; assignee?: string; draft?: string; note?: string; by?: string };
export type Draft = { id: string; title: string; body: string; by: string; updated: string; idea?: string };
export type Idea = { id: string; text: string; by: string; note?: string };
export type Occasion = { id: string; date: string; name: string; yearly: boolean };
export type Saved = { archive?: Archived[]; plan?: Planned[]; ideas?: Idea[]; drafts?: Draft[]; occasions?: Occasion[]; identity: Identity; cat: Cat; contents: Record<Cat, Content>; designs: Partial<Record<Cat, Design>>; marks: Marks; sig?: string; linked?: boolean };

/** يقرأ المحفوظ، وينقل الشكل القديم (محتوى واحد وتصميم واحد) إلى الأقسام */
export function readState(raw: unknown, space: SpaceId = "rowad"): Saved {
  const old = (raw && typeof raw === "object" ? raw : {}) as Partial<Saved> & { content?: Content; design?: Design };
  const typed = old.content && old.content.title !== SAMPLE.title ? old.content : undefined;
  const sample = (id: Cat): Content => ({ ...(space === "yazan" && id === "knowledge" ? LESSON : SAMPLES[id]), program: SPACES[space].program });
  // المثال القديم الذي ما تغيّر يُستبدل بمثال الصفحة نفسها
  const stored = { ...old.contents } as Partial<Record<Cat, Content>>;
  if (space === "yazan" && stored.knowledge?.title === SAMPLE.title) delete stored.knowledge;
  const contents = Object.fromEntries(CATS.map(({ id }) => [id, { ...sample(id), ...(stored[id] ?? typed ?? { programLogo: old.content?.programLogo ?? "" }) }])) as Record<Cat, Content>;
  const designs = old.designs ?? (old.design ? { [catOf(old.design.family)]: old.design } : {});
  const cat = old.cat ?? (old.design ? catOf(old.design.family) : "workshop");
  // البنك والمسار والمحبرة قائمة واحدة: المحفوظ القديم يُنقل إليها
  const { plan, drafts } = unify(old.plan ?? [], old.ideas ?? [], old.drafts ?? [], !old.linked);
  return { identity: { ...SPACES[space].identity, ...old.identity }, cat, contents, designs, marks: { ...NO_MARKS, ...old.marks }, ...(old.sig ? { sig: old.sig } : {}), ...(old.archive ? { archive: old.archive } : {}), linked: true, ...(plan.length ? { plan } : {}), ...(drafts.length ? { drafts } : {}), ...(old.occasions ? { occasions: old.occasions } : {}) };
}

export function loadState(space: SpaceId): Saved {
  try { return readState(JSON.parse(localStorage.getItem(spaceKeys(space).state) ?? "null"), space); } catch { return readState(null, space); }
}

// ما يحفظه المتصفح لمصمم رواد: محتوى وتصميم مستقل لكل قسم
import type { Design } from "./design";
import { NO_MARKS, type Marks } from "./logos.ts";
import { catOf, CATS, ROWAD, SAMPLE, SAMPLES, type Cat, type Content, type Identity } from "./rowad.ts";

export type Saved = { identity: Identity; cat: Cat; contents: Record<Cat, Content>; designs: Partial<Record<Cat, Design>>; marks: Marks; sig?: string };
export const STATE_KEY = "rowad-media:v2";

/** يقرأ المحفوظ، وينقل الشكل القديم (محتوى واحد وتصميم واحد) إلى الأقسام */
export function readState(raw: unknown): Saved {
  const old = (raw && typeof raw === "object" ? raw : {}) as Partial<Saved> & { content?: Content; design?: Design };
  const typed = old.content && old.content.title !== SAMPLE.title ? old.content : undefined;
  const contents = Object.fromEntries(CATS.map(({ id }) => [id, { ...SAMPLES[id], ...(old.contents?.[id] ?? typed ?? { programLogo: old.content?.programLogo ?? "" }) }])) as Record<Cat, Content>;
  const designs = old.designs ?? (old.design ? { [catOf(old.design.family)]: old.design } : {});
  const cat = old.cat ?? (old.design ? catOf(old.design.family) : "workshop");
  return { identity: { ...ROWAD, ...old.identity }, cat, contents, designs, marks: { ...NO_MARKS, ...old.marks }, ...(old.sig ? { sig: old.sig } : {}) };
}

export function loadState(): Saved {
  try { return readState(JSON.parse(localStorage.getItem(STATE_KEY) ?? "null")); } catch { return readState(null); }
}

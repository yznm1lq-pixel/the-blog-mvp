// الصفحات الخاصة: لكل صفحة اسمها وهويتها المبدئية وبياناتها المستقلة
import { ROLES, ROWAD, type Identity } from "./rowad.ts";
import type { Roles } from "./types";
import { mix, on } from "./color.ts";

export type SpaceId = string;
/** templates: false تعني أن قوالب هذه الصفحة تُبنى لصاحبها عند الطلب */
export type Space = { id: SpaceId; name: string; identity: Identity; program: string; templates: boolean; own?: boolean };

const plain = (name: string, primary: string, secondary: string): Identity =>
  ({ name, handle: "", hashtag: "", font: "Changa", logo: "logo", logoLight: "logo", colors: { primary, secondary } });

export const SPACES: Record<string, Space> = {
  rowad: { id: "rowad", name: "أكاديمية رُوّاد", identity: ROWAD, program: "رحلة ريادي", templates: true },
  // ألوان محايدة مؤقتة إلى أن تُرفع الهوية
  maz: { id: "maz", name: "MAZ ستديو", identity: plain("MAZ ستديو", "#23252b", "#c8a24a"), program: "رحلة ضيفنا", templates: false },
  yazan: { id: "yazan", name: "يزن القحطاني", identity: plain("يزن القحطاني", "#1f3047", "#c7845a"), program: "رحلة مهندس", templates: true, own: true },
};
/** الصفحات الثلاث الثابتة، أو صفحة أنشأها الاعتماد */
export const isSpace = (v: string) => /^(rowad|maz|yazan|p-[a-f0-9]{8})$/.test(v);

/** يسجّل صفحة جديدة باسمها من قاعدة البيانات */
export function define(id: SpaceId, name: string): Space {
  const space = (SPACES[id] ??= { id, name, identity: plain(name, "#0d0d0d", "#ff5b35"), program: "رحلة ضيفنا", templates: false });
  // الاسم في القاعدة يغلب، فقد يكون المدير غيّره
  space.name = name;
  return space;
}

export function rolesOf(who: Identity): Roles {
  const c = who.colors;
  if (!c) return ROLES;
  return { primary: c.primary, secondary: c.secondary, accent: c.accent ?? (on(c.primary) === "#ffffff" ? c.secondary : c.primary), ink: c.ink ?? "#15161a", bg: c.bg ?? "#ffffff", soft: mix(c.primary, "#ffffff", 0.92) };
}

export const spaceKeys = (id: SpaceId) => ({ state: `${id}-media:v2`, logos: `${id}-logos:v1`, wordmark: `${id}-wordmark:v2`, font: `${id}-font`, sync: `${id}-sync` });

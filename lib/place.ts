// اسم المكان اللي انرسل منه بلاغ الدعم: الصفحة والقسم
const PAGES: Record<string, string> = {
  "/": "الصفحة الرئيسية", "/start": "البداية", "/dashboard": "النبض", "/live": "مباشر", "/board": "المسار", "/write": "المحبرة", "/slides": "مصمم الشرائح",
  "/nashrat": "النشرات", "/team": "الفزعة", "/office": "المكتب", "/reports": "التقارير", "/brand": "هويتنا", "/plans": "الباقات", "/account": "الحساب والفريق", "/private": "حساب خاص",
};
export const SECTIONS: Record<string, string> = {
  "": "مكتبي", ideas: "بنك الأفكار", write: "المحبرة", design: "المصمم", track: "المسار", calendar: "التقويم", numbers: "الأرقام", team: "الفريق",
  me: "ملفي", settings: "الإعدادات", identity: "الهوية", logos: "الشعارات المحفوظة", occasions: "المناسبات", archive: "أرشيفي", feedback: "التقييم",
};

export function placeName(path: string, hash: string, spaces: Record<string, { name: string }>) {
  const [, first = "", second] = path.split("/");
  const space = spaces[first];
  if (space) return `${space.name}، ${second === "logo" ? "مصمم الشعار النصي" : SECTIONS[hash.slice(1)] ?? hash.slice(1)}`;
  return PAGES[path] ?? (path.startsWith("/nashrat/") ? "نشرة" : path);
}

/** الرابط المحفوظ داخل البلاغ، إن كان مساراً داخل الموقع. النص من الزائر فلا نثق به */
export const placeLink = (page: string) => /\((\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?(?:#[a-z]+)?)\)$/.exec(page)?.[1];

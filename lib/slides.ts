export type Content = { kind: "cover" | "text" | "list" | "quote" | "image" | "end"; title: string; body: string; image?: string };

const clean = (s: string) => s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").trim();
export const IMAGE_LINE = /^!\[([^\]]*)\]\(img:([\w-]*)\)$/;

function chunk(text: string, max = 190): string[] {
  const out: string[] = [];
  let cur = "";
  for (const s of text.split(/(?<=[.!؟؛])\s+/)) {
    if (cur && cur.length + s.length + 1 > max) { out.push(cur); cur = s; }
    else cur = cur ? `${cur} ${s}` : s;
  }
  if (cur) out.push(cur);
  return out;
}

/** يحوّل نص النشرة (## وقوائم واقتباس وصور) إلى محتوى الشرائح */
export function toContent(title: string, body: string, brandName: string): Content[] {
  const slides: Content[] = [];
  let heading = "", para: string[] = [], list: string[] = [], quote: string[] = [], cover: string | undefined;
  const flush = () => {
    if (para.length) for (const c of chunk(clean(para.join(" ")))) slides.push({ kind: "text", title: heading, body: c });
    for (let i = 0; i < list.length; i += 4) slides.push({ kind: "list", title: heading || "أبرز النقاط", body: list.slice(i, i + 4).join("\n") });
    if (quote.length) slides.push({ kind: "quote", title: clean(quote.join(" ")), body: "" });
    para = []; list = []; quote = [];
  };
  for (const raw of body.split("\n")) {
    const l = raw.replace(/\u200b/g, "").trim();
    const img = IMAGE_LINE.exec(l);
    if (!l || l === "---") flush();
    else if (img) {
      flush();
      if (!img[2]) continue;
      // أول صورة قبل أي محتوى تصبح صورة الغلاف
      if (!slides.length && !cover) cover = img[2];
      else slides.push({ kind: "image", title: heading, body: clean(img[1]), image: img[2] });
    } else if (/^#{1,3}\s/.test(l)) { flush(); heading = clean(l.replace(/^#+\s*/, "")); }
    else if (/^([-*]|\d+\.)\s/.test(l)) { if (para.length || quote.length) flush(); list.push(clean(l.replace(/^([-*]|\d+\.)\s/, ""))); }
    else if (l.startsWith("> ")) { if (para.length || list.length) flush(); quote.push(l.slice(2)); }
    else { if (list.length || quote.length) flush(); para.push(l); }
  }
  flush();
  return [
    { kind: "cover", title: title || "عنوان النشرة", body: brandName, image: cover },
    ...slides.slice(0, 10),
    { kind: "end", title: "شاركنا رأيك", body: `تابع ${brandName} ليصلك الجديد` },
  ];
}

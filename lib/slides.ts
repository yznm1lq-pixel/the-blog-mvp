export type Slide = { kind: "cover" | "text" | "list" | "quote" | "end"; title: string; body: string };

const clean = (s: string) => s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").trim();

function chunk(text: string, max = 220): string[] {
  const out: string[] = [];
  let cur = "";
  for (const s of text.split(/(?<=[.!؟؛])\s+/)) {
    if (cur && cur.length + s.length + 1 > max) { out.push(cur); cur = s; }
    else cur = cur ? `${cur} ${s}` : s;
  }
  if (cur) out.push(cur);
  return out;
}

/** يحوّل نص النشرة (عناوين ## وقوائم - واقتباس >) إلى شرائح */
export function toSlides(title: string, body: string, brandName: string): Slide[] {
  const slides: Slide[] = [];
  let heading = "";
  for (const block of body.split(/\n{2,}|\n(?=##\s)|(?<=^##[^\n]*)\n/m)) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    let para: string[] = [], list: string[] = [], quote: string[] = [];
    const flush = () => {
      if (para.length) for (const c of chunk(clean(para.join(" ")))) slides.push({ kind: "text", title: heading, body: c });
      for (let i = 0; i < list.length; i += 4) slides.push({ kind: "list", title: heading || "أبرز النقاط", body: list.slice(i, i + 4).join("\n") });
      if (quote.length) slides.push({ kind: "quote", title: clean(quote.join(" ")), body: "" });
      para = []; list = []; quote = [];
    };
    for (const l of lines) {
      if (/^#{1,3}\s/.test(l)) { flush(); heading = clean(l.replace(/^#+\s*/, "")); }
      else if (/^([-*]|\d+\.)\s/.test(l)) { if (para.length || quote.length) flush(); list.push(clean(l.replace(/^([-*]|\d+\.)\s/, ""))); }
      else if (l.startsWith("> ")) { if (para.length || list.length) flush(); quote.push(l.slice(2)); }
      else { if (list.length || quote.length) flush(); para.push(l); }
    }
    flush();
  }
  return [
    { kind: "cover", title: title || "عنوان النشرة", body: brandName },
    ...slides.slice(0, 10),
    { kind: "end", title: "شاركنا رأيك", body: `تابع ${brandName} ليصلك الجديد` },
  ];
}

// تقسيم نص «رحلة مهندس» على الشرائح: كل عنوان يبدأ شريحة، والنص الطويل يتوزع
export type Chunk = { h: string; body: string };
export const LIMIT = 360;

const isHead = (line: string) => /^(##\s|[0-9٠-٩]+\s*[-.)ـ])/.test(line);

export function chunks(raw: string, limit = LIMIT): Chunk[] {
  const out: Chunk[] = [];
  let h = "", body = "";
  const push = () => { if (h || body) out.push({ h, body: body.trim() }); h = ""; body = ""; };
  for (const line of raw.split("\n").map((l) => l.trim()).filter(Boolean)) {
    if (isHead(line)) { push(); h = line.replace(/^##\s*/, ""); continue; }
    // فقرة أطول من الشريحة تُقسم عند نهايات الجمل ثم الكلمات
    const parts = line.length <= limit ? [line] : line.split(/(?<=[.؟!،:])\s+/);
    for (const [i, part] of parts.entries()) {
      for (const piece of part.length <= limit ? [part] : part.match(new RegExp(`.{1,${limit}}(\\s|$)`, "g")) ?? [part]) {
        if (body && body.length + piece.length > limit) { const keep = h; push(); h = keep && ""; }
        body += (body ? (i ? " " : "\n") : "") + piece.trim();
      }
    }
  }
  push();
  return out;
}

const IMAGE_LINE = /^!\[([^\]]*)\]\(img:([\w-]*)\)$/;

export type BlockType = "p" | "h" | "list" | "quote" | "image" | "hr";
export type Block = { id: string; type: BlockType; text: string; src?: string };

let n = 0;
const make = (type: BlockType, text: string, src?: string): Block => ({ id: `b${n++}`, type, text, src });

/** النص المحفوظ ← أقسام. القسم يفصله سطر فارغ */
export function parseBlocks(body: string): Block[] {
  const out: Block[] = [];
  let kind: "p" | "list" | "quote" = "p", lines: string[] = [];
  const flush = () => {
    if (lines.length) out.push(make(kind, lines.join("\n")));
    lines = [];
  };
  const take = (k: typeof kind, text: string) => {
    if (kind !== k) flush();
    kind = k;
    lines.push(text);
  };
  for (const raw of body.split("\n")) {
    const l = raw.trim();
    const img = IMAGE_LINE.exec(l);
    if (!l) flush();
    else if (l === "---") { flush(); out.push(make("hr", "")); }
    else if (img) { flush(); out.push(make("image", img[1], img[2] || undefined)); }
    else if (/^#{1,3}(\s|$)/.test(l)) { flush(); out.push(make("h", l.replace(/^#+\s*/, ""))); }
    else if (/^-(\s|$)/.test(l)) take("list", l.replace(/^-\s?/, ""));
    else if (/^>(\s|$)/.test(l)) take("quote", l.replace(/^>\s?/, ""));
    else take("p", raw.replace(/\u200b/g, ""));
  }
  flush();
  return out;
}

export function serialize(blocks: Block[]): string {
  return blocks
    .map((b) => {
      if (b.type === "hr") return "---";
      if (b.type === "image") return `![${b.text}](img:${b.src ?? ""})`;
      if (b.type === "h") return `## ${b.text}`;
      const lines = b.text.split("\n").filter((l) => l.trim());
      if (b.type === "list") return lines.length ? lines.map((l) => `- ${l}`).join("\n") : "- ";
      if (b.type === "quote") return lines.length ? lines.map((l) => `> ${l}`).join("\n") : "> ";
      // الفقرة الفارغة تبقى بمسافة حتى لا تختفي أثناء الكتابة
      return lines.join("\n") || "\u200b";
    })
    .join("\n\n");
}

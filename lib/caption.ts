// نص المنشور المرافق: يُبنى من المحتوى نفسه، جاهز للنسخ
import type { Cat, Content, Identity } from "./rowad.ts";

export function caption(c: Content, who: Identity, cat: Cat): string {
  const points = c.body.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("## ")).map((l) => `• ${l.slice(3)}`);
  const when = cat === "knowledge" ? "" : [c.date && `📅 ${c.date}`, c.time && `🕕 ${c.time}`, c.place && `📍 ${c.place}`].filter(Boolean).join("\n");
  const people = cat === "session" ? [c.presenter && `الضيف: ${c.presenter}`, c.host && `المحاور: ${c.host}`] : cat === "workshop" ? [c.presenter && `يقدّمها: ${c.presenter}`] : [];
  return [
    c.title,
    people.filter(Boolean).join("\n"),
    points.join("\n"),
    when,
    c.kind === "slides" ? c.closing : "",
    [who.hashtag, who.handle].filter(Boolean).join(" "),
  ].filter(Boolean).join("\n\n");
}

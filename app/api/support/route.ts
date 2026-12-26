// يستقبل بلاغات الدعم ويحفظها في جدول support_reports (لا يُقرأ إلا من لوحة Supabase)
import { supabase } from "@/lib/supabase";

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 6000) return Response.json({ error: "too large" }, { status: 413 });
  let data: Record<string, unknown>;
  try { data = JSON.parse(raw); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }
  const pick = (k: string, max: number) => String(data?.[k] ?? "").slice(0, max);
  const report = { kind: pick("kind", 30), message: pick("message", 2000).trim(), page: pick("page", 200), user_name: pick("user", 80), plan: pick("plan", 20), screen: pick("screen", 30) };
  if (!report.message) return Response.json({ error: "empty" }, { status: 400 });
  const { error } = await supabase.from("support_reports").insert(report);
  if (error) return Response.json({ error: "not saved" }, { status: 502 });
  return Response.json({ delivered: true });
}

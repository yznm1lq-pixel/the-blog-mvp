"use client";

// إيقاف الصفحات والمستخدمين وتفعيلهم وحذفهم. الصلاحية تتحقق منها قاعدة البيانات
import { useCallback, useEffect, useState } from "react";
import { day } from "@/components/requests";
import { supabase } from "@/lib/supabase";

type Page = { slug: string; name: string; suspended: boolean; members: number };
type User = { id: string; email: string; joined: string; last_seen: string | null; suspended: boolean; pages: string | null; admin: boolean };

export function AccountsAdmin({ changed }: { changed: () => Promise<void> }) {
  const [pages, setPages] = useState<Page[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [p, u] = await Promise.all([supabase.rpc("admin_spaces"), supabase.rpc("admin_users")]);
    if (p.error || u.error) return setMsg("تعذّر جلب الحسابات.");
    setPages(p.data as Page[]);
    setUsers(u.data as User[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function run(fn: string, args: Record<string, unknown>, done: string) {
    setBusy(true); setMsg("");
    const { error } = await supabase.rpc(fn, args);
    setBusy(false);
    setMsg(error ? "ما تم التنفيذ. جرّب مرة ثانية." : done);
    if (!error) { await load(); await changed(); }
  }
  /** الحذف ما يرجع، فنطلب كتابة الاسم */
  const sure = (what: string, name: string) => prompt(`${what}\nالحذف نهائي وما يرجع. للتأكيد اكتب: ${name}`)?.trim() === name;

  return (
    <div className="stack">
      <p role="status">{msg}</p>
      <h2>الصفحات الخاصة</h2>
      <ul className="cards">{pages.map((p) => (
        <li key={p.slug}>
          <strong>{p.name}</strong><span className="muted"><bdi>/{p.slug}</bdi>، الأعضاء: {p.members}</span>
          <span className="chip">{p.suspended ? "موقوفة" : "شغّالة"}</span>
          <div className="row">
            <button className="btn small" disabled={busy} onClick={() => (p.suspended || confirm(`إيقاف «${p.name}» مؤقتاً؟ أعضاؤها ما يقدرون يفتحونها إلى أن تفعّلها.`)) && run("admin_suspend_space", { p_slug: p.slug, p_on: !p.suspended }, p.suspended ? "رجّعنا الصفحة." : "أوقفنا الصفحة.")}>{p.suspended ? "فعّلها" : "أوقفها مؤقتاً"}</button>
            <button className="btn small danger" disabled={busy} onClick={() => sure(`حذف «${p.name}» وكل محتواها وتصاميمها وطلباتها.`, p.name) && run("admin_delete_space", { p_slug: p.slug }, "حذفنا الصفحة.")}>أغلقها واحذفها</button>
          </div>
        </li>
      ))}</ul>
      <h2>المستخدمون</h2>
      <ul className="cards">{users.map((u) => (
        <li key={u.id}>
          <strong><bdi>{u.email}</bdi></strong>
          <span>{u.pages ?? "بلا صفحة"}</span>
          <span className="muted">{u.last_seen ? `آخر دخول ${day(u.last_seen)}` : "ما دخل بعد"}</span>
          <span className="chip">{u.admin ? "صاحب المنصة" : u.suspended ? "موقوف" : "شغّال"}</span>
          {!u.admin && (
            <div className="row">
              <button className="btn small" disabled={busy} onClick={() => (u.suspended || confirm(`إيقاف ${u.email}؟ ما يقدر يدخل إلى أن تفعّله.`)) && run("admin_suspend_user", { p_user: u.id, p_on: !u.suspended }, u.suspended ? "فعّلنا المستخدم." : "أوقفنا المستخدم.")}>{u.suspended ? "فعّله" : "أوقفه مؤقتاً"}</button>
              <button className="btn small danger" disabled={busy} onClick={() => sure(`حذف المستخدم ${u.email} وطلباته.`, u.email) && run("admin_delete_user", { p_user: u.id }, "حذفنا المستخدم.")}>احذفه</button>
            </div>
          )}
        </li>
      ))}</ul>
    </div>
  );
}

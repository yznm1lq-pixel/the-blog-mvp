"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Support } from "@/components/support";
import { parseBlocks } from "@/lib/blocks";
import { loadFonts } from "@/lib/fonts";
import { supabase } from "@/lib/supabase";
import { HOUSE } from "@/lib/theme";
import type { Roles } from "@/lib/types";

type Post = { title: string; body: string; author: string; published_at: string; workspace_id: string; images: Record<string, string>; brand: { name?: string; logo?: string; roles?: Partial<Roles>; headFont?: string; bodyFont?: string } };

const hex = (v: string | undefined, fallback: string) => (/^#[0-9a-f]{6}$/i.test(v ?? "") ? v! : fallback);
const image = (v: string | undefined) => (v?.startsWith("data:image/") ? v : "");

export default function Article() {
  const { id } = useParams<{ id: string }>();
  const [post, setPost] = useState<Post | null | undefined>(undefined);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    supabase.from("publications").select("title,body,author,published_at,workspace_id,images,brand").eq("id", id).maybeSingle()
      .then(({ data }) => {
        setPost((data as Post) ?? null);
        if (data?.brand.headFont) loadFonts(data.brand.headFont, data.brand.bodyFont).catch(() => {});
      });
  }, [id]);

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("subscribers").insert({ workspace_id: post!.workspace_id, email: email.trim().toLowerCase() });
    // 23505: مشترك من قبل
    setMsg(!error || error.code === "23505" ? "تم اشتراكك." : "تعذّر الاشتراك. تأكد من البريد.");
  }

  const r = post?.brand.roles ?? {};
  const style = { "--p": hex(r.primary, HOUSE.primary), "--a": hex(r.accent, HOUSE.accent), "--i": hex(r.ink, HOUSE.ink), "--s": hex(r.soft, HOUSE.soft), fontFamily: post?.brand.bodyFont } as React.CSSProperties;

  return (
    <main className="landing">
      <nav className="glass row between">
        <Link className="btn small" href="/nashrat">كل النشرات</Link>
        <Link className="brandmark" style={{ padding: 0 }} href="/"><span className="drop" />المدونة</Link>
      </nav>
      {post === undefined ? <p>لحظة…</p> : post === null ? <p className="glass pad">هذه النشرة غير موجودة.</p> : (
        <article className="mail" style={style}>
          <header>
            {image(post.brand.logo) ? <img src={post.brand.logo} alt={post.brand.name ?? ""} /> : <b>{post.brand.name}</b>}
            <span className="muted">{post.author}، {new Date(post.published_at).toLocaleDateString("ar-SA-u-ca-gregory")}</span>
          </header>
          <h2 style={{ fontFamily: post.brand.headFont }}>{post.title}</h2>
          {parseBlocks(post.body).map((b, i) =>
            b.type === "h" ? <h3 key={i}>{b.text}</h3>
            : b.type === "list" ? <ul key={i}>{b.text.split("\n").filter(Boolean).map((t, k) => <li key={k}>{t}</li>)}</ul>
            : b.type === "quote" ? <blockquote key={i}>{b.text}</blockquote>
            : b.type === "image" ? (image(post.images[b.src ?? ""]) ? <figure key={i}><img src={post.images[b.src!]} alt={b.text} />{b.text && <figcaption>{b.text}</figcaption>}</figure> : null)
            : b.type === "hr" ? <hr key={i} />
            : <p key={i}>{b.text}</p>,
          )}
          <footer>
            <form className="row" onSubmit={subscribe}>
              <span>اشترك في نشرة {post.brand.name}</span>
              <input type="email" dir="ltr" required aria-label="بريدك" style={{ width: 220 }} value={email} onChange={(e) => setEmail(e.target.value)} />
              <button className="btn small">اشترك</button>
              <span role="status">{msg}</span>
            </form>
          </footer>
        </article>
      )}
      <Support />
    </main>
  );
}

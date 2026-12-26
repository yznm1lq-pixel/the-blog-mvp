"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Studio } from "@/components/studio";
import { useStore } from "@/lib/store";

export default function Slides() {
  const { items } = useStore();
  const [id, setId] = useState("");

  useEffect(() => {
    const wanted = new URLSearchParams(location.search).get("item");
    setId(items.find((i) => i.id === wanted)?.id ?? items.find((i) => i.stage === "design")?.id ?? items.find((i) => i.body.trim())?.id ?? items[0]?.id ?? "");
    // مرة واحدة عند فتح الصفحة
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const item = items.find((i) => i.id === id);

  return (
    <>
      <div className="pagehead">
        <h1>مصمم الشرائح</h1>
        <div className="row">
          <select aria-label="المادة" style={{ width: 260 }} value={id} onChange={(e) => setId(e.target.value)}>
            {items.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
          </select>
          {item && <Link className="btn" href={`/write?item=${item.id}`}>افتح النص</Link>}
        </div>
      </div>
      {item ? <Studio key={item.id} item={item} /> : <p className="glass pad">لا توجد مواد بعد. ابدأ من المحبرة.</p>}
    </>
  );
}

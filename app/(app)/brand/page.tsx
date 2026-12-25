"use client";

import Link from "next/link";
import { useState } from "react";
import { FIELDS, recommendedStyle, STYLES } from "@/lib/carousel";
import { useStore } from "@/lib/store";
import type { Brand } from "@/lib/types";

const hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");

/** أبرز الألوان غير الرمادية في الشعار */
function palette(ctx: CanvasRenderingContext2D, w: number, h: number): string[] {
  const data = ctx.getImageData(0, 0, w, h).data;
  const bins = new Map<string, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    if (a < 200 || Math.max(r, g, b) - Math.min(r, g, b) < 40) continue;
    const key = `${r >> 6}-${g >> 6}-${b >> 6}`;
    const x = bins.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    bins.set(key, { n: x.n + 1, r: x.r + r, g: x.g + g, b: x.b + b });
  }
  return [...bins.values()].sort((a, b) => b.n - a.n).slice(0, 3).map((x) => hex(Math.round(x.r / x.n), Math.round(x.g / x.n), Math.round(x.b / x.n)));
}

export default function BrandPage() {
  const { brand, set } = useStore();
  const [msg, setMsg] = useState("");
  const update = (patch: Partial<Brand>) => set((s) => ({ ...s, brand: { ...s.brand, ...patch } }));

  function upload(file?: File) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 400 / Math.max(img.width, img.height));
      const cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(img.width * k));
      cv.height = Math.max(1, Math.round(img.height * k));
      const ctx = cv.getContext("2d")!;
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      const [primary, secondary, accent] = palette(ctx, cv.width, cv.height);
      update({ logo: cv.toDataURL("image/png"), ...(primary && { primary }), ...(secondary && { secondary }), ...(accent && { accent }) });
      setMsg(primary ? "رُفع الشعار وأخذنا ألوانه. عدّلها إذا تحتاج." : "رُفع الشعار. لم نجد فيه ألواناً واضحة، فأبقينا ألوانك.");
      URL.revokeObjectURL(url);
    };
    img.onerror = () => setMsg("تعذّرت قراءة الملف. ارفع صورة PNG أو JPG.");
    img.src = url;
  }

  const look = STYLES.find((s) => s.id === recommendedStyle(brand.field))!.name;

  return (
    <>
      <div className="pagehead"><h1>هوية الجهة</h1><Link className="btn primary" href="/write?tab=carousel">شاهدها على الكروسيل</Link></div>
      <section className="glass pad fields">
        <label className="field">اسم الجهة<input value={brand.name} onChange={(e) => update({ name: e.target.value })} /></label>
        <label className="field">المجال
          <select value={brand.field} onChange={(e) => update({ field: e.target.value })}>{FIELDS.map((f) => <option key={f.name}>{f.name}</option>)}</select>
        </label>
        <label className="field">المعرّف<input dir="ltr" value={brand.handle} onChange={(e) => update({ handle: e.target.value })} /></label>
        <label className="field">الشعار<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => upload(e.target.files?.[0])} /></label>
        {(["primary", "secondary", "accent"] as const).map((k, i) => (
          <label key={k} className="field">{["اللون الأساسي", "اللون الثاني", "لون التمييز"][i]}
            <input type="color" style={{ height: 46 }} value={brand[k]} onChange={(e) => update({ [k]: e.target.value })} />
          </label>
        ))}
        <div className="row">
          {brand.logo && <img src={brand.logo} alt="شعار الجهة" style={{ height: 54, borderRadius: 10, background: "#fff", padding: 4 }} />}
          {brand.logo && <button className="btn small" onClick={() => update({ logo: "" })}>أزل الشعار</button>}
        </div>
        <p className="muted wide" role="status">{msg || `الشكل المقترح لمجالك: ${look}.`}</p>
      </section>
    </>
  );
}

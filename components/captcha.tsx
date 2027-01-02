"use client";

// التحقق من أن الزائر إنسان (Cloudflare Turnstile). يظهر فقط إذا أضيف مفتاح الموقع، والتحقق الفعلي في Supabase
import { useCallback, useEffect, useRef, useState } from "react";

const KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
type Turnstile = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id: string) => void; remove: (id: string) => void };
const turnstile = () => (window as unknown as { turnstile?: Turnstile }).turnstile;

export function useCaptcha() {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef("");
  const [token, setToken] = useState("");

  useEffect(() => {
    if (!KEY) return;
    const draw = () => {
      const t = turnstile();
      if (t && box.current && !id.current) id.current = t.render(box.current, { sitekey: KEY, language: "ar", callback: setToken, "expired-callback": () => setToken("") });
    };
    let script = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    if (!script) { script = document.createElement("script"); script.src = SRC; document.head.appendChild(script); }
    script.addEventListener("load", draw);
    draw();
    return () => { script.removeEventListener("load", draw); if (id.current) turnstile()?.remove(id.current); id.current = ""; };
  }, []);

  // الرمز يُستخدم مرة واحدة
  const reset = useCallback(() => { setToken(""); if (id.current) turnstile()?.reset(id.current); }, []);

  return { widget: KEY ? <div ref={box} /> : null, token: token || undefined, waiting: !!KEY && !token, reset };
}

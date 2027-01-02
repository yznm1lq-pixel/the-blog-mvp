"use client";

import { useEffect, useState } from "react";

/** خانة الوضع أعلى كل صفحة */
export function ThemeToggle() {
  const [theme, setTheme] = useState("");
  useEffect(() => { setTheme(document.documentElement.dataset.theme ?? "light"); }, []);
  function pick(next: string) {
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("almodawana:theme", next); } catch {}
    setTheme(next);
  }
  return (
    <div className="theme-bar">
      <div className="seg" role="group" aria-label="وضع العرض">
        <button aria-pressed={theme === "light"} onClick={() => pick("light")}>☀ فاتح</button>
        <button aria-pressed={theme === "dark"} onClick={() => pick("dark")}>☾ داكن</button>
      </div>
    </div>
  );
}

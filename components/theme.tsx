"use client";

import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(document.documentElement.dataset.theme === "dark"); }, []);
  function toggle() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("almodawana:theme", theme); } catch {}
    setDark(!dark);
  }
  return <button className="theme-btn" onClick={toggle}>{dark ? "الوضع الفاتح" : "الوضع الداكن"}</button>;
}

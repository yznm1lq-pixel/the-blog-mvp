import type { NextConfig } from "next";

// المنصة مقفلة إلى الإطلاق: كل مساراتها ترجع للرئيسية
const LOCKED = ["start", "account", "dashboard", "live", "board", "write", "slides", "nashrat", "team", "office", "reports", "brand", "plans"];

// تمنع تضمين الموقع داخل موقع آخر، وتمنع تسرّب روابط الدعوة عبر Referer
const SECURITY = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const config: NextConfig = {
  headers: async () => [{ source: "/:path*", headers: SECURITY }],
  redirects: async () => LOCKED.map((page) => ({ source: `/${page}/:path*`, destination: "/", permanent: false })),
};

export default config;

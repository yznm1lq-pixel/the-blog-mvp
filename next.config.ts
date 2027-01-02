import type { NextConfig } from "next";

// المنصة مقفلة إلى الإطلاق: كل مساراتها ترجع للرئيسية
const LOCKED = ["start", "account", "dashboard", "live", "board", "write", "slides", "nashrat", "team", "office", "reports", "brand", "plans"];

const config: NextConfig = {
  redirects: async () => LOCKED.map((page) => ({ source: `/${page}/:path*`, destination: "/", permanent: false })),
};

export default config;

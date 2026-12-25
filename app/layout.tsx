import type { Metadata, Viewport } from "next";
import "@fontsource/alexandria/600.css";
import "@fontsource/alexandria/800.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "المدونة | منصة صناعة المحتوى",
  description: "من الفكرة إلى النشر في مكان واحد: متابعة، كتابة، كروسيل، ومكتب يجمع فريقك ووكلاءه.",
};
export const viewport: Viewport = { themeColor: "#eef2ff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <div className="water" aria-hidden="true"><i /><i /><i /><i /></div>
        {children}
      </body>
    </html>
  );
}

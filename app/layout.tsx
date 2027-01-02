import type { Metadata, Viewport } from "next";
import "@fontsource/alexandria/600.css";
import "@fontsource/alexandria/800.css";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "@fontsource/alexandria/400.css";
import "@fontsource/alexandria/500.css";
import "@fontsource/alexandria/700.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/cairo/400.css";
import "@fontsource/cairo/500.css";
import "@fontsource/cairo/700.css";
import "@fontsource/cairo/800.css";
import "@fontsource/tajawal/400.css";
import "@fontsource/tajawal/500.css";
import "@fontsource/tajawal/700.css";
import "@fontsource/tajawal/800.css";
import "@fontsource/almarai/400.css";
import "@fontsource/almarai/700.css";
import "@fontsource/almarai/800.css";
import "@fontsource/readex-pro/400.css";
import "@fontsource/readex-pro/500.css";
import "@fontsource/readex-pro/700.css";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "@fontsource/noto-naskh-arabic/400.css";
import "@fontsource/noto-naskh-arabic/700.css";
import "@fontsource/changa/400.css";
import "@fontsource/changa/500.css";
import "@fontsource/changa/600.css";
import "@fontsource/changa/700.css";
import "@fontsource/changa/800.css";
import { ThemeToggle } from "@/components/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "المدونة | منصة صناعة المحتوى",
  description: "منصة عربية لصناعة المحتوى. قريباً.",
};
export const viewport: Viewport = { themeColor: "#f3f1ea" };

// يطبّق الوضع المحفوظ قبل أول رسم، حتى لا تومض الصفحة
const THEME = `try{var t=localStorage.getItem("almodawana:theme");document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body>
        <ThemeToggle />
        {children}
        <footer className="brandfoot"><b dir="ltr">by almodawana</b><span>كل مراحل المحتوى في مكان واحد</span></footer>
      </body>
    </html>
  );
}

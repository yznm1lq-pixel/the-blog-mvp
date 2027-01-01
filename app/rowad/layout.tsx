import type { Metadata } from "next";

export const metadata: Metadata = { title: "رواد ميديا | مصمم الشرائح", robots: { index: false, follow: false } };

export default function RowadLayout({ children }: { children: React.ReactNode }) {
  return children;
}

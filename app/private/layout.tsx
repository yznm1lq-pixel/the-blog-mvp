import type { Metadata } from "next";

export const metadata: Metadata = { title: "المدونة | حساب خاص", robots: { index: false, follow: false } };

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}

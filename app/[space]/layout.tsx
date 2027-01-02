import "@fontsource/aref-ruqaa/400.css";
import "@fontsource/aref-ruqaa/700.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isSpace, SPACES } from "@/lib/spaces";

export async function generateMetadata({ params }: { params: Promise<{ space: string }> }): Promise<Metadata> {
  const { space } = await params;
  return { title: SPACES[space] ? `المدونة | ${SPACES[space].name}` : "المدونة", robots: { index: false, follow: false } };
}

export default async function SpaceLayout({ children, params }: { children: React.ReactNode; params: Promise<{ space: string }> }) {
  if (!isSpace((await params).space)) notFound();
  return children;
}

"use client";

import type { Cloud } from "./cloud";
import { mediaData } from "./media";
import { supabase } from "./supabase";
import type { Brand, Item } from "./types";

/** ينشر المادة في «نشرات المدونة» العامة. تُرفض من القاعدة لغير المدير والمحرر. */
export async function publish(c: Cloud, item: Item, brand: Brand, at?: string): Promise<{ id: string; listed: boolean }> {
  const images: Record<string, string> = {};
  for (const m of item.body.matchAll(/\(img:([\w-]+)\)/g)) {
    const data = await mediaData(m[1]);
    if (data) images[m[1]] = data;
  }
  const { data, error } = await supabase.from("publications").upsert(
    {
      workspace_id: c.ws, item_id: item.id, title: item.title, body: item.body, images, author: c.name,
      // تاريخ في المستقبل = مجدولة، ولا تظهر للعامة قبله
      published_at: at ?? (item.publishedAt || new Date().toISOString()),
      brand: { name: brand.name, logo: brand.logo, tagline: brand.tagline, roles: brand.roles, bodyFont: brand.bodyFont, headFont: brand.headFont },
    },
    { onConflict: "workspace_id,item_id" },
  ).select("id,listed").single();
  if (error) throw error;
  return data;
}

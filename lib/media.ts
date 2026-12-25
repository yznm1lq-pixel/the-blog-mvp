"use client";

// الصور تُحفظ في IndexedDB لأن localStorage لا يتسع لها
import { useEffect, useState } from "react";

const open = () =>
  new Promise<IDBDatabase>((res, rej) => {
    const r = indexedDB.open("almodawana-media", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("img");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });

async function put(id: string, value: string) {
  const db = await open();
  await new Promise<void>((res, rej) => {
    const t = db.transaction("img", "readwrite");
    t.objectStore("img").put(value, id);
    t.oncomplete = () => res();
    t.onerror = () => rej(t.error);
  });
}

async function get(id: string) {
  const db = await open();
  return new Promise<string | undefined>((res, rej) => {
    const r = db.transaction("img").objectStore("img").get(id);
    r.onsuccess = () => res(r.result as string | undefined);
    r.onerror = () => rej(r.error);
  });
}

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error("image"));
    img.src = src;
  });

/** يصغّر الصورة ويعيدها كـ data URL */
export async function shrink(file: Blob, max = 1600): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const w = img.naturalWidth || 800, h = img.naturalHeight || 800;
    const k = Math.min(1, max / Math.max(w, h));
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(w * k));
    cv.height = Math.max(1, Math.round(h * k));
    cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
    const png = file.type === "image/png" || file.type === "image/svg+xml";
    return cv.toDataURL(png ? "image/png" : "image/jpeg", 0.88);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function saveImage(file: Blob): Promise<string> {
  const id = "m" + Math.random().toString(36).slice(2, 10);
  await put(id, await shrink(file));
  return id;
}

export type Images = Record<string, HTMLImageElement>;

/** يحمّل الصور المطلوبة بمعرّفاتها */
export function useImages(ids: string[]): Images {
  const [images, setImages] = useState<Images>({});
  const key = [...new Set(ids)].sort().join(",");
  useEffect(() => {
    let live = true;
    for (const id of key.split(",").filter(Boolean)) {
      get(id)
        .then((src) => (src ? loadImage(src) : null))
        .then((img) => { if (img && live) setImages((m) => (m[id] ? m : { ...m, [id]: img })); })
        .catch(() => {});
    }
    return () => { live = false; };
  }, [key]);
  return images;
}

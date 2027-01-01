"use client";

// تفريغ خلفية الصورة داخل المتصفح بنموذج MODNet، فلا تغادر الصورة الجهاز
import type * as Ort from "onnxruntime-web";
import { loadImage } from "./media";

let session: Promise<{ ort: typeof Ort; run: Ort.InferenceSession }> | null = null;

function model() {
  session ??= (async () => {
    const ort = (await import("onnxruntime-web/wasm")) as unknown as typeof Ort;
    ort.env.wasm.wasmPaths = "/rowad/ort/";
    ort.env.wasm.numThreads = 1;
    return { ort, run: await ort.InferenceSession.create("/rowad/modnet.onnx") };
  })();
  session.catch(() => { session = null; });
  return session;
}

const canvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/** يقص الفراغ الشفاف حول الشخص حتى يملأ مكانه في التصميم */
export function trim(cv: HTMLCanvasElement) {
  const { width: w, height: h } = cv;
  const d = cv.getContext("2d")!.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) throw new Error("empty");
  const out = canvas(x1 - x0 + 1, y1 - y0 + 1);
  out.getContext("2d")!.drawImage(cv, -x0, -y0);
  return out;
}

/** يعيد PNG شفافة للشخص. الصورة المفرغة أصلاً تُقص فقط. */
export async function cutout(file: Blob): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
    const cv = canvas(w, h), c = cv.getContext("2d")!;
    c.drawImage(img, 0, 0, w, h);
    const pixels = c.getImageData(0, 0, w, h);
    const transparent = [0, w - 1].every((x) => pixels.data[x * 4 + 3] < 40);
    if (!transparent) {
      const { ort, run } = await model();
      const s = 512 / Math.min(w, h);
      const mw = Math.max(32, Math.floor(Math.min(1024, w * s) / 32) * 32), mh = Math.max(32, Math.floor(Math.min(1024, h * s) / 32) * 32);
      const small = canvas(mw, mh).getContext("2d")!;
      small.drawImage(cv, 0, 0, mw, mh);
      const rgba = small.getImageData(0, 0, mw, mh).data;
      const input = new Float32Array(3 * mw * mh);
      for (let i = 0; i < mw * mh; i++) for (let ch = 0; ch < 3; ch++) input[ch * mw * mh + i] = rgba[i * 4 + ch] / 127.5 - 1;
      const result = await run.run({ [run.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, mh, mw]) });
      const matte = result[run.outputNames[0]].data as Float32Array;
      // القناع بمقاس النموذج، نكبّره لمقاس الصورة ثم نطبقه على الشفافية
      const mask = canvas(mw, mh), m = mask.getContext("2d")!, md = m.createImageData(mw, mh);
      matte.forEach((v, i) => { md.data[i * 4 + 3] = Math.round(Math.min(1, Math.max(0, v)) * 255); });
      m.putImageData(md, 0, 0);
      c.globalCompositeOperation = "destination-in";
      c.drawImage(mask, 0, 0, w, h);
    }
    const out = trim(cv);
    return await new Promise<Blob>((res, rej) => out.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}

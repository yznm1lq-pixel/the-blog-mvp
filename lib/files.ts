"use client";

/** يحوّل الملف المرفوع (صورة أو PDF) إلى صور صفحات */
export async function pagesFrom(file: File, max = 6): Promise<Blob[]> {
  if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) return [file];
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const doc = await task.promise;
    const out: Blob[] = [];
    for (let n = 1; n <= Math.min(max, doc.numPages); n++) {
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale: 1400 / Math.max(page.view[2] - page.view[0], page.view[3] - page.view[1]) });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport }).promise;
      out.push(await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("pdf"))), "image/png")));
    }
    return out;
  } finally {
    await task.destroy();
  }
}

export const FONTS = ["Alexandria", "IBM Plex Sans Arabic", "Cairo", "Tajawal", "Almarai", "Readex Pro", "Noto Naskh Arabic", "Amiri", "Changa"];

export async function loadFonts(...families: string[]) {
  await Promise.allSettled(
    families.flatMap((f) => [400, 500, 700, 800].map((w) => document.fonts.load(`${w} 40px "${f}"`, "نص عربي abc 123"))),
  );
}

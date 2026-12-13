/**
 * Mengekstrak slug dari href tanpa bergantung pada domain di dalam HTML.
 * Contoh: "https://samehadaku.example/anime/naruto-sub-indo/" -> "naruto-sub-indo"
 */
export function extractSlug(rawHref: string | undefined, baseUrl: string): string {
  if (!rawHref) return '';
  try {
    const parsed = new URL(rawHref, baseUrl);
    const segments = parsed.pathname.split('/').filter(Boolean);
    return segments[segments.length - 1] || '';
  } catch {
    const cleaned = rawHref.split('?')[0].split('#')[0].replace(/^\/+|\/+$/g, '');
    const parts = cleaned.split('/').filter(Boolean);
    return parts[parts.length - 1] || '';
  }
}

export function cleanText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

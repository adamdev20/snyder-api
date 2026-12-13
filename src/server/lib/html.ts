const ENTITIES: Record<string, string> = { '&amp;': '&', '&quot;': '"', '&#39;': "'", '&#038;': '&', '&#38;': '&', '&lt;': '<', '&gt;': '>' };

function decodeEntities(value: string): string {
  return value.replace(/&(?:amp|quot|lt|gt|#39|#038|#38);/g, (m) => ENTITIES[m] ?? m);
}

function readAttr(tag: string, name: string): string {
  const re = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const m = tag.match(re);
  return decodeEntities((m?.[1] ?? m?.[2] ?? m?.[3] ?? '').trim());
}

/**
 * Mengambil seluruh src iframe dari potongan/halaman HTML, berurutan sesuai kemunculan.
 * Dipakai untuk respons AJAX player Samehadaku dan iframe default di halaman episode.
 * Hasil masih mentah: wajib divalidasi dengan assertSafePlayerUrl.
 */
export function extractIframeSources(html: string): string[] {
  const out: string[] = [];
  for (const tag of html.match(/<iframe\b[^>]*>/gi) ?? []) {
    const src = readAttr(tag, 'src');
    const candidate = src && !/^(?:about:|javascript:|data:)/i.test(src) ? src : readAttr(tag, 'data-src') || readAttr(tag, 'data-lazy-src');
    if (candidate && !/^(?:about:|javascript:|data:)/i.test(candidate)) out.push(candidate);
  }
  return out;
}

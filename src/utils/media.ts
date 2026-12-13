/**
 * Helper murni (tanpa dependency) untuk poster, slug episode, dan judul.
 * Dipisah supaya mudah dites.
 */

const LAZY_ATTRS = [
  "data-lazy-src",
  "data-src",
  "data-original",
  "data-lazy",
  "data-cfsrc",
  "src",
] as const;

function isPlaceholder(url: string): boolean {
  return (
    !url ||
    url.startsWith("data:") ||
    /placeholder|blank\.gif|loading\.(gif|svg)|lazy\.(gif|png)|1x1/i.test(url)
  );
}

function firstFromSrcset(srcset: string | undefined): string {
  if (!srcset) return "";
  const first = srcset.split(",")[0]?.trim().split(/\s+/)[0];
  return first || "";
}

/** Pilih URL gambar terbaik dari atribut <img> (mendukung lazy-load). */
export function pickImageUrl(
  attrs: Record<string, string | undefined>,
  baseUrl?: string
): string {
  const candidates: string[] = [];
  for (const key of LAZY_ATTRS) candidates.push((attrs[key] || "").trim());
  candidates.push(firstFromSrcset(attrs["data-lazy-srcset"] || attrs["data-srcset"]));
  candidates.push(firstFromSrcset(attrs["srcset"]));

  for (const raw of candidates) {
    if (isPlaceholder(raw)) continue;
    return absolutizeUrl(raw, baseUrl);
  }
  return "";
}

export function absolutizeUrl(url: string, baseUrl?: string): string {
  let out = url.trim();
  if (!out) return "";
  if (out.startsWith("//")) out = `https:${out}`;
  else if (out.startsWith("/") && baseUrl) out = `${baseUrl.replace(/\/+$/, "")}${out}`;
  return out.replace(/^http:\/\//i, "https://");
}

/** "…-episode-05-subtitle-indonesia" -> slug seri "…". null bila bukan slug episode. */
export function deriveSeriesSlug(slug: string): string | null {
  const m = slug.match(/^(.*?)-(?:episode|eps?)-\d+(?:-\d+)?(?:-(?:end|tamat|final))?(?:-sub(?:title)?-(?:indo(?:nesia)?))?$/i);
  if (!m || !m[1]) return null;
  return m[1];
}

export function looksLikeEpisodeSlug(slug: string): boolean {
  return /-(?:episode|eps?)-\d+/i.test(slug);
}

/** "Ep 05" / "Episode 508" / "05" -> "05" */
export function extractEpisodeNumber(text: string | undefined | null): string | undefined {
  if (!text) return undefined;
  const m = text.match(/(\d+(?:\.\d+)?)/);
  return m ? m[1] : undefined;
}

/** Bersihkan judul rilis agar cocok dicari sebagai judul seri. */
export function cleanSeriesTitle(raw: string): string {
  return raw
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/\bsub(title)?\.?\s*(indonesia|indo)\b/gi, " ")
    .replace(/\b(episode|eps?)\.?\s*\d+(\s*[-–]\s*\d+)?\b/gi, " ")
    .replace(/\b(season|musim)\s*\d+\b/gi, " ")
    .replace(/\bS\d{1,2}\b/g, " ")
    .replace(/\b(end|tamat|batch|final)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

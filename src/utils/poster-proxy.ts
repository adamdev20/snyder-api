/**
 * Menambahkan `posterProxy` (URL lewat /v1/img milik API ini) di setiap objek
 * yang punya `poster`. `poster` asli tetap dipertahankan.
 */
export function proxyUrl(origin: string, poster: string): string {
  if (!poster || !/^https?:\/\//i.test(poster)) return "";
  return `${origin}/v1/img?url=${encodeURIComponent(poster)}`;
}

export function addPosterProxy<T>(value: T, origin: string): T {
  if (Array.isArray(value)) {
    return value.map((v) => addPosterProxy(v, origin)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const src = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(src)) out[k] = addPosterProxy(v, origin);
    if (typeof src.poster === "string") out.posterProxy = proxyUrl(origin, src.poster);
    return out as T;
  }
  return value;
}

import { SAMEHADAKU_PATHS, type AjaxActions } from '../../config/sources';
import { AppError } from '../../lib/errors';
import { extractIframeSources } from '../../lib/html';
import { postFormText } from '../../lib/http';
import { assertSafePlayerUrl } from '../../lib/urlSafety';
import { decodeServerRef } from './serverToken';

export function episodePath(slug: string, template: string): string {
  return template.replace('{slug}', encodeURIComponent(slug));
}

/** Nonce dari respons AJAX: JSON {data|nonce} atau string polos. Tidak ada nilai cadangan. */
export function parseNonce(body: string): string | null {
  const text = body.trim();
  let candidate = text;
  try {
    const json = JSON.parse(text) as unknown;
    if (typeof json === 'string') candidate = json;
    else if (json && typeof json === 'object') {
      const o = json as { data?: unknown; nonce?: unknown };
      const inner = o.data && typeof o.data === 'object' ? (o.data as { nonce?: unknown }).nonce : o.data;
      candidate = String(inner ?? o.nonce ?? '');
    }
  } catch { /* bukan JSON: pakai teks polos */ }
  return /^[A-Za-z0-9_-]{4,64}$/.test(candidate) ? candidate : null;
}

/**
 * Mengubah serverId menjadi URL player nyata:
 *   1. decode token -> {post, nume, type, episode} (divalidasi ketat)
 *   2. (jika actions.nonce diisi) POST action=<nonce action> untuk mengambil nonce
 *   3. POST action=<stream action>&post&nume&type&nonce ke endpoint AJAX dari konfigurasi
 *   4. ambil <iframe src> dari respons, lalu validasi URL (http/https, bukan internal/iklan/aset statis)
 * Tidak ada nilai fallback: gagal = AppError.
 */
export async function resolveServerUrl(serverId: string, baseUrl: string, actions: AjaxActions): Promise<string> {
  const ref = decodeServerRef(serverId);
  const ajaxUrl = new URL(SAMEHADAKU_PATHS.ajax, `${baseUrl}/`).toString();
  const referer = new URL(episodePath(ref.episode, SAMEHADAKU_PATHS.episodeCandidates[0]), `${baseUrl}/`).toString();

  const form = new URLSearchParams({ action: actions.stream, post: ref.post, nume: ref.nume, type: ref.type });
  if (actions.nonce) {
    const nonce = parseNonce(await postFormText(ajaxUrl, baseUrl, new URLSearchParams({ action: actions.nonce }), referer));
    if (!nonce) throw new AppError('SERVER_UNRESOLVED', 'Upstream tidak mengembalikan nonce yang valid; periksa NONCE_ACTION', 502);
    form.set('nonce', nonce);
  }

  const body = await postFormText(ajaxUrl, baseUrl, form, referer);
  const sources = extractIframeSources(body);
  if (!sources.length) {
    throw new AppError('SERVER_UNRESOLVED', 'Upstream tidak mengembalikan iframe player untuk server ini', 502);
  }

  let firstError: AppError | null = null;
  for (const candidate of sources) {
    try {
      return assertSafePlayerUrl(candidate, baseUrl);
    } catch (err) {
      if (err instanceof AppError) firstError ??= err;
      else throw err;
    }
  }
  throw firstError ?? new AppError('UNSUPPORTED_SERVER', 'Server tidak menghasilkan URL player yang valid', 422);
}

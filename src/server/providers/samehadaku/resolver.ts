import { SAMEHADAKU_PATHS } from '../../config/sources';
import { AppError } from '../../lib/errors';
import { extractIframeSources } from '../../lib/html';
import { postFormText } from '../../lib/http';
import { assertSafePlayerUrl } from '../../lib/urlSafety';
import { decodeServerRef } from './serverToken';

export function episodePath(slug: string, template: string): string {
  return template.replace('{slug}', encodeURIComponent(slug));
}

/**
 * Mengubah serverId menjadi URL player nyata:
 *   1. decode token -> {post, nume, type, episode} (divalidasi ketat)
 *   2. POST action=player_ajax ke endpoint AJAX upstream (dari konfigurasi, bukan dari token)
 *   3. ambil <iframe src> dari fragmen HTML respons
 *   4. validasi URL (http/https, bukan internal, bukan iklan/aset statis)
 * Tidak ada nilai fallback: gagal = AppError.
 */
export async function resolveServerUrl(serverId: string, baseUrl: string): Promise<string> {
  const ref = decodeServerRef(serverId);
  const form = new URLSearchParams({ action: 'player_ajax', post: ref.post, nume: ref.nume, type: ref.type });
  const ajaxUrl = new URL(SAMEHADAKU_PATHS.ajax, `${baseUrl}/`).toString();
  const referer = new URL(episodePath(ref.episode, SAMEHADAKU_PATHS.episodeCandidates[0]), `${baseUrl}/`).toString();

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

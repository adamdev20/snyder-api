import { AppError } from '../../lib/errors';

/**
 * serverId = Base64URL(JSON {p: post, n: nume, t: type, e: episodeSlug}).
 * Token hanya membawa parameter AJAX milik Samehadaku (bukan URL), sehingga tidak ada
 * URL arbitrer dari token yang pernah di-fetch. Endpoint AJAX selalu dibangun dari konfigurasi.
 */
export interface ServerRef {
  post: string;
  nume: string;
  type: string;
  episode: string;
}

const POST_RE = /^\d{1,12}$/;
const NUME_RE = /^\d{1,3}$/;
const TYPE_RE = /^[a-z0-9_-]{1,24}$/i;
export const SLUG_RE = /^[a-z0-9][a-z0-9._-]{0,199}$/i;

export function isValidRef(ref: ServerRef): boolean {
  return POST_RE.test(ref.post) && NUME_RE.test(ref.nume) && TYPE_RE.test(ref.type) && SLUG_RE.test(ref.episode);
}

export function encodeServerRef(ref: ServerRef): string {
  if (!isValidRef(ref)) throw new AppError('UPSTREAM_PARSE_ERROR', 'Data server upstream tidak valid', 502);
  const bytes = new TextEncoder().encode(JSON.stringify({ p: ref.post, n: ref.nume, t: ref.type, e: ref.episode }));
  let binary = '';
  bytes.forEach((b) => { binary += String.fromCharCode(b); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeServerRef(token: string): ServerRef {
  const invalid = () => new AppError('INVALID_SERVER_ID', 'serverId tidak valid atau bukan token server Samehadaku', 400);
  if (!token || token.length > 512 || !/^[A-Za-z0-9_-]+$/.test(token)) throw invalid();
  try {
    const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, '='));
    const json = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (ch) => ch.charCodeAt(0)));
    const obj = JSON.parse(json) as Record<string, unknown> | null;
    if (typeof obj !== 'object' || obj === null) throw invalid();
    const ref: ServerRef = {
      post: String(obj.p ?? ''),
      nume: String(obj.n ?? ''),
      type: String(obj.t ?? ''),
      episode: String(obj.e ?? ''),
    };
    if (!isValidRef(ref)) throw invalid();
    return ref;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw invalid();
  }
}

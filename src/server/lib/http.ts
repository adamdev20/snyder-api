import { AppError } from './errors';
import { logWarn } from './log';

const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const DEFAULT_TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;

export function buildUpstreamHeaders(baseUrl: string, extra?: Record<string, string>): Record<string, string> {
  return {
    'User-Agent': BROWSER_USER_AGENT,
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
    Referer: `${baseUrl}/`,
    ...extra,
  };
}

export interface SafeFetchOptions {
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  /** Dipanggil untuk URL awal dan setiap hop redirect; lempar AppError untuk menolak. */
  validateTarget: (url: URL) => void;
}

function mapNetworkError(err: unknown, url: URL): AppError {
  const name = (err as { name?: string })?.name;
  if (name === 'TimeoutError' || name === 'AbortError') {
    return new AppError('UPSTREAM_TIMEOUT', `Upstream ${url.hostname} tidak merespons tepat waktu`, 504);
  }
  logWarn('upstream_network_error', { host: url.hostname, name });
  return new AppError('UPSTREAM_UNREACHABLE', `Tidak dapat terhubung ke upstream ${url.hostname}`, 502);
}

/**
 * fetch dengan timeout, redirect manual (maks 3 hop, tiap hop divalidasi), dan tanpa
 * mengikuti redirect untuk POST. Mencegah SSRF lewat redirect dan open-redirect.
 */
export async function safeFetch(startUrl: string, opts: SafeFetchOptions): Promise<Response> {
  const method = opts.method ?? 'GET';
  let current = new URL(startUrl);
  for (let hop = 0; ; hop++) {
    opts.validateTarget(current);
    let res: Response;
    try {
      res = await fetch(current.toString(), {
        method,
        headers: opts.headers,
        body: opts.body,
        redirect: 'manual',
        signal: AbortSignal.timeout(opts.timeoutMs ?? DEFAULT_TIMEOUT_MS),
      });
    } catch (err) {
      throw mapNetworkError(err, current);
    }

    const location = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && location) {
      await res.body?.cancel();
      if (method !== 'GET') {
        throw new AppError('UPSTREAM_REDIRECT', 'Upstream mengalihkan request POST; periksa SAMEHADAKU_BASE_URL', 502);
      }
      if (hop >= MAX_REDIRECTS) {
        throw new AppError('UPSTREAM_REDIRECT', 'Terlalu banyak redirect dari upstream', 502);
      }
      current = new URL(location, current);
      continue;
    }
    return res;
  }
}

/** Validator: hanya host yang sama dengan SAMEHADAKU_BASE_URL (redirect ke domain lain = domain berpindah). */
export function sameHostValidator(baseUrl: string): (url: URL) => void {
  const base = new URL(baseUrl);
  return (url) => {
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new AppError('UPSTREAM_REDIRECT', 'Upstream mengalihkan ke skema tidak didukung', 502);
    }
    if (url.hostname !== base.hostname) {
      throw new AppError(
        'UPSTREAM_REDIRECT',
        `Upstream mengalihkan ke ${url.hostname}. Jika domain berpindah, perbarui SAMEHADAKU_BASE_URL`,
        502
      );
    }
  };
}

export function throwForStatus(res: Response, url: string): void {
  if (res.ok) return;
  const host = new URL(url).hostname;
  if (res.status === 404 || res.status === 410) {
    throw new AppError('NOT_FOUND', 'Halaman tidak ditemukan di upstream', 404);
  }
  if (res.status === 403 || res.status === 429 || res.status === 503) {
    logWarn('upstream_blocked', { host, status: res.status });
    throw new AppError('UPSTREAM_BLOCKED', `Upstream menolak request (HTTP ${res.status}); kemungkinan proteksi bot atau rate limit`, 502);
  }
  logWarn('upstream_http_error', { host, status: res.status });
  throw new AppError('UPSTREAM_ERROR', `Upstream mengembalikan HTTP ${res.status}`, 502);
}

/** Halaman tantangan Cloudflare datang dengan HTTP 200 pada beberapa konfigurasi. */
export function isChallengePage(html: string): boolean {
  return /<title>\s*(?:Just a moment|Attention Required!)/i.test(html);
}

function getEdgeCache(): Cache | null {
  try {
    const storage = caches as unknown as { default?: Cache };
    return storage.default ?? null;
  } catch {
    return null;
  }
}

export async function fetchHtmlCached(url: string, baseUrl: string, ttlSeconds = 300): Promise<string> {
  const cache = getEdgeCache();
  const cacheKey = new Request(url, { method: 'GET' });

  if (cache && ttlSeconds > 0) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit.text();
  }

  const res = await safeFetch(url, {
    headers: buildUpstreamHeaders(baseUrl),
    validateTarget: sameHostValidator(baseUrl),
  });
  throwForStatus(res, url);

  const html = await res.text();
  if (!html.trim()) throw new AppError('UPSTREAM_ERROR', 'Upstream mengembalikan respons kosong', 502);
  if (isChallengePage(html)) {
    throw new AppError('UPSTREAM_BLOCKED', 'Upstream menampilkan halaman tantangan bot (Cloudflare)', 502);
  }

  if (cache && ttlSeconds > 0) {
    await cache.put(
      cacheKey,
      new Response(html, {
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': `public, max-age=${ttlSeconds}` },
      })
    );
  }
  return html;
}

/** POST form ke upstream (tidak di-cache, tidak mengikuti redirect). */
export async function postFormText(
  url: string,
  baseUrl: string,
  form: URLSearchParams,
  referer: string
): Promise<string> {
  const res = await safeFetch(url, {
    method: 'POST',
    headers: buildUpstreamHeaders(baseUrl, {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'X-Requested-With': 'XMLHttpRequest',
      Accept: '*/*',
      Referer: referer,
      Origin: new URL(baseUrl).origin,
    }),
    body: form.toString(),
    validateTarget: sameHostValidator(baseUrl),
  });
  const text = await res.text();
  // WordPress membalas "-1" (HTTP 403) saat nonce/action ditolak; ini bukan blokir bot.
  if (!res.ok && text.trim() === '-1') {
    throw new AppError('UPSTREAM_REJECTED', 'Upstream menolak request AJAX (nonce atau action tidak valid); periksa NONCE_ACTION dan STREAM_ACTION', 502);
  }
  throwForStatus(res, url);
  return text;
}

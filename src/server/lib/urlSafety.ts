import { AppError } from './errors';

/**
 * Validasi URL yang berasal dari data upstream (iframe src, URL gambar).
 * Kita TIDAK melakukan fetch ke URL embed; validasi ini memastikan URL yang
 * dikembalikan ke client tidak mengarah ke jaringan internal, skema berbahaya,
 * atau domain iklan/afiliasi.
 */

const BLOCKED_HOST_SUFFIXES = [
  '.localhost', '.local', '.internal', '.lan', '.intranet', '.corp', '.localdomain', '.home.arpa',
];

/** Domain iklan, pemendek tautan, dan widget non-player. Cocok untuk host persis atau subdomain. */
const NON_PLAYER_DOMAINS = [
  // jaringan iklan
  'doubleclick.net', 'googlesyndication.com', 'googleadservices.com', 'adsterra.com',
  'popads.net', 'popcash.net', 'propellerads.com', 'exoclick.com', 'juicyads.com',
  'trafficjunky.com', 'clickadu.com', 'hilltopads.com', 'adcash.com', 'mgid.com',
  // pemendek tautan / afiliasi
  'bit.ly', 'tinyurl.com', 'cutt.ly', 'shorte.st', 'adf.ly', 's.shopee.co.id', 'shope.ee',
  's.click.aliexpress.com', 'tokopedia.link',
  // widget yang bukan player video
  'disqus.com', 'facebook.com', 'twitter.com', 'recaptcha.net',
];

const STATIC_ASSET_PATH = /\.(?:jpe?g|png|gif|webp|svg|ico|css|js|json|zip|rar|7z|apk|exe|pdf|txt)$/i;

function isPrivateIPv4(host: string): boolean {
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const [a, b, c] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 192 && b === 0 && c === 2) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113)
  );
}

export function isBlockedHostname(rawHost: string): boolean {
  const host = rawHost.toLowerCase().replace(/\.$/, '');
  if (!host) return true;
  // Literal IPv6 (termasuk ::1, fc00::/7, ::ffff:10.0.0.1) ditolak seluruhnya: embed asli memakai domain.
  if (host.startsWith('[') || host.includes(':')) return true;
  if (host === 'localhost' || BLOCKED_HOST_SUFFIXES.some((s) => host.endsWith(s))) return true;
  if (isPrivateIPv4(host)) return true;
  // Hostname satu label (mis. "redis", "metadata") hanya resolve di jaringan internal.
  if (!host.includes('.')) return true;
  return false;
}

export function isNonPlayerDomain(rawHost: string): boolean {
  const host = rawHost.toLowerCase().replace(/\.$/, '');
  return NON_PLAYER_DOMAINS.some((d) => host === d || host.endsWith('.' + d));
}

/** Dasar keamanan untuk setiap URL luar yang akan disentuh/diteruskan. Melempar AppError bila tidak aman. */
export function assertPublicHttpUrl(url: URL): void {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new AppError('UNSAFE_URL', 'Hanya URL http/https yang diizinkan', 422);
  }
  if (url.username || url.password) {
    throw new AppError('UNSAFE_URL', 'URL dengan kredensial tidak diizinkan', 422);
  }
  if (url.port && url.port !== '80' && url.port !== '443') {
    throw new AppError('UNSAFE_URL', 'Port non-standar tidak diizinkan', 422);
  }
  if (isBlockedHostname(url.hostname)) {
    throw new AppError('UNSAFE_URL', 'Host mengarah ke jaringan lokal/internal dan ditolak', 422);
  }
}

/**
 * Memvalidasi kandidat URL player hasil resolusi. `base` dipakai untuk URL relatif / protocol-relative.
 * Mengembalikan URL ter-normalisasi, atau melempar AppError (UNSAFE_URL / UNSUPPORTED_SERVER).
 */
export function assertSafePlayerUrl(raw: string, base: string): string {
  let url: URL;
  try {
    url = new URL(raw.trim(), base);
  } catch {
    throw new AppError('UNSUPPORTED_SERVER', 'Data server bukan URL yang valid', 422);
  }
  assertPublicHttpUrl(url);
  if (isNonPlayerDomain(url.hostname)) {
    throw new AppError('UNSUPPORTED_SERVER', 'Server mengarah ke domain iklan/widget, bukan player', 422);
  }
  if (STATIC_ASSET_PATH.test(url.pathname)) {
    throw new AppError('UNSUPPORTED_SERVER', 'URL server adalah berkas statis/unduhan, bukan player', 422);
  }
  return url.toString();
}

/** Versi non-throwing untuk parser yang hanya ingin menyaring kandidat. */
export function safePlayerUrlOrNull(raw: string, base: string): string | null {
  try {
    return assertSafePlayerUrl(raw, base);
  } catch {
    return null;
  }
}

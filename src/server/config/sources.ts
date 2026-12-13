import type { AppBindings } from '../types';

/** Satu-satunya konfigurasi domain upstream provider anime. Override via SAMEHADAKU_BASE_URL. */
export const DEFAULT_SAMEHADAKU_BASE_URL = 'https://v2.samehadaku.how';

/**
 * Pola path upstream. Dipusatkan di sini agar perubahan struktur URL tidak menyebar ke kode.
 * `{slug}` diganti slug yang sudah divalidasi dan di-encode.
 * Halaman episode dicoba berurutan; terverifikasi dari browser: v2.samehadaku.how memakai /{slug}/ (fallback /episode/{slug}/).
 */
export const SAMEHADAKU_PATHS = {
  episodeCandidates: ['/{slug}/', '/episode/{slug}/'],
  ajax: '/wp-admin/admin-ajax.php',
} as const;

/**
 * Action admin-ajax Samehadaku (hash, bisa berubah sewaktu-waktu). Override via env NONCE_ACTION / STREAM_ACTION.
 * Nilai default berasal dari scraper komunitas dan BELUM diverifikasi oleh proyek ini: cek di DevTools → Network
 * saat mengklik server di halaman episode (request POST ke admin-ajax.php).
 */
export const DEFAULT_NONCE_ACTION = 'aa1208d27f29ca340c92c66d1926f13f';
export const DEFAULT_STREAM_ACTION = '2a3505c93b0035d3f455df82bf976b84';

export interface AjaxActions { nonce: string; stream: string }

export function getAjaxActions(env?: AppBindings): AjaxActions {
  const nonce = env?.NONCE_ACTION !== undefined ? env.NONCE_ACTION.trim() : DEFAULT_NONCE_ACTION;
  const stream = (env?.STREAM_ACTION || DEFAULT_STREAM_ACTION).trim();
  return { nonce, stream };
}

export function getSamehadakuBaseUrl(env?: AppBindings): string {
  const configured = (env?.SAMEHADAKU_BASE_URL || DEFAULT_SAMEHADAKU_BASE_URL).trim();
  return configured.replace(/\/+$/, '');
}

export function getAllowedOrigins(env?: AppBindings): string[] {
  const defaults = [
    'https://stream.adamsnyder.my.id',
    'https://adamsnyder.my.id',
    'https://porto.adamsnyder.my.id',
    'http://localhost:5173',
    'http://localhost:3000',
  ];

  if (!env?.ALLOWED_ORIGINS) return defaults;
  const extra = env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
  return Array.from(new Set([...defaults, ...extra]));
}

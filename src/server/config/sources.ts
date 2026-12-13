import type { AppBindings } from '../types';

/** Satu-satunya konfigurasi domain upstream provider anime. Override via SAMEHADAKU_BASE_URL. */
export const DEFAULT_SAMEHADAKU_BASE_URL = 'https://v2.samehadaku.how';

/**
 * Pola path upstream. Dipusatkan di sini agar perubahan struktur URL tidak menyebar ke kode.
 * `{slug}` diganti slug yang sudah divalidasi dan di-encode.
 * Halaman episode dicoba berurutan: contoh resmi memakai /episode/{slug}/, sebagian versi situs memakai /{slug}/.
 */
export const SAMEHADAKU_PATHS = {
  episodeCandidates: ['/episode/{slug}/', '/{slug}/'],
  ajax: '/wp-admin/admin-ajax.php',
} as const;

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

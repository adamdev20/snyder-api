import type { AppBindings } from '../types';

/**
 * Root endpoint for the Samehadaku source adapter.
 * If the upstream API moves, change this value only (or the Worker variable).
 */
export const DEFAULT_SAMEHADAKU_API_BASE_URL =
  'https://www.sankavollerei.web.id/anime/samehadaku';

export function getSamehadakuApiBaseUrl(env?: AppBindings): string {
  const configured = (
    env?.SAMEHADAKU_API_BASE_URL || DEFAULT_SAMEHADAKU_API_BASE_URL
  ).trim();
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

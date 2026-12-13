import type { AppBindings } from '../types';

export const DEFAULT_OTAKUDESU_URL = 'https://otakudesu.blog';

export function getOtakudesuBaseUrl(env?: AppBindings): string {
  const configured = (env?.OTAKUDESU_BASE_URL || DEFAULT_OTAKUDESU_URL).trim();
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

  if (!env?.ALLOWED_ORIGINS) {
    return defaults;
  }

  const extra = env.ALLOWED_ORIGINS.split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return Array.from(new Set([...defaults, ...extra]));
}

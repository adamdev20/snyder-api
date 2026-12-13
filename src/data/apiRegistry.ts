import type { ApiCategory, ApiEndpoint, ApiProvider } from '../types/api';

export const API_ORIGIN = 'https://api.adamsnyder.my.id';
export const API_VERSION = 'v1';

/**
 * Daftar kategori & endpoint masih kosong (mulai dari 0).
 * Tambahkan kategori baru ke dalam array `API_CATEGORIES` di bawah ini:
 *
 * Contoh struktur:
 * {
 *   id: 'tools',
 *   slug: 'tools',
 *   label: 'Tools API',
 *   shortLabel: 'Tools',
 *   description: 'Kumpulan endpoint utilitas publik.',
 *   iconName: 'wrench',
 *   apiPrefix: '/v1',
 *   providers: [],
 *   endpoints: [
 *     {
 *       id: 'ping',
 *       title: 'Ping Server',
 *       method: 'GET',
 *       path: '/ping',
 *       description: 'Mengecek status server API.',
 *       params: [],
 *       example: '/v1/ping',
 *     },
 *   ],
 * }
 */
export const API_CATEGORIES: ApiCategory[] = [];

export function getCategoryBySlug(slug?: string): ApiCategory | undefined {
  if (!slug) return undefined;
  return API_CATEGORIES.find((cat) => cat.slug.toLowerCase() === slug.toLowerCase());
}

export function getVisibleEndpoints(category: ApiCategory, providerId?: string): ApiEndpoint[] {
  if (!providerId || category.providers.length === 0) {
    return category.endpoints;
  }
  return category.endpoints.filter(
    (ep) => !ep.only || ep.only.length === 0 || ep.only.includes(providerId)
  );
}

export function resolveEndpointDisplayPath(
  category: ApiCategory,
  endpoint: ApiEndpoint,
  provider?: ApiProvider
): string {
  if (category.apiPrefix && provider) {
    return `${category.apiPrefix}${provider.pathPrefix}${endpoint.path}`;
  }
  if (category.apiPrefix) {
    return `${category.apiPrefix}${endpoint.path}`;
  }
  return endpoint.path;
}

export function resolveEndpointExamplePath(
  category: ApiCategory,
  endpoint: ApiEndpoint,
  provider?: ApiProvider
): string {
  if (provider && endpoint.examples && endpoint.examples[provider.id]) {
    return endpoint.examples[provider.id];
  }
  if (endpoint.example) {
    return endpoint.example;
  }
  return resolveEndpointDisplayPath(category, endpoint, provider);
}

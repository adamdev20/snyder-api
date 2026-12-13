import type { ApiCategory, ApiEndpoint, ApiProvider } from '../types/api';

export const API_ORIGIN = 'https://api.adamsnyder.my.id';
export const API_VERSION = 'v1';

export const API_CATEGORIES: ApiCategory[] = [
  {
    id: 'stream',
    slug: 'stream',
    label: 'Stream API',
    shortLabel: 'Stream',
    description:
      'Katalog anime & donghua, jadwal rilis, detail episode, pencarian judul, hingga ekstraksi URL streaming server.',
    iconName: 'clapperboard',
    apiPrefix: '/v1',
    providers: [
      {
        id: 'anime',
        label: 'Anime',
        engine: 'Otakudesu',
        pathPrefix: '/anime',
        upstreamUrl: 'https://otakudesu.blog',
        note: 'Mendukung seluruh endpoint katalog, genre, rank, batch, dan streaming.',
      },
      {
        id: 'donghua',
        label: 'Donghua',
        engine: 'Sanka',
        pathPrefix: '/donghua',
        upstreamUrl: 'https://www.sankavollerei.web.id/anime',
        note: 'Gunakan /resolve/:slug jika kartu beranda mengarah ke slug episode.',
      },
    ],
    endpoints: [
      {
        id: 'stream-resolve',
        title: 'Resolve Slug (Seri / Episode)',
        method: 'GET',
        path: '/resolve/:slug',
        description:
          'Memastikan slug seri yang benar. Kartu beranda Donghua sering mengarah ke episode; endpoint ini mengembalikan seriesSlug untuk dipakai di /detail/:slug.',
        params: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            type: 'string',
            description: 'Slug seri atau episode dari halaman home/search.',
            example: 'kashita-evo-barai-choushuu-sub-indo',
          },
        ],
        examples: {
          anime: '/v1/anime/resolve/kashita-evo-barai-choushuu-sub-indo',
          donghua: '/v1/donghua/resolve/wu-dong-qian-kun-season-7-episode-05-subtitle-indonesia',
        },
      },
      {
        id: 'stream-home',
        title: 'Halaman Home',
        method: 'GET',
        path: '/home',
        description:
          'Mendapatkan data daftar rilis terbaru (ongoing) dan tamat (completed) langsung dari halaman utama provider.',
        params: [],
        examples: {
          anime: '/v1/anime/home',
          donghua: '/v1/donghua/home',
        },
      },
      {
        id: 'stream-schedule',
        title: 'Jadwal Rilis',
        method: 'GET',
        path: '/schedule',
        description: 'Menampilkan jadwal rilis mingguan berdasarkan hari tayang.',
        params: [],
        examples: {
          anime: '/v1/anime/schedule',
          donghua: '/v1/donghua/schedule',
        },
      },
      {
        id: 'stream-ongoing',
        title: 'Daftar Ongoing',
        method: 'GET',
        path: '/ongoing',
        description: 'Menampilkan daftar seri yang sedang tayang (on-going) dengan dukungan pagination.',
        params: [
          {
            name: 'page',
            in: 'query',
            required: false,
            type: 'number',
            defaultValue: '1',
            description: 'Nomor halaman katalog (default: 1).',
            example: '1',
          },
        ],
        examples: {
          anime: '/v1/anime/ongoing?page=1',
          donghua: '/v1/donghua/ongoing?page=1',
        },
      },
      {
        id: 'stream-completed',
        title: 'Daftar Completed (Tamat)',
        method: 'GET',
        path: '/completed',
        description: 'Menampilkan daftar seri yang sudah tamat dengan dukungan pagination.',
        params: [
          {
            name: 'page',
            in: 'query',
            required: false,
            type: 'number',
            defaultValue: '1',
            description: 'Nomor halaman katalog (default: 1).',
            example: '1',
          },
        ],
        examples: {
          anime: '/v1/anime/completed?page=1',
          donghua: '/v1/donghua/completed?page=1',
        },
      },
      {
        id: 'stream-rank',
        title: 'Rank / Top Rating',
        method: 'GET',
        path: '/rank',
        only: ['anime'],
        description: 'Daftar anime dengan peringkat atau rating tertinggi.',
        params: [
          {
            name: 'page',
            in: 'query',
            required: false,
            type: 'number',
            defaultValue: '1',
            description: 'Nomor halaman peringkat (default: 1).',
            example: '1',
          },
        ],
        examples: {
          anime: '/v1/anime/rank?page=1',
        },
      },
      {
        id: 'stream-genre-list',
        title: 'Daftar Semua Genre',
        method: 'GET',
        path: '/genre',
        only: ['anime'],
        description: 'Mengambil seluruh daftar genre beserta slug masing-masing.',
        params: [],
        examples: {
          anime: '/v1/anime/genre',
        },
      },
      {
        id: 'stream-genre-detail',
        title: 'Daftar Berdasarkan Genre',
        method: 'GET',
        path: '/genre/:slug',
        only: ['anime'],
        description: 'Mengambil daftar anime yang termasuk dalam slug genre tertentu.',
        params: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            type: 'string',
            description: 'Slug genre (contoh: action, fantasy, romance).',
            example: 'action',
          },
          {
            name: 'page',
            in: 'query',
            required: false,
            type: 'number',
            defaultValue: '1',
            description: 'Nomor halaman hasil filter genre.',
            example: '1',
          },
        ],
        examples: {
          anime: '/v1/anime/genre/action?page=1',
        },
      },
      {
        id: 'stream-search',
        title: 'Pencarian Judul',
        method: 'GET',
        path: '/search',
        description: 'Mencari judul anime atau donghua berdasarkan kata kunci.',
        aliases: ['/search/:keyword'],
        params: [
          {
            name: 'q',
            in: 'query',
            required: true,
            type: 'string',
            description: 'Kata kunci judul yang ingin dicari.',
            example: 'naruto',
          },
        ],
        examples: {
          anime: '/v1/anime/search?q=naruto',
          donghua: '/v1/donghua/search?q=wu%20dong',
        },
      },
      {
        id: 'stream-detail',
        title: 'Detail Lengkap Seri',
        method: 'GET',
        path: '/detail/:slug',
        description:
          'Mengambil metadata lengkap seri (sinopsis, skor, studio, genre, poster, dan daftar seluruh episode).',
        params: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            type: 'string',
            description: 'Slug seri utama (bukan slug episode).',
            example: 'naruto-sub-indo',
          },
        ],
        examples: {
          anime: '/v1/anime/detail/naruto-sub-indo',
          donghua: '/v1/donghua/detail/wu-dong-qian-kun-season-7',
        },
      },
      {
        id: 'stream-episode',
        title: 'Detail Episode & Mirror Server',
        method: 'GET',
        path: '/episode/:slug',
        description:
          'Mengambil daftar kualitas video (360p, 480p, 720p, 1080p) beserta token serverId dan link download episode.',
        params: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            type: 'string',
            description: 'Slug episode spesifik.',
            example: 'naruto-episode-1-sub-indo',
          },
        ],
        examples: {
          anime: '/v1/anime/episode/naruto-episode-1-sub-indo',
          donghua: '/v1/donghua/episode/wu-dong-qian-kun-season-7-episode-05-subtitle-indonesia',
        },
      },
      {
        id: 'stream-server',
        title: 'Ambil URL Stream Server',
        method: 'GET',
        path: '/server/:serverId',
        description:
          'Menukarkan token opaque serverId dari endpoint /episode/:slug menjadi URL embed/iframe video player aktif.',
        params: [
          {
            name: 'serverId',
            in: 'path',
            required: true,
            type: 'string',
            description: 'Token serverId hasil respons endpoint /episode/:slug.',
            example: 'eyJpZCI6MTg3MjI2LCJpIjowLCJxIjoiNzIwcCJ9',
          },
        ],
        examples: {
          anime: '/v1/anime/server/eyJpZCI6MTg3MjI2LCJpIjowLCJxIjoiNzIwcCJ9',
          donghua: '/v1/donghua/server/eyJpZCI6MTg3MjI2LCJpIjowLCJxIjoiNzIwcCJ9',
        },
      },
      {
        id: 'stream-batch',
        title: 'Download Batch',
        method: 'GET',
        path: '/batch/:slug',
        only: ['anime'],
        description: 'Mengambil tautan unduhan paket lengkap (batch) untuk seri yang sudah tamat.',
        params: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            type: 'string',
            description: 'Slug batch atau slug seri anime.',
            example: 'naruto-batch-sub-indo',
          },
        ],
        examples: {
          anime: '/v1/anime/batch/naruto-batch-sub-indo',
        },
      },
      {
        id: 'stream-unlimited',
        title: 'Daftar A–Z Unlimited',
        method: 'GET',
        path: '/unlimited',
        only: ['anime'],
        description: 'Indeks seluruh judul anime yang tersedia dikelompokkan secara alfabetis (A–Z).',
        params: [],
        examples: {
          anime: '/v1/anime/unlimited',
        },
      },
    ],
  },
  {
    id: 'tools',
    slug: 'tools',
    label: 'Tools & Utilitas',
    shortLabel: 'Tools',
    description:
      'Endpoint utilitas lintas-provider: pencarian global, proxy gambar anti-hotlink, poster fallback, dan health check.',
    iconName: 'wrench',
    apiPrefix: '',
    providers: [],
    endpoints: [
      {
        id: 'tools-v1-info',
        title: 'Info API & Pengelompokan',
        method: 'GET',
        path: '/v1',
        description: 'Mengembalikan metadata versi API, daftar grup modul, serta daftar provider yang aktif.',
        params: [],
        example: '/v1',
      },
      {
        id: 'tools-global-search',
        title: 'Cari Anime & Donghua Sekaligus',
        method: 'GET',
        path: '/v1/search',
        description:
          'Melakukan pencarian paralel ke provider Anime dan Donghua sekaligus dalam satu kali request.',
        params: [
          {
            name: 'q',
            in: 'query',
            required: true,
            type: 'string',
            description: 'Kata kunci pencarian (wajib, tidak boleh kosong).',
            example: 'naruto',
          },
        ],
        example: '/v1/search?q=naruto',
      },
      {
        id: 'tools-img-proxy',
        title: 'Proxy Gambar (Anti-Hotlink)',
        method: 'GET',
        path: '/v1/img',
        responseType: 'image',
        description:
          'Meneruskan gambar poster/thumbnail dari upstream dengan header Referer yang sesuai agar tidak diblokir hotlink oleh browser. Mengembalikan file gambar biner.',
        params: [
          {
            name: 'url',
            in: 'query',
            required: true,
            type: 'string',
            description: 'URL gambar http(s) absolut dari host yang diizinkan.',
            example:
              'https://anichin.moe/wp-content/uploads/2026/11/Wu-Dong-Qian-Kun-Season-7-Subtitle-Indonesia.webp',
          },
        ],
        example:
          '/v1/img?url=https%3A%2F%2Fanichin.moe%2Fwp-content%2Fuploads%2F2026%2F11%2FWu-Dong-Qian-Kun-Season-7-Subtitle-Indonesia.webp',
      },
      {
        id: 'tools-poster',
        title: 'Poster Pengganti (Fallback Resolver)',
        method: 'GET',
        path: '/v1/poster',
        description:
          'Mencari URL gambar poster alternatif berdasarkan judul apabila thumbnail bawaan rusak atau gagal dimuat.',
        aliases: ['cn=1'],
        params: [
          {
            name: 'title',
            in: 'query',
            required: true,
            type: 'string',
            description: 'Judul seri minimal 2 karakter.',
            example: 'Wu Dong Qian Kun',
          },
          {
            name: 'category',
            in: 'query',
            required: false,
            type: 'anime | donghua',
            description: 'Filter sumber pencarian poster (opsional).',
            example: 'donghua',
          },
        ],
        example: '/v1/poster?title=Wu%20Dong%20Qian%20Kun&category=donghua',
      },
      {
        id: 'tools-health',
        title: 'Health Check Server',
        method: 'GET',
        path: '/health',
        description: 'Mengecek status operasional Cloudflare Worker dan waktu respons server edge.',
        params: [],
        example: '/health',
      },
    ],
  },
];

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

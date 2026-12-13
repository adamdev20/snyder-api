import type { ApiCategory, ApiEndpoint, ApiProvider } from '../types/api';

export const API_ORIGIN = 'https://api.adamsnyder.my.id';
export const API_VERSION = 'v1';

export const API_CATEGORIES: ApiCategory[] = [
  {
    id: 'stream',
    slug: 'stream',
    label: 'Anime Stream API',
    shortLabel: 'Stream',
    description:
      'REST API modular Samehadaku untuk katalog anime, jadwal rilis, detail seri, mirror episode, dan ekstraksi URL stream player.',
    iconName: 'clapperboard',
    apiPrefix: '/v1',
    providers: [
      {
        id: 'anime',
        label: 'Anime',
        engine: 'Samehadaku',
        pathPrefix: '/anime',
        upstreamUrl: 'https://v2.samehadaku.how',
        note: 'Domain upstream dikendalikan dari environment variable SAMEHADAKU_BASE_URL di Cloudflare Workers.',
      },
    ],
    endpoints: [
      {
        id: 'anime-resolve',
        title: 'Resolve Slug (Seri / Episode)',
        method: 'GET',
        path: '/resolve/:slug',
        description:
          'Memastikan slug seri utama dari slug episode atau slug seri sebelum memanggil /detail/:slug.',
        params: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            type: 'string',
            description: 'Slug seri atau slug episode.',
            example: 'yowaki-max',
          },
        ],
        examples: {
          anime: '/v1/anime/resolve/yowaki-max',
        },
      },
      {
        id: 'anime-home',
        title: 'Halaman Home (Ongoing & Completed)',
        method: 'GET',
        path: '/home',
        description:
          'Mengambil daftar anime ongoing terbaru dan completed langsung dari halaman utama Samehadaku.',
        params: [],
        examples: {
          anime: '/v1/anime/home',
        },
      },
      {
        id: 'anime-schedule',
        title: 'Jadwal Rilis Mingguan',
        method: 'GET',
        path: '/schedule',
        description: 'Menampilkan jadwal rilis anime dikelompokkan berdasarkan hari tayang.',
        params: [],
        examples: {
          anime: '/v1/anime/schedule',
        },
      },
      {
        id: 'anime-ongoing',
        title: 'Daftar Ongoing',
        method: 'GET',
        path: '/ongoing',
        description: 'Daftar anime yang sedang tayang lengkap dengan metadata pagination.',
        params: [
          {
            name: 'page',
            in: 'query',
            required: false,
            type: 'number',
            defaultValue: '1',
            description: 'Nomor halaman (default: 1).',
            example: '1',
          },
        ],
        examples: {
          anime: '/v1/anime/ongoing?page=1',
        },
      },
      {
        id: 'anime-completed',
        title: 'Daftar Completed (Tamat)',
        method: 'GET',
        path: '/completed',
        description: 'Daftar anime yang sudah tamat lengkap dengan metadata pagination.',
        params: [
          {
            name: 'page',
            in: 'query',
            required: false,
            type: 'number',
            defaultValue: '1',
            description: 'Nomor halaman (default: 1).',
            example: '1',
          },
        ],
        examples: {
          anime: '/v1/anime/completed?page=1',
        },
      },
      {
        id: 'anime-rank',
        title: 'Rank / Top Rating',
        method: 'GET',
        path: '/rank',
        description: 'Daftar anime dengan peringkat rating tertinggi.',
        params: [
          {
            name: 'page',
            in: 'query',
            required: false,
            type: 'number',
            defaultValue: '1',
            description: 'Nomor halaman (default: 1).',
            example: '1',
          },
        ],
        examples: {
          anime: '/v1/anime/rank?page=1',
        },
      },
      {
        id: 'anime-genre',
        title: 'Daftar Semua Genre',
        method: 'GET',
        path: '/genre',
        description: 'Mengambil daftar seluruh genre beserta slug masing-masing.',
        params: [],
        examples: {
          anime: '/v1/anime/genre',
        },
      },
      {
        id: 'anime-genre-slug',
        title: 'Daftar Berdasarkan Genre',
        method: 'GET',
        path: '/genre/:slug',
        description: 'Mengambil daftar anime berdasarkan slug genre tertentu.',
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
            description: 'Nomor halaman hasil genre.',
            example: '1',
          },
        ],
        examples: {
          anime: '/v1/anime/genre/action?page=1',
        },
      },
      {
        id: 'anime-search',
        title: 'Pencarian Anime',
        method: 'GET',
        path: '/search',
        aliases: ['/v1/anime/search/:keyword'],
        description: 'Mencari judul anime di Samehadaku berdasarkan kata kunci.',
        params: [
          {
            name: 'q',
            in: 'query',
            required: true,
            type: 'string',
            description: 'Kata kunci judul anime.',
            example: 'naruto',
          },
        ],
        examples: {
          anime: '/v1/anime/search?q=naruto',
        },
      },
      {
        id: 'anime-detail',
        title: 'Detail Lengkap Seri',
        method: 'GET',
        path: '/detail/:slug',
        description:
          'Mengambil metadata lengkap seri (sinopsis, skor, studio, genre, poster, dan daftar episode).',
        params: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            type: 'string',
            description: 'Slug seri utama anime.',
            example: 'yowaki-max',
          },
        ],
        examples: {
          anime: '/v1/anime/detail/yowaki-max',
        },
      },
      {
        id: 'anime-episode',
        title: 'Detail Episode & Mirror Server',
        method: 'GET',
        path: '/episode/:slug',
        description:
          'Mengambil metadata episode, daftar server (serverId untuk /server/:serverId), iframe default bila tersedia, serta link download.',
        params: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            type: 'string',
            description: 'Slug episode spesifik.',
            example: 'yowaki-max-episode-10',
          },
        ],
        examples: {
          anime: '/v1/anime/episode/yowaki-max-episode-10',
        },
      },
      {
        id: 'anime-server',
        title: 'Ambil URL Stream Server',
        method: 'GET',
        path: '/server/:serverId',
        description:
          'Menyelesaikan token serverId dari /episode/:slug menjadi URL iframe player asli melalui AJAX Samehadaku. Gagal dengan error eksplisit (INVALID_SERVER_ID, SERVER_UNRESOLVED, UNSUPPORTED_SERVER, UNSAFE_URL, UPSTREAM_*) bila server tidak dapat diselesaikan.',
        params: [
          {
            name: 'serverId',
            in: 'path',
            required: true,
            type: 'string',
            description: 'Token Base64URL dari field mirrorList[].serverId pada respons /episode/:slug. Salin nilai nyata dari sana; tidak ada contoh statis.',
            example: '',
          },
        ],
        examples: {
          anime: '/v1/anime/server/{serverId-dari-/episode}',
        },
      },
      {
        id: 'anime-batch',
        title: 'Download Batch',
        method: 'GET',
        path: '/batch/:slug',
        description: 'Mengambil tautan unduhan paket lengkap (batch) untuk seri tamat.',
        params: [
          {
            name: 'slug',
            in: 'path',
            required: true,
            type: 'string',
            description: 'Slug batch anime.',
            example: 'yowaki-max-batch',
          },
        ],
        examples: {
          anime: '/v1/anime/batch/yowaki-max-batch',
        },
      },
      {
        id: 'anime-unlimited',
        title: 'Daftar A–Z Unlimited',
        method: 'GET',
        path: '/unlimited',
        description: 'Indeks seluruh judul anime yang tersedia dikelompokkan berdasarkan abjad.',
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
      'Endpoint utilitas pendukung stream.adamsnyder.my.id: info API, pencarian global, proxy gambar anti-hotlink, poster fallback, dan health check.',
    iconName: 'wrench',
    apiPrefix: '',
    providers: [],
    endpoints: [
      {
        id: 'tools-info',
        title: 'Info API & Domain Upstream Aktif',
        method: 'GET',
        path: '/v1',
        description: 'Menampilkan versi API serta domain upstream Samehadaku yang sedang aktif.',
        params: [],
        example: '/v1',
      },
      {
        id: 'tools-search',
        title: 'Global Search',
        method: 'GET',
        path: '/v1/search',
        description: 'Pencarian judul anime lintas modul.',
        params: [
          {
            name: 'q',
            in: 'query',
            required: true,
            type: 'string',
            description: 'Kata kunci pencarian.',
            example: 'naruto',
          },
        ],
        example: '/v1/search?q=naruto',
      },
      {
        id: 'tools-img',
        title: 'Proxy Gambar (Anti-Hotlink)',
        method: 'GET',
        path: '/v1/img',
        responseType: 'image',
        description:
          'Meneruskan gambar poster dengan Referer domain Samehadaku aktif agar tidak diblokir hotlink di browser.',
        params: [
          {
            name: 'url',
            in: 'query',
            required: true,
            type: 'string',
            description: 'URL gambar absolut http(s).',
            example: 'https://v2.samehadaku.how/',
          },
        ],
        example:
          '/v1/img?url=https%3A%2F%2Fv2.samehadaku.how%2F',
      },
      {
        id: 'tools-poster',
        title: 'Poster Pengganti (Fallback Resolver)',
        method: 'GET',
        path: '/v1/poster',
        description: 'Mencari poster alternatif berdasarkan judul seri.',
        params: [
          {
            name: 'title',
            in: 'query',
            required: true,
            type: 'string',
            description: 'Judul seri minimal 2 karakter.',
            example: 'Naruto',
          },
        ],
        example: '/v1/poster?title=Naruto',
      },
      {
        id: 'tools-health',
        title: 'Health Check Server',
        method: 'GET',
        path: '/health',
        description: 'Mengecek status operasional Worker dan domain upstream aktif.',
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

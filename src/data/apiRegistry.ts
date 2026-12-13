import type { ApiCategory, ApiEndpoint } from '../types/api';

export const API_ORIGIN = 'https://api.adamsnyder.my.id';
export const API_VERSION = 'v1';

const ep = (id: string, title: string, path: string, description: string, params: ApiEndpoint['params'] = []): ApiEndpoint => ({
  id, title, method: 'GET', path, description, params, example: `/v1${path}`,
});

const providers = [
  {
    id: 'otakudesu', slug: 'otakudesu', label: 'Otakudesu', upstream: 'https://otakudesu.blog',
    description: 'Katalog anime Otakudesu: jadwal, genre, ongoing, completed, pencarian, detail anime, episode, batch, dan server.',
    endpoints: [
      ep('home','Home','/otakudesu/home','Anime ongoing dan completed dari halaman utama.'),
      ep('schedule','Jadwal Rilis','/otakudesu/schedule','Jadwal anime berdasarkan hari tayang.'),
      ep('anime','Daftar Anime A–Z','/otakudesu/anime','Indeks semua anime.'),
      ep('genre','Daftar Genre','/otakudesu/genre','Daftar seluruh genre.'),
      ep('ongoing','Ongoing','/otakudesu/ongoing','Anime yang sedang tayang.',[{name:'page',in:'query',required:false,type:'number',defaultValue:'1',description:'Nomor halaman.',example:'1'}]),
      ep('completed','Completed','/otakudesu/completed','Anime yang sudah tamat.',[{name:'page',in:'query',required:false,type:'number',defaultValue:'1',description:'Nomor halaman.',example:'1'}]),
      ep('search','Search','/otakudesu/search?q=naruto','Cari anime berdasarkan kata kunci.',[{name:'q',in:'query',required:true,type:'string',description:'Kata kunci.',example:'naruto'}]),
      ep('genre-id','Anime per Genre','/otakudesu/genre/action','Daftar anime berdasarkan genre.',[{name:'genreId',in:'path',required:true,type:'string',description:'ID/slug genre.',example:'action'}]),
      ep('batch','Detail Batch','/otakudesu/batch/:batchId','Detail batch anime.'),
      ep('detail','Detail Anime','/otakudesu/anime/:animeId','Metadata dan daftar episode anime.'),
      ep('episode','Detail Episode','/otakudesu/episode/:episodeId','Metadata episode dan server.'),
      ep('server','Resolusi Server','/otakudesu/server/:serverId','Ambil detail URL server dari ID episode.')
    ]
  },
  {
    id:'kuramanime', slug:'kuramanime', label:'Kuramanime', upstream:'https://kuramanime.ing',
    description:'Home, katalog dengan filter, jadwal, properti genre/studio/season/type, dan detail anime.',
    endpoints:[
      ep('home','Home','/kuramanime/home','Data halaman utama.'),
      ep('anime','Katalog Anime','/kuramanime/anime','Katalog dengan filter status, pencarian, urutan, dan halaman.'),
      ep('schedule','Jadwal','/kuramanime/schedule','Jadwal anime berdasarkan hari.'),
      ep('properties','Daftar Properti','/kuramanime/properties/:propertyType','Daftar genre, season, studio, type, quality, source, atau country.'),
      ep('property-anime','Anime per Properti','/kuramanime/properties/:propertyType/:propertyId','Katalog berdasarkan properti.'),
      ep('detail','Detail Anime','/kuramanime/anime/:animeId/:animeSlug','Detail anime.'),
      ep('batch','Detail Batch','/kuramanime/batch/:animeId/:animeSlug/:batchId','Memerlukan token dinamis upstream; sementara HTTP 501.'),
      ep('episode','Detail Episode','/kuramanime/episode/:animeId/:animeSlug/:episodeId','Memerlukan token dinamis upstream; sementara HTTP 501.')
    ]
  },
  {
    id:'oploverz', slug:'oploverz', label:'Oploverz', upstream:'https://oploverz.am',
    description:'Home, jadwal, direktori anime, pencarian, detail anime, dan episode.',
    endpoints:[
      ep('home','Home','/oploverz/home','Anime populer dan rilisan terbaru.'),
      ep('schedule','Jadwal','/oploverz/schedule','Jadwal rilis anime.'),
      ep('anime','Direktori Anime','/oploverz/anime','Indeks anime A–Z.'),
      ep('search','Search','/oploverz/search?q=naruto','Cari anime berdasarkan kata kunci.'),
      ep('detail','Detail Anime','/oploverz/anime/:animeId','Metadata seri dan daftar episode.'),
      ep('episode','Detail Episode','/oploverz/episode/:episodeId','Metadata episode, player, dan unduhan.')
    ]
  }
];

export const API_CATEGORIES: ApiCategory[] = providers.map((p): ApiCategory => ({
  id:p.id, slug:p.slug, label:p.label, shortLabel:p.label, description:p.description,
  iconName:'clapperboard' as const, apiPrefix:'/v1',
  providers:[{id:p.id,label:p.label,engine:p.label,pathPrefix:'',upstreamUrl:p.upstream,note:'Parser dan scraper diadaptasi dari Wajik Anime API untuk Cloudflare Pages Functions.'}],
  endpoints:p.endpoints
})).concat([
  {
    id:'tools', slug:'tools', label:'Tools & Utilitas', shortLabel:'Tools',
    description:'Informasi layanan dan pemeriksaan status API.',
    iconName:'terminal' as const, apiPrefix:'', providers:[],
    endpoints:[
      {...ep('tools-info','Info API','/v1','Informasi API dan provider.'), example:'/v1'},
      ep('tools-health','Health Check','/health','Status layanan API.')
    ]
  }
]);
export function getCategoryBySlug(slug?: string): ApiCategory | undefined {
  if (!slug) return undefined;
  return API_CATEGORIES.find((cat) => cat.slug.toLowerCase() === slug.toLowerCase());
}
export function getVisibleEndpoints(category: ApiCategory, providerId?: string): ApiEndpoint[] {
  if (!providerId || category.providers.length === 0) return category.endpoints;
  return category.endpoints.filter((endpoint) => !endpoint.only || endpoint.only.length === 0 || endpoint.only.includes(providerId));
}
export function resolveEndpointDisplayPath(category: ApiCategory, endpoint: ApiEndpoint, provider?: {pathPrefix:string}): string {
  if (category.apiPrefix && provider) return `${category.apiPrefix}${provider.pathPrefix}${endpoint.path}`;
  return category.apiPrefix ? `${category.apiPrefix}${endpoint.path}` : endpoint.path;
}
export function resolveEndpointExamplePath(category: ApiCategory, endpoint: ApiEndpoint, provider?: {id:string}): string {
  if (provider && endpoint.examples?.[provider.id]) return endpoint.examples[provider.id];
  if (endpoint.example) return endpoint.example;
  return resolveEndpointDisplayPath(category, endpoint, provider as {pathPrefix:string}|undefined);
}

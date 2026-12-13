import type { AnimeCard, AnimeDetail, EpisodeDetail, GenreItem, PaginatedAnimeResult } from '../../types';

type Obj = Record<string, any>;
const isObj = (v: unknown): v is Obj => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const str = (...values: unknown[]): string => {
  for (const v of values) if ((typeof v === 'string' && v.trim()) || typeof v === 'number') return String(v).trim();
  return '';
};
const unwrap = (v: any): any => {
  let x = v;
  for (let i = 0; i < 3; i++) {
    if (isObj(x) && x.data !== undefined) x = x.data;
    else if (isObj(x) && x.result !== undefined) x = x.result;
    else break;
  }
  return x;
};
const lastPart = (v: string): string => {
  try { return new URL(v).pathname.split('/').filter(Boolean).pop() || ''; }
  catch { return v.split('/').filter(Boolean).pop() || ''; }
};
const imageUrl = (v: any): string => {
  if (typeof v === 'string') return v.startsWith('//') ? `https:${v}` : v.replace(/^http:\/\//i, 'https://');
  if (isObj(v)) return imageUrl(v.url || v.src || v.large || v.original || '');
  return '';
};
function arrayOf(data: any, keys: string[]): any[] {
  if (Array.isArray(data)) return data;
  if (!isObj(data)) return [];
  for (const key of keys) if (Array.isArray(data[key])) return data[key];
  for (const value of Object.values(data)) if (Array.isArray(value) && value.some(isObj)) return value;
  return [];
}
function card(raw: Obj): AnimeCard {
  const href = str(raw.url, raw.href, raw.link, raw.detail_url);
  const slug = str(raw.slug, raw.animeId, raw.anime_id, raw.id, raw.animeSlug, href && lastPart(href));
  const poster = imageUrl(raw.poster || raw.thumb || raw.thumbnail || raw.image || raw.img || raw.cover || raw.poster_url);
  const ep = str(raw.episode, raw.episodes, raw.current_episode, raw.latest_episode);
  const date = str(raw.latestReleaseDate, raw.latest_release_date, raw.release_date, raw.date, raw.updated_at);
  return {
    title: str(raw.title, raw.name, raw.judul) || slug || 'Untitled', slug, animeId: slug,
    poster, thumb: poster, episode: ep || undefined, episodes: ep || undefined, current_episode: ep || undefined,
    latestReleaseDate: date || undefined, newestReleaseDate: date || undefined,
    releaseDay: str(raw.releaseDay, raw.release_day) || undefined,
    score: str(raw.score, raw.rating) || undefined, rating: str(raw.rating, raw.score) || undefined,
    status: str(raw.status) || undefined, url: href || slug,
  };
}
function cards(data: any): AnimeCard[] {
  return arrayOf(data, ['anime', 'animes', 'items', 'results', 'list', 'animeList', 'popular', 'ongoing', 'completed'])
    .filter(isObj).map(card).filter((v) => Boolean(v.slug));
}
function genres(data: any): GenreItem[] {
  return arrayOf(data, ['genres', 'items', 'results', 'list']).filter(isObj).map((g) => {
    const name = str(g.name, g.title, g.genre, g.label);
    const slug = str(g.slug, g.genreId, g.id, g.href && lastPart(g.href));
    return { name, title: name, slug, genreId: slug };
  }).filter((g) => g.name && g.slug);
}
function episodeSummary(raw: Obj) {
  const href = str(raw.url, raw.href, raw.link);
  const slug = str(raw.slug, raw.episodeId, raw.episode_id, raw.id, href && lastPart(href));
  return { title: str(raw.title, raw.name, raw.episode_title) || slug, episode: str(raw.episode, raw.number, raw.episode_number), slug, episodeId: slug, date: str(raw.date, raw.release_date, raw.updated_at) };
}
function detail(data: any, slug: string): AnimeDetail {
  const d: Obj = isObj(data) ? data : {};
  const gs = arrayOf(d, ['genres', 'genre']).filter(isObj).map((g) => {
    const name = str(g.name, g.title, g.label); const id = str(g.slug, g.genreId, g.id, name.toLowerCase().replace(/\s+/g, '-'));
    return { name, title: name, slug: id, genreId: id };
  }).filter((g) => g.name);
  const eps = arrayOf(d, ['episodeList', 'episodes', 'episode_list', 'episode']).filter(isObj).map(episodeSummary);
  const poster = imageUrl(d.poster || d.thumb || d.thumbnail || d.image || d.cover || d.poster_url);
  const score = str(d.score, d.rating, d.rate); const studio = str(d.studios, d.studio, d.production);
  return {
    title: str(d.title, d.name, d.judul) || slug, japanese: str(d.japanese, d.japanese_title, d.alternative_title), slug, animeId: slug,
    poster, thumb: poster, score, rating: score, producer: str(d.producer, d.producers), type: str(d.type, d.format), status: str(d.status),
    totalEpisode: str(d.totalEpisode, d.total_episodes, d.episodes_count), episodes: str(d.totalEpisode, d.total_episodes, d.episodes_count),
    duration: str(d.duration), releaseDate: str(d.releaseDate, d.release_date, d.aired), aired: str(d.aired, d.releaseDate, d.release_date),
    studio, studios: studio, synopsis: str(d.synopsis, d.description, d.desc), genres: gs, episodeList: eps,
    batch: isObj(d.batch) ? { title: str(d.batch.title, d.batch.name), slug: str(d.batch.slug, d.batch.id) } : null,
    recommendations: cards(d.recommendations || d.related || []),
  };
}
function serverItem(s: Obj, index: number) {
  const url = str(s.url, s.embedUrl, s.embed_url, s.src, s.iframe, s.link);
  return { title: str(s.title, s.name, s.server, s.provider) || `Server ${index + 1}`, serverId: str(s.serverId, s.server_id, s.id, s.slug, s.token, url), ...(url.startsWith('http') ? { directUrl: url } : {}) };
}
function qualities(d: Obj): Array<{ title: string; serverList: ReturnType<typeof serverItem>[] }> {
  const raw = d.server?.qualities || d.server?.servers || d.qualities || d.mirrors || d.servers || d.streaming || d.streams || d.mirror || [];
  if (Array.isArray(raw)) return raw.filter(isObj).map((entry: any, i: number) => {
    const list = Array.isArray(entry.serverList) ? entry.serverList : Array.isArray(entry.servers) ? entry.servers : Array.isArray(entry.mirrors) ? entry.mirrors : null;
    return { title: str(entry.title, entry.quality, entry.resolution) || `Quality ${i + 1}`, serverList: (list || [entry]).filter(isObj).map(serverItem).filter((s: any) => s.serverId) };
  }).filter((g: any) => g.serverList.length);
  if (isObj(raw)) return Object.entries(raw).map(([title, list]) => ({ title, serverList: (Array.isArray(list) ? list : []).filter(isObj).map(serverItem).filter((s) => s.serverId) })).filter((g) => g.serverList.length);
  return [];
}
function episode(data: any, slug: string): EpisodeDetail {
  const d: Obj = isObj(data) ? data : {}; const q = qualities(d);
  const stream = str(d.defaultStreamingUrl, d.defaultStreamUrl, d.streamUrl, d.embedUrl, d.url, d.iframe, d.server?.url, d.stream?.url, d.player?.url);
  const animeSlug = str(d.animeSlug, d.animeId, d.anime_id, d.seriesSlug, d.parentSlug);
  const nav = (v: any) => isObj(v) ? { title: str(v.title, v.name), slug: str(v.slug, v.episodeId, v.id), episodeId: str(v.episodeId, v.slug, v.id) } : null;
  const mirrorList = q.flatMap((g) => g.serverList.map((s) => ({ quality: g.title, provider: s.title, serverId: s.serverId })));
  const mirrors = q.map((g) => ({ quality: g.title, providers: g.serverList.map((s) => ({ provider: s.title, serverId: s.serverId })) }));
  const downloads = arrayOf(d, ['downloads', 'downloadLinks', 'download_links']).filter(isObj).map((x) => ({ quality: str(x.quality, x.resolution), size: str(x.size), links: arrayOf(x, ['links', 'servers']).filter(isObj).map((l) => ({ host: str(l.host, l.title, l.name), url: str(l.url, l.href) })) }));
  return { title: str(d.title, d.name, d.episode_title) || slug, slug, episodeId: slug, animeSlug, animeId: animeSlug, defaultStreamUrl: stream, defaultStreamingUrl: stream, streamUrl: stream, prevEpisode: nav(d.prevEpisode || d.prev_episode || d.previous), nextEpisode: nav(d.nextEpisode || d.next_episode || d.next), mirrors, mirrorList, qualities: q, downloads };
}

export class SamehadakuService {
  constructor(private readonly apiBaseUrl: string) {}
  private async request(path: string, params?: Record<string, string | number>): Promise<any> {
    const url = new URL(`${this.apiBaseUrl}/${path.replace(/^\/+/, '')}`);
    for (const [key, value] of Object.entries(params || {})) url.searchParams.set(key, String(value));
    const res = await fetch(url.toString(), { headers: { Accept: 'application/json', 'User-Agent': 'SnyderAPI/2.0' }, redirect: 'follow' });
    const body = await res.text();
    if (!res.ok) throw new Error(`Samehadaku upstream HTTP ${res.status} pada ${url.pathname}`);
    let json: any; try { json = JSON.parse(body); } catch { throw new Error(`Respons Samehadaku bukan JSON pada ${url.pathname}`); }
    if (json?.statusCode >= 400 || json?.status === 'error' || json?.success === false) throw new Error(str(json.message, json.error) || 'Samehadaku upstream menolak permintaan');
    return unwrap(json);
  }
  async getHome() { const d = await this.request('home'); const x = isObj(d) ? d : {}; return { ongoing: cards(x.ongoing || x.ongoingAnime || x.ongoing_anime || x), completed: cards(x.completed || x.complete || x.completedAnime || []) }; }
  async getOngoing(page = 1) { return this.list('ongoing', page); }
  async getCompleted(page = 1) { return this.list('completed', page); }
  async getRank(page = 1) { return this.list('popular', page); }
  private async list(path: string, page = 1): Promise<PaginatedAnimeResult> {
    const d = await this.request(path, { page: Math.max(1, page) }); const items = cards(d); const p = isObj(d) && isObj(d.pagination) ? d.pagination : isObj(d) ? d : {};
    const currentPage = Number(p.currentPage || p.current_page || page) || page; const totalPages = Number(p.totalPages || p.total_pages || p.lastPage || p.last_page || currentPage) || currentPage;
    const hasNextPage = Boolean(p.hasNextPage ?? p.has_next_page ?? currentPage < totalPages); const hasPrevPage = Boolean(p.hasPrevPage ?? p.has_prev_page ?? currentPage > 1);
    return { items, animeList: items, pagination: { currentPage, totalPages, hasNextPage, hasPrevPage, nextPage: hasNextPage ? currentPage + 1 : null, prevPage: hasPrevPage ? currentPage - 1 : null } };
  }
  async getSchedule(): Promise<Array<{ day: string; animeList: AnimeCard[] }>> { const d = await this.request('schedule'); if (Array.isArray(d)) return d.filter(isObj).map((x) => ({ day: str(x.day, x.name), animeList: cards(x.animeList || x.anime || x.items || []) })); if (isObj(d)) return Object.entries(d).map(([day, items]) => ({ day, animeList: cards(items) })); return []; }
  async getGenres() { return genres(await this.request('genres')); }
  async getByGenre(slug: string, page = 1) { return this.list(`genres/${encodeURIComponent(slug)}`, page); }
  async search(keyword: string) { return cards(await this.request('search', { g: keyword.trim() })); }
  async getDetail(slug: string) { return detail(await this.request(`anime/${encodeURIComponent(slug)}`), slug); }
  async getEpisode(slug: string) { return episode(await this.request(`episode/${encodeURIComponent(slug)}`), slug); }
  async getBatch(slug: string) { return this.request(`batch/${encodeURIComponent(slug)}`); }
  async getUnlimited() { const d = await this.request('list'); if (!Array.isArray(d)) return []; if (d.some((x) => isObj(x) && Array.isArray(x.animeList || x.items))) return d.filter(isObj).map((x) => ({ letter: str(x.letter, x.name) || '#', animeList: cards(x.animeList || x.items).map((a) => ({ title: a.title, slug: a.slug, status: a.status || 'Unknown' })) })); return [{ letter: 'A-Z', animeList: cards(d).map((a) => ({ title: a.title, slug: a.slug, status: a.status || 'Unknown' })) }]; }
  async resolveSlug(slug: string) { if (/episode/i.test(slug)) { const ep = await this.getEpisode(slug); return { type: 'episode' as const, slug, seriesSlug: ep.animeSlug || slug.replace(/-episode-.+$/i, '') }; } return { type: 'series' as const, slug, seriesSlug: slug }; }
  async resolveServerUrl(serverId: string): Promise<string> { const d = await this.request(`server/${encodeURIComponent(serverId)}`); if (typeof d === 'string' && /^https?:\/\//i.test(d)) return d; if (isObj(d)) { const u = str(d.url, d.embedUrl, d.embed_url, d.streamUrl, d.stream_url, d.src, d.iframe, d.link, isObj(d.data) ? d.data.url : ''); if (/^https?:\/\//i.test(u)) return u; } throw new Error('URL embed tidak ditemukan pada respons Samehadaku server.'); }
}

import * as cheerio from 'cheerio';
import { SAMEHADAKU_PATHS, getAjaxActions, type AjaxActions } from '../../config/sources';
import { AppError } from '../../lib/errors';
import { buildUpstreamHeaders, fetchHtmlCached, safeFetch, throwForStatus } from '../../lib/http';
import { cleanText, extractSlug } from '../../lib/slug';
import { assertPublicHttpUrl } from '../../lib/urlSafety';
import type { AnimeCard, AnimeDetail, EpisodeDetail, GenreItem, PaginatedAnimeResult } from '../../types';
import { parseAnimeCards, parseAnimeDetail, parseBatchDetail, parseEpisodeDetail, parsePagination, parseSearchResults } from './parser';
import { episodePath, resolveServerUrl } from './resolver';
import { SLUG_RE } from './serverToken';

const MAX_POSTER_BYTES = 10 * 1024 * 1024;

/** Halaman katalog yang berhasil diunduh tetapi tanpa satu pun item berarti struktur upstream berubah, bukan "data kosong". */
function requireItems<T>(items: T[], what: string): T[] {
  if (!items.length) {
    throw new AppError('UPSTREAM_PARSE_ERROR', `Tidak ada ${what} yang dapat dibaca dari upstream; struktur halaman mungkin berubah`, 502);
  }
  return items;
}

export class SamehadakuService {
  constructor(private readonly baseUrl: string, private readonly actions: AjaxActions = getAjaxActions()) {}

  private async page(path: string, ttl = 300): Promise<string> {
    return fetchHtmlCached(new URL(path.replace(/^\//, ''), `${this.baseUrl}/`).toString(), this.baseUrl, ttl);
  }

  async getHome(): Promise<{ ongoing: AnimeCard[]; completed: AnimeCard[] }> {
    const html = await this.page('/', 180);
    const items = requireItems(parseAnimeCards(html, this.baseUrl), 'anime di halaman utama');
    return { ongoing: items, completed: [] };
  }

  async getOngoing(page = 1): Promise<PaginatedAnimeResult> {
    const safePage = Math.max(1, page);
    const paths = safePage === 1 ? ['/anime-terbaru/', '/'] : [`/anime-terbaru/page/${safePage}/`, `/page/${safePage}/`];
    let lastError: unknown = null;
    for (const path of paths) {
      try {
        const html = await this.page(path, 180);
        const items = parseAnimeCards(html, this.baseUrl);
        if (items.length) return { items, animeList: items, pagination: parsePagination(html, safePage) };
      } catch (err) {
        lastError = err; // coba path alternatif
      }
    }
    if (lastError) throw lastError;
    throw new AppError('UPSTREAM_PARSE_ERROR', 'Tidak ada anime ongoing yang dapat dibaca dari upstream; struktur halaman mungkin berubah', 502);
  }

  async getCompleted(page = 1): Promise<PaginatedAnimeResult> {
    const safePage = Math.max(1, page);
    const html = await this.page(safePage === 1 ? '/anime-tamat/' : `/anime-tamat/page/${safePage}/`, 300);
    const items = requireItems(parseAnimeCards(html, this.baseUrl), 'anime completed');
    return { items, animeList: items, pagination: parsePagination(html, safePage) };
  }

  async getRank(page = 1): Promise<PaginatedAnimeResult> {
    const safePage = Math.max(1, page);
    const html = await this.page(safePage === 1 ? '/top-anime/' : `/top-anime/page/${safePage}/`, 600);
    const items = requireItems(parseAnimeCards(html, this.baseUrl), 'anime rank');
    return { items, animeList: items, pagination: parsePagination(html, safePage) };
  }

  async getSchedule(): Promise<Array<{ day: string; animeList: AnimeCard[] }>> {
    const html = await this.page('/', 300);
    const $ = cheerio.load(html);
    const result: Array<{ day: string; animeList: AnimeCard[] }> = [];
    $('[class*="schedule"], [id*="schedule"]').each((_, el) => {
      const root = $(el); const day = cleanText(root.find('h2,h3,h4').first().text());
      const animeList: AnimeCard[] = [];
      root.find('a[href]').each((__, a) => {
        const href = $(a).attr('href') || ''; const slug = extractSlug(href, this.baseUrl); const title = cleanText($(a).text());
        if (!title || !slug || !href.includes('/anime/')) return;
        animeList.push({ title, slug, animeId: slug, poster: '', thumb: '', url: new URL(href, this.baseUrl).toString() });
      });
      if (day && animeList.length) result.push({ day, animeList });
    });
    return requireItems(result, 'jadwal rilis');
  }

  async getGenres(): Promise<GenreItem[]> {
    const html = await this.page('/', 1800); const $ = cheerio.load(html); const genres: GenreItem[] = [];
    $('a[href*="/genre/"]').each((_, el) => {
      const name = cleanText($(el).text()); const slug = extractSlug($(el).attr('href'), this.baseUrl);
      if (name && slug && !genres.some((g) => g.slug === slug)) genres.push({ name, title: name, slug, genreId: slug });
    });
    return requireItems(genres, 'genre');
  }

  async getByGenre(slug: string, page = 1): Promise<PaginatedAnimeResult> {
    const safePage = Math.max(1, page);
    const html = await this.page(`/genre/${encodeURIComponent(slug)}/${safePage > 1 ? `page/${safePage}/` : ''}`, 300);
    const items = requireItems(parseAnimeCards(html, this.baseUrl), 'anime untuk genre ini');
    return { items, animeList: items, pagination: parsePagination(html, safePage) };
  }

  async search(keyword: string): Promise<AnimeCard[]> {
    const query = keyword.trim(); if (!query) return [];
    const html = await this.page(`/?s=${encodeURIComponent(query)}`, 180);
    return parseSearchResults(html, this.baseUrl);
  }

  async getDetail(slug: string): Promise<AnimeDetail> {
    const html = await this.page(`/anime/${encodeURIComponent(slug)}/`, 300);
    return parseAnimeDetail(html, slug, this.baseUrl);
  }

  async getEpisode(slug: string): Promise<EpisodeDetail> {
    if (!SLUG_RE.test(slug)) throw new AppError('INVALID_SLUG', 'Slug episode tidak valid', 400);
    let notFound: AppError | null = null;
    for (const template of SAMEHADAKU_PATHS.episodeCandidates) {
      try {
        const html = await this.page(episodePath(slug, template), 90);
        return parseEpisodeDetail(html, slug, this.baseUrl);
      } catch (err) {
        if (err instanceof AppError && err.code === 'NOT_FOUND') { notFound = err; continue; }
        throw err;
      }
    }
    throw notFound ?? new AppError('NOT_FOUND', 'Episode tidak ditemukan di upstream', 404);
  }

  async getBatch(slug: string) {
    const html = await this.page(`/${encodeURIComponent(slug)}/`, 300);
    return parseBatchDetail(html, slug, this.baseUrl);
  }

  async getUnlimited(): Promise<Array<{ letter: string; animeList: Array<{ title: string; slug: string; status: string }> }>> {
    const html = await this.page('/anime/', 1800); const $ = cheerio.load(html);
    const entries: Array<{ title: string; slug: string; status: string }> = [];
    $('a[href*="/anime/"]').each((_, el) => {
      const title = cleanText($(el).text()); const slug = extractSlug($(el).attr('href'), this.baseUrl);
      if (title && slug && !entries.some((item) => item.slug === slug)) entries.push({ title, slug, status: '' });
    });
    return entries.length ? [{ letter: '#', animeList: entries }] : [];
  }

  async resolveSlug(slug: string): Promise<{ type: 'series' | 'episode'; slug: string; seriesSlug: string }> {
    if (/(?:episode|eps?)-?\d+/i.test(slug)) {
      const episode = await this.getEpisode(slug);
      return { type: 'episode', slug, seriesSlug: episode.animeSlug || slug.replace(/-episode-?\d+.*$/i, '') };
    }
    return { type: 'series', slug, seriesSlug: slug };
  }

  async resolveServerUrl(serverId: string): Promise<string> {
    return resolveServerUrl(serverId, this.baseUrl, this.actions);
  }

  /** Proxy gambar: hanya URL publik http/https, redirect divalidasi per hop, wajib image/*, ukuran dibatasi. */
  async fetchPoster(url: string): Promise<Response> {
    const response = await safeFetch(url, {
      headers: buildUpstreamHeaders(this.baseUrl, { Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8' }),
      validateTarget: assertPublicHttpUrl,
    });
    throwForStatus(response, url);
    const type = response.headers.get('Content-Type') || '';
    if (!type.toLowerCase().startsWith('image/')) {
      await response.body?.cancel();
      throw new AppError('UNSAFE_URL', 'URL tidak mengarah ke gambar', 422);
    }
    const length = Number(response.headers.get('Content-Length') || '0');
    if (length > MAX_POSTER_BYTES) {
      await response.body?.cancel();
      throw new AppError('UNSAFE_URL', 'Ukuran gambar melebihi batas 10 MB', 422);
    }
    return response;
  }
}

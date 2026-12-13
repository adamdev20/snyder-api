import * as cheerio from 'cheerio';
import { buildUpstreamHeaders, fetchHtmlCached } from '../../lib/http';
import { cleanText, extractSlug } from '../../lib/slug';
import type { AnimeCard, AnimeDetail, EpisodeDetail, GenreItem, PaginatedAnimeResult } from '../../types';
import { decodeServerId, parseAnimeCards, parseAnimeDetail, parseBatchDetail, parseEpisodeDetail, parsePagination, parseSearchResults } from './parser';

export class SamehadakuService {
  constructor(private readonly baseUrl: string) {}

  private async page(path: string, ttl = 300): Promise<string> {
    return fetchHtmlCached(new URL(path.replace(/^\//, ''), `${this.baseUrl}/`).toString(), this.baseUrl, ttl);
  }

  async getHome(): Promise<{ ongoing: AnimeCard[]; completed: AnimeCard[] }> {
    const html = await this.page('/', 180);
    const items = parseAnimeCards(html, this.baseUrl);
    return { ongoing: items, completed: [] };
  }

  async getOngoing(page = 1): Promise<PaginatedAnimeResult> {
    const safePage = Math.max(1, page);
    const paths = safePage === 1 ? ['/anime-terbaru/', '/'] : [`/anime-terbaru/page/${safePage}/`, `/page/${safePage}/`];
    let html = '';
    for (const path of paths) {
      try { html = await this.page(path, 180); if (parseAnimeCards(html, this.baseUrl).length) break; } catch { /* try fallback path */ }
    }
    const items = parseAnimeCards(html, this.baseUrl);
    return { items, animeList: items, pagination: parsePagination(html, safePage) };
  }

  async getCompleted(page = 1): Promise<PaginatedAnimeResult> {
    const safePage = Math.max(1, page);
    const html = await this.page(safePage === 1 ? '/anime-tamat/' : `/anime-tamat/page/${safePage}/`, 300);
    const items = parseAnimeCards(html, this.baseUrl);
    return { items, animeList: items, pagination: parsePagination(html, safePage) };
  }

  async getRank(page = 1): Promise<PaginatedAnimeResult> {
    const safePage = Math.max(1, page);
    const html = await this.page(safePage === 1 ? '/top-anime/' : `/top-anime/page/${safePage}/`, 600);
    const items = parseAnimeCards(html, this.baseUrl);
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
    return result;
  }

  async getGenres(): Promise<GenreItem[]> {
    const html = await this.page('/', 1800); const $ = cheerio.load(html); const genres: GenreItem[] = [];
    $('a[href*="/genre/"]').each((_, el) => {
      const name = cleanText($(el).text()); const slug = extractSlug($(el).attr('href'), this.baseUrl);
      if (name && slug && !genres.some((g) => g.slug === slug)) genres.push({ name, title: name, slug, genreId: slug });
    });
    return genres;
  }

  async getByGenre(slug: string, page = 1): Promise<PaginatedAnimeResult> {
    const safePage = Math.max(1, page);
    const html = await this.page(`/genre/${encodeURIComponent(slug)}/${safePage > 1 ? `page/${safePage}/` : ''}`, 300);
    const items = parseAnimeCards(html, this.baseUrl);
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
    // Samehadaku v2 uses /{episode-slug}/, not /episode/{slug}/.
    const html = await this.page(`/${encodeURIComponent(slug)}/`, 90);
    return parseEpisodeDetail(html, slug, this.baseUrl);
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
    return decodeServerId(serverId);
  }

  async fetchPoster(url: string): Promise<Response> {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Protokol gambar tidak valid');
    const response = await fetch(parsed.toString(), {
      headers: buildUpstreamHeaders(this.baseUrl, { Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8' }),
      redirect: 'follow',
    });
    if (!response.ok) throw new Error(`Gagal mengambil gambar upstream (HTTP ${response.status})`);
    return response;
  }
}

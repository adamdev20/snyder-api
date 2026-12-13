import * as cheerio from 'cheerio';
import { buildUpstreamHeaders, fetchHtmlCached } from '../../lib/http';
import { cleanText, extractSlug } from '../../lib/slug';
import type {
  AnimeCard,
  AnimeDetail,
  EpisodeDetail,
  GenreItem,
  PaginatedAnimeResult,
} from '../../types';
import {
  parseAnimeCardsFromList,
  parseAnimeDetail,
  parseBatchDetail,
  parseEpisodeDetail,
  parseGenreCards,
  parsePagination,
  parseSearchResults,
} from './parser';

export class OtakudesuService {
  constructor(private readonly baseUrl: string) {}

  async getHome(): Promise<{ ongoing: AnimeCard[]; completed: AnimeCard[] }> {
    const html = await fetchHtmlCached(`${this.baseUrl}/`, this.baseUrl, 300);
    const $ = cheerio.load(html);

    const sections = $('.venutama .rseries .rapi');
    const ongoing = parseAnimeCardsFromList($, sections.eq(0), this.baseUrl);
    const completed = parseAnimeCardsFromList($, sections.eq(1), this.baseUrl);

    return { ongoing, completed };
  }

  async getOngoing(page = 1): Promise<PaginatedAnimeResult> {
    const safePage = Math.max(1, page);
    const targetUrl =
      safePage === 1
        ? `${this.baseUrl}/ongoing-anime/`
        : `${this.baseUrl}/ongoing-anime/page/${safePage}/`;

    const html = await fetchHtmlCached(targetUrl, this.baseUrl, 300);
    const $ = cheerio.load(html);

    const items = parseAnimeCardsFromList($, $('.venutama .rseries .rapi').first(), this.baseUrl);
    const pagination = parsePagination($, safePage);

    return { items, animeList: items, pagination };
  }

  async getCompleted(page = 1): Promise<PaginatedAnimeResult> {
    const safePage = Math.max(1, page);
    const targetUrl =
      safePage === 1
        ? `${this.baseUrl}/complete-anime/`
        : `${this.baseUrl}/complete-anime/page/${safePage}/`;

    const html = await fetchHtmlCached(targetUrl, this.baseUrl, 300);
    const $ = cheerio.load(html);

    const items = parseAnimeCardsFromList($, $('.venutama .rseries .rapi').first(), this.baseUrl);
    const pagination = parsePagination($, safePage);

    return { items, animeList: items, pagination };
  }

  async getRank(page = 1): Promise<PaginatedAnimeResult> {
    const safePage = Math.max(1, page);
    const targetUrl =
      safePage === 1
        ? `${this.baseUrl}/top-rating-anime/`
        : `${this.baseUrl}/top-rating-anime/page/${safePage}/`;

    try {
      const html = await fetchHtmlCached(targetUrl, this.baseUrl, 600);
      const $ = cheerio.load(html);
      const items = parseAnimeCardsFromList($, $('.venutama').first(), this.baseUrl);
      if (items.length > 0) {
        return { items, animeList: items, pagination: parsePagination($, safePage) };
      }
    } catch {
      // Fallback ke completed list jika path top-rating berubah pada domain baru
    }

    return this.getCompleted(safePage);
  }

  async getSchedule(): Promise<Array<{ day: string; animeList: AnimeCard[] }>> {
    const html = await fetchHtmlCached(`${this.baseUrl}/jadwal-rilis/`, this.baseUrl, 600);
    const $ = cheerio.load(html);

    const schedule: Array<{ day: string; animeList: AnimeCard[] }> = [];

    $('.kglist321').each((_, el) => {
      const day = cleanText($(el).find('h2').text());
      const animeList: AnimeCard[] = [];

      $(el)
        .find('ul li a')
        .each((__, a) => {
          const title = cleanText($(a).text());
          const href = $(a).attr('href') || '';
          const slug = extractSlug(href, this.baseUrl);
          if (title && slug) {
            animeList.push({
              title,
              slug,
              animeId: slug,
              poster: '',
              thumb: '',
              url: `${this.baseUrl}/anime/${slug}/`,
            });
          }
        });

      if (day) {
        schedule.push({ day, animeList });
      }
    });

    return schedule;
  }

  async getGenres(): Promise<GenreItem[]> {
    const html = await fetchHtmlCached(`${this.baseUrl}/genre-list/`, this.baseUrl, 3600);
    const $ = cheerio.load(html);

    const genres: GenreItem[] = [];
    $('.genres li a').each((_, el) => {
      const name = cleanText($(el).text());
      const slug = extractSlug($(el).attr('href'), this.baseUrl);
      if (name && slug) {
        genres.push({ name, title: name, slug });
      }
    });

    return genres;
  }

  async getByGenre(slug: string, page = 1): Promise<PaginatedAnimeResult> {
    const safePage = Math.max(1, page);
    const targetUrl =
      safePage === 1
        ? `${this.baseUrl}/genres/${encodeURIComponent(slug)}/`
        : `${this.baseUrl}/genres/${encodeURIComponent(slug)}/page/${safePage}/`;

    const html = await fetchHtmlCached(targetUrl, this.baseUrl, 600);
    const $ = cheerio.load(html);

    const items = parseGenreCards(html, this.baseUrl);
    const pagination = parsePagination($, safePage);

    return { items, animeList: items, pagination };
  }

  async search(keyword: string): Promise<AnimeCard[]> {
    const query = keyword.trim();
    if (!query) return [];

    const targetUrl = `${this.baseUrl}/?s=${encodeURIComponent(query)}&post_type=anime`;
    const html = await fetchHtmlCached(targetUrl, this.baseUrl, 300);
    return parseSearchResults(html, this.baseUrl);
  }

  async getDetail(slug: string): Promise<AnimeDetail> {
    const targetUrl = `${this.baseUrl}/anime/${encodeURIComponent(slug)}/`;
    const html = await fetchHtmlCached(targetUrl, this.baseUrl, 600);
    return parseAnimeDetail(html, slug, this.baseUrl);
  }

  async getEpisode(slug: string): Promise<EpisodeDetail> {
    const targetUrl = `${this.baseUrl}/episode/${encodeURIComponent(slug)}/`;
    const html = await fetchHtmlCached(targetUrl, this.baseUrl, 600);
    return parseEpisodeDetail(html, slug, this.baseUrl);
  }

  async getBatch(slug: string) {
    const targetUrl = `${this.baseUrl}/batch/${encodeURIComponent(slug)}/`;
    const html = await fetchHtmlCached(targetUrl, this.baseUrl, 600);
    return parseBatchDetail(html, slug, this.baseUrl);
  }

  async getUnlimited(): Promise<
    Array<{ letter: string; animeList: Array<{ title: string; slug: string; status: string }> }>
  > {
    const html = await fetchHtmlCached(`${this.baseUrl}/anime-list/`, this.baseUrl, 1800);
    const $ = cheerio.load(html);

    const groups: Array<{
      letter: string;
      animeList: Array<{ title: string; slug: string; status: string }>;
    }> = [];

    $('.bariskelom').each((_, el) => {
      const letter = cleanText($(el).find('.barispenz a').text()) || '#';
      const animeList: Array<{ title: string; slug: string; status: string }> = [];

      $(el)
        .find('.jdlbar ul li')
        .each((__, li) => {
          const anchor = $(li).find('a.hodebgst').first();
          const href = anchor.attr('href') || '';
          const slug = extractSlug(href, this.baseUrl);
          if (!slug) return;

          const colorSpan = cleanText($(li).find('span').text());
          const rawTitle = cleanText(anchor.text());
          const title = colorSpan ? rawTitle.replace(colorSpan, '').trim() : rawTitle;

          animeList.push({
            title,
            slug,
            status: colorSpan || 'Completed',
          });
        });

      if (animeList.length > 0) {
        groups.push({ letter, animeList });
      }
    });

    return groups;
  }

  async resolveSlug(slug: string): Promise<{
    type: 'series' | 'episode';
    slug: string;
    seriesSlug: string;
  }> {
    if (slug.includes('-episode-')) {
      try {
        const ep = await this.getEpisode(slug);
        if (ep.animeSlug) {
          return { type: 'episode', slug, seriesSlug: ep.animeSlug };
        }
      } catch {
        // Fallback ke pemotongan pola -episode-
      }
      const guessed = slug.replace(/-episode-.*$/i, '-sub-indo');
      return { type: 'episode', slug, seriesSlug: guessed };
    }

    return { type: 'series', slug, seriesSlug: slug };
  }

  async resolveServerUrl(serverId: string): Promise<string> {
    const decodedStr = atob(serverId);

    // Jika serverId ternyata langsung URL embed
    if (decodedStr.startsWith('http://') || decodedStr.startsWith('https://')) {
      return decodedStr;
    }

    const payload = JSON.parse(decodedStr) as { id: number; i: number; q: string };
    const ajaxUrl = `${this.baseUrl}/wp-admin/admin-ajax.php`;

    // 1. Ambil nonce dinamis dari WordPress admin-ajax
    const nonceRes = await fetch(ajaxUrl, {
      method: 'POST',
      headers: buildUpstreamHeaders(this.baseUrl, {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest',
      }),
      body: new URLSearchParams({
        action: 'aa1208d27f29ca340c92c6a20991e010',
      }),
    });

    if (!nonceRes.ok) {
      throw new Error(`Gagal mengambil nonce player (HTTP ${nonceRes.status})`);
    }

    const nonceJson = (await nonceRes.json()) as { data?: string };
    if (!nonceJson.data) {
      throw new Error('Nonce player kosong dari upstream');
    }

    // 2. Tukarkan payload + nonce menjadi HTML iframe player
    const embedRes = await fetch(ajaxUrl, {
      method: 'POST',
      headers: buildUpstreamHeaders(this.baseUrl, {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest',
      }),
      body: new URLSearchParams({
        id: String(payload.id),
        i: String(payload.i),
        q: payload.q,
        nonce: nonceJson.data,
        action: '2a3505c93b0035d3f455df82bf976b84',
      }),
    });

    if (!embedRes.ok) {
      throw new Error(`Gagal mengambil embed mirror (HTTP ${embedRes.status})`);
    }

    const embedJson = (await embedRes.json()) as { data?: string };
    if (!embedJson.data) {
      throw new Error('Mirror stream tidak tersedia');
    }

    const decodedHtml = atob(embedJson.data);
    const $ = cheerio.load(decodedHtml);
    const iframeSrc = $('iframe').attr('src') || '';

    if (!iframeSrc) {
      throw new Error('URL iframe player tidak ditemukan pada respons mirror');
    }

    return iframeSrc;
  }
}

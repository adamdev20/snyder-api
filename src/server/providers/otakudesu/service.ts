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
    const html = await fetchHtmlCached(this.baseUrl + '/', this.baseUrl, 300);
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
        ? this.baseUrl + '/ongoing-anime/'
        : this.baseUrl + '/ongoing-anime/page/' + safePage + '/';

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
        ? this.baseUrl + '/complete-anime/'
        : this.baseUrl + '/complete-anime/page/' + safePage + '/';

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
        ? this.baseUrl + '/top-rating-anime/'
        : this.baseUrl + '/top-rating-anime/page/' + safePage + '/';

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
    const html = await fetchHtmlCached(this.baseUrl + '/jadwal-rilis/', this.baseUrl, 600);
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
              url: this.baseUrl + '/anime/' + slug + '/',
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
    const html = await fetchHtmlCached(this.baseUrl + '/genre-list/', this.baseUrl, 3600);
    const $ = cheerio.load(html);

    const genres: GenreItem[] = [];
    $('.genres li a').each((_, el) => {
      const name = cleanText($(el).text());
      const slug = extractSlug($(el).attr('href'), this.baseUrl);
      if (name && slug) {
        genres.push({ name, title: name, slug, genreId: slug });
      }
    });

    return genres;
  }

  async getByGenre(slug: string, page = 1): Promise<PaginatedAnimeResult> {
    const safePage = Math.max(1, page);
    const targetUrl =
      safePage === 1
        ? this.baseUrl + '/genres/' + encodeURIComponent(slug) + '/'
        : this.baseUrl + '/genres/' + encodeURIComponent(slug) + '/page/' + safePage + '/';

    const html = await fetchHtmlCached(targetUrl, this.baseUrl, 600);
    const $ = cheerio.load(html);

    const items = parseGenreCards(html, this.baseUrl);
    const pagination = parsePagination($, safePage);

    return { items, animeList: items, pagination };
  }

  async search(keyword: string): Promise<AnimeCard[]> {
    const query = keyword.trim();
    if (!query) return [];

    const targetUrl = this.baseUrl + '/?s=' + encodeURIComponent(query) + '&post_type=anime';
    const html = await fetchHtmlCached(targetUrl, this.baseUrl, 300);
    return parseSearchResults(html, this.baseUrl);
  }

  async getDetail(slug: string): Promise<AnimeDetail> {
    const targetUrl = this.baseUrl + '/anime/' + encodeURIComponent(slug) + '/';
    const html = await fetchHtmlCached(targetUrl, this.baseUrl, 600);
    return parseAnimeDetail(html, slug, this.baseUrl);
  }

  async getEpisode(slug: string): Promise<EpisodeDetail> {
    const targetUrl = this.baseUrl + '/episode/' + encodeURIComponent(slug) + '/';
    const html = await fetchHtmlCached(targetUrl, this.baseUrl, 600);
    return parseEpisodeDetail(html, slug, this.baseUrl);
  }

  async getBatch(slug: string) {
    const targetUrl = this.baseUrl + '/batch/' + encodeURIComponent(slug) + '/';
    const html = await fetchHtmlCached(targetUrl, this.baseUrl, 600);
    return parseBatchDetail(html, slug, this.baseUrl);
  }

  async getUnlimited(): Promise<
    Array<{ letter: string; animeList: Array<{ title: string; slug: string; status: string }> }>
  > {
    const html = await fetchHtmlCached(this.baseUrl + '/anime-list/', this.baseUrl, 1800);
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
    // data-content dari upstream biasanya Base64, tetapi beberapa mirror memakai
    // varian URL-safe Base64 ( karakter '-' dan '_').
    const normalizedId = serverId.replace(/-/g, '+').replace(/_/g, '/');
    let decodedStr: string;
    try {
      decodedStr = atob(normalizedId.padEnd(Math.ceil(normalizedId.length / 4) * 4, '='));
    } catch {
      throw new Error('serverId tidak valid: payload Base64 gagal dibaca');
    }

    if (decodedStr.startsWith('http://') || decodedStr.startsWith('https://')) {
      return decodedStr;
    }

    let payload: { id: number | string; i: number | string; q: string };
    try {
      payload = JSON.parse(decodedStr) as typeof payload;
    } catch {
      throw new Error('serverId tidak valid: payload JSON tidak dapat dibaca');
    }

    if (payload.id === undefined || payload.i === undefined || typeof payload.q !== 'string') {
      throw new Error('serverId tidak valid: field id, i, atau q tidak lengkap');
    }

    const ajaxUrl = this.baseUrl + '/wp-admin/admin-ajax.php';
    const origin = new URL(this.baseUrl).origin;
    const ajaxHeaders = (cookie?: string): HeadersInit => ({
      ...buildUpstreamHeaders(this.baseUrl, {
        Accept: 'application/json, text/javascript, */*; q=0.01',
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest',
        Origin: origin,
        Referer: this.baseUrl + '/',
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
      }),
      ...(cookie ? { Cookie: cookie } : {}),
    });

    // Establish an ordinary visitor session first. Some WordPress setups bind
    // their AJAX response to cookies set while serving the front page.
    let cookie = '';
    try {
      const landingRes = await fetch(this.baseUrl + '/', {
        headers: buildUpstreamHeaders(this.baseUrl, { Accept: 'text/html,application/xhtml+xml' }),
        redirect: 'follow',
      });
      const setCookie = landingRes.headers.get('set-cookie');
      if (setCookie) {
        cookie = setCookie.split(/, (?=[^;]+=[^;]+)/).map((part) => part.split(';', 1)[0]).join('; ');
      }
      // Drain the body so the connection can be reused by the runtime.
      await landingRes.body?.cancel();
    } catch {
      // Continue: the AJAX endpoint may still work without a session cookie.
    }

    const nonceRes = await fetch(ajaxUrl, {
      method: 'POST',
      headers: ajaxHeaders(cookie),
      body: new URLSearchParams({
        action: 'aa1208d27f29ca340c92c6a20991e010',
      }),
      redirect: 'follow',
    });
    const nonceText = await nonceRes.text();
    if (!nonceRes.ok) {
      const detail = nonceText.trim().slice(0, 180).replace(/\s+/g, ' ');
      throw new Error(
        'Upstream menolak permintaan nonce (HTTP ' + nonceRes.status + ')' +
        (detail ? ': ' + detail : '') +
        '. Kemungkinan action AJAX Otakudesu sudah berubah atau diblokir.'
      );
    }

    let nonceJson: { data?: string };
    try {
      nonceJson = JSON.parse(nonceText) as { data?: string };
    } catch {
      throw new Error('Respons nonce upstream bukan JSON: ' + nonceText.trim().slice(0, 120));
    }
    if (!nonceJson.data) {
      throw new Error('Nonce player kosong dari upstream: ' + nonceText.trim().slice(0, 120));
    }

    // Carry forward any session cookie created by the nonce request.
    const nonceCookie = nonceRes.headers.get('set-cookie');
    if (nonceCookie) {
      const nextCookies = nonceCookie
        .split(/, (?=[^;]+=[^;]+)/)
        .map((part) => part.split(';', 1)[0]);
      cookie = [cookie, ...nextCookies].filter(Boolean).join('; ');
    }

    const embedRes = await fetch(ajaxUrl, {
      method: 'POST',
      headers: ajaxHeaders(cookie),
      body: new URLSearchParams({
        id: String(payload.id),
        i: String(payload.i),
        q: payload.q,
        nonce: nonceJson.data,
        action: '2a3505c93b0035d3f455df82bf976b84',
      }),
      redirect: 'follow',
    });
    const embedText = await embedRes.text();
    if (!embedRes.ok) {
      const detail = embedText.trim().slice(0, 180).replace(/\s+/g, ' ');
      throw new Error(
        'Gagal mengambil embed mirror (HTTP ' + embedRes.status + ')' +
        (detail ? ': ' + detail : '')
      );
    }

    let embedJson: { data?: string };
    try {
      embedJson = JSON.parse(embedText) as { data?: string };
    } catch {
      throw new Error('Respons embed upstream bukan JSON: ' + embedText.trim().slice(0, 120));
    }
    if (!embedJson.data) {
      throw new Error('Mirror stream tidak tersedia: ' + embedText.trim().slice(0, 120));
    }

    let decodedHtml: string;
    try {
      decodedHtml = atob(embedJson.data);
    } catch {
      throw new Error('Payload embed mirror bukan Base64 yang valid');
    }
    const $ = cheerio.load(decodedHtml);
    const iframeSrc = $('iframe').first().attr('src') || '';

    if (!iframeSrc) {
      throw new Error('URL iframe player tidak ditemukan pada respons mirror');
    }

    try {
      return new URL(iframeSrc, this.baseUrl).toString();
    } catch {
      throw new Error('URL iframe player dari upstream tidak valid');
    }
  }
}

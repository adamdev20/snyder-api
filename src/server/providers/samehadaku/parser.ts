import * as cheerio from 'cheerio';
import type {
  AnimeCard, AnimeDetail, DownloadGroup, EpisodeDetail, EpisodeNavItem,
  EpisodeSummary, GenreItem, MirrorGroup, MirrorLinkItem, PaginationInfo, StreamQuality,
} from '../../types';
import { cleanText, extractSlug } from '../../lib/slug';

const absolute = (value: string | undefined, baseUrl: string): string => {
  if (!value) return '';
  try { return new URL(value, baseUrl).toString(); } catch { return ''; }
};
const slugFromUrl = (value: string, baseUrl: string): string => extractSlug(value, baseUrl);
function cardFromElement($: cheerio.CheerioAPI, el: unknown, baseUrl: string): AnimeCard | null {
  const card = $(el as never);
  const anchor = card.find('h2 a, h3 a, .entry-title a, .anime-title a, a[href*="/anime/"]').first().length
    ? card.find('h2 a, h3 a, .entry-title a, .anime-title a, a[href*="/anime/"]').first()
    : card.find('a').filter((_, a) => /\/anime\//.test($(a).attr('href') || '')).first();
  const href = anchor.attr('href') || '';
  const slug = slugFromUrl(href, baseUrl);
  if (!slug || !href) return null;
  const title = cleanText(anchor.text() || card.find('img').first().attr('alt') || card.find('h2,h3').first().text());
  if (!title) return null;
  const img = card.find('img').first();
  const poster = absolute(img.attr('data-src') || img.attr('data-lazy-src') || img.attr('src'), baseUrl);
  const text = cleanText(card.text());
  const rating = cleanText(card.find('[class*="rating"], [class*="score"]').first().text());
  const episodeMatch = text.match(/(?:episode|eps?)\s*([\d.]+)/i);
  return {
    title, slug, animeId: slug, poster, thumb: poster,
    episode: episodeMatch?.[1], episodes: episodeMatch?.[1], current_episode: episodeMatch?.[1],
    rating: rating || undefined, score: rating || undefined,
    url: absolute(href, baseUrl),
  };
}

export function parseAnimeCards(html: string, baseUrl: string): AnimeCard[] {
  const $ = cheerio.load(html);
  const found = new Map<string, AnimeCard>();
  $('.anime-grid article, .relat article, article, .animepost, .bs, .listupd .bs, .list-anime .item').each((_, el) => {
    const card = cardFromElement($, el, baseUrl);
    if (card && !found.has(card.slug)) found.set(card.slug, card);
  });
  // Fallback for markup where cards are not wrapped in article elements.
  if (!found.size) {
    $('a[href*="/anime/"]').each((_, el) => {
      const anchor = $(el);
      const href = anchor.attr('href') || '';
      const slug = slugFromUrl(href, baseUrl);
      const title = cleanText(anchor.text() || anchor.find('img').attr('alt') || '');
      if (!slug || !title || found.has(slug)) return;
      const poster = absolute(anchor.find('img').attr('data-src') || anchor.find('img').attr('src'), baseUrl);
      found.set(slug, { title, slug, animeId: slug, poster, thumb: poster, url: absolute(href, baseUrl) });
    });
  }
  return [...found.values()];
}

export function parsePagination(html: string, currentPage: number): PaginationInfo {
  const $ = cheerio.load(html);
  let totalPages = currentPage;
  $('a, span').each((_, el) => {
    const text = cleanText($(el).text());
    if (/^\d+$/.test(text)) totalPages = Math.max(totalPages, Number(text));
  });
  const hasNextPage = $('a[rel="next"], .next.page-numbers, a.next, .pagination a').filter((_, el) => /next|›|»|berikut/i.test(cleanText($(el).text()) + ' ' + ($(el).attr('class') || ''))).length > 0 || currentPage < totalPages;
  return { currentPage, hasNextPage, hasPrevPage: currentPage > 1, nextPage: hasNextPage ? currentPage + 1 : null, prevPage: currentPage > 1 ? currentPage - 1 : null, totalPages };
}

export function parseSearchResults(html: string, baseUrl: string): AnimeCard[] {
  const cards = parseAnimeCards(html, baseUrl);
  if (cards.length) return cards;
  const $ = cheerio.load(html);
  const result: AnimeCard[] = [];
  $('a[href*="/anime/"]').each((_, el) => {
    const a = $(el); const href = a.attr('href') || ''; const slug = slugFromUrl(href, baseUrl);
    const title = cleanText(a.text() || a.find('img').attr('alt') || '');
    if (!slug || !title || result.some((item) => item.slug === slug)) return;
    const poster = absolute(a.find('img').attr('src') || '', baseUrl);
    result.push({ title, slug, animeId: slug, poster, thumb: poster, url: absolute(href, baseUrl) });
  });
  return result;
}

export function parseAnimeDetail(html: string, slug: string, baseUrl: string): AnimeDetail {
  const $ = cheerio.load(html);
  const title = cleanText($('h1').first().text() || $('meta[property="og:title"]').attr('content') || slug).replace(/\s*[–-]\s*Samehadaku$/i, '');
  const poster = absolute($('meta[property="og:image"]').attr('content') || $('img').filter((_, el) => /poster|cover|thumb/i.test($(el).attr('class') || '')).first().attr('src') || '', baseUrl);
  const synopsis = cleanText($('meta[name="description"]').attr('content') || $('[class*="synopsis"], [class*="sinopsis"], .entry-content').first().text());
  const genres: GenreItem[] = [];
  $('a[href*="/genre/"]').each((_, el) => {
    const name = cleanText($(el).text()); const genreSlug = slugFromUrl($(el).attr('href') || '', baseUrl);
    if (name && genreSlug && !genres.some((g) => g.slug === genreSlug)) genres.push({ name, title: name, slug: genreSlug, genreId: genreSlug });
  });

  const episodeList: EpisodeSummary[] = [];
  $('a[href]').each((_, el) => {
    const a = $(el); const href = a.attr('href') || ''; const full = absolute(href, baseUrl);
    if (!full || new URL(full).origin !== new URL(baseUrl).origin) return;
    const path = new URL(full).pathname;
    if (path === '/' || /\/anime\//.test(path) || /\/genre\//.test(path)) return;
    const epTitle = cleanText(a.text() || a.attr('title') || '');
    if (!epTitle || !/(episode|eps?\s*\d)/i.test(epTitle)) return;
    const epSlug = slugFromUrl(full, baseUrl);
    if (!epSlug || episodeList.some((ep) => ep.slug === epSlug)) return;
    const match = epTitle.match(/(?:episode|eps?)\s*([\d.]+)/i);
    episodeList.push({ title: epTitle, episode: match?.[1] || '', slug: epSlug, episodeId: epSlug, date: '' });
  });

  const bodyText = cleanText($('body').text());
  const pick = (label: string) => {
    const match = bodyText.match(new RegExp(`${label}\\s+([^|]{1,80}?)(?=\\s+(?:Status|Type|Studio|Season|Released|Producers|Japanese|English)\\s|$)`, 'i'));
    return match?.[1]?.trim() || '';
  };
  return {
    title, japanese: pick('Japanese'), slug, animeId: slug, poster, thumb: poster,
    score: pick('Score'), rating: pick('Score'), producer: pick('Producers'), type: pick('Type'),
    status: pick('Status'), totalEpisode: pick('Episodes'), episodes: pick('Episodes'), duration: pick('Duration'),
    releaseDate: pick('Released'), aired: pick('Released'), studio: pick('Studio'), studios: pick('Studio'),
    synopsis, genres, episodeList, batch: null, recommendations: [],
  };
}

function encodeServer(url: string): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ url }));
  let binary = ''; bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function parseEpisodeDetail(html: string, slug: string, baseUrl: string): EpisodeDetail {
  const $ = cheerio.load(html);
  const title = cleanText($('h1').first().text() || $('meta[property="og:title"]').attr('content') || slug);
  const iframe = $('iframe[src], iframe[data-src]').first();
  const defaultStreamUrl = absolute(iframe.attr('src') || iframe.attr('data-src') || '', baseUrl);
  const mirrors: MirrorGroup[] = [];
  const mirrorList: MirrorLinkItem[] = [];
  const qualities: StreamQuality[] = [];
  const groups = new Map<string, Array<{ provider: string; serverId: string }>>();
  const seen = new Set<string>();

  // Current Samehadaku pages expose server choices as buttons/anchors; redesigned pages may
  // keep the selected embed in data-embed rather than requiring an admin-ajax nonce.
  $('[data-embed], [data-src], [data-url], [data-iframe], a[href*="embed"], .player-option, .server-list a, .mirror a, a, button').each((_, el) => {
    const node = $(el);
    const label = cleanText(node.text() || node.attr('title') || node.attr('aria-label') || 'Server');
    const isNamedServer = /vip|blogspot|mega|stream|server|mirror|gofile|pixeldrain|filedon|acefile/i.test(label);
    const raw = node.attr('data-embed') || node.attr('data-src') || node.attr('data-url') || node.attr('data-iframe') || (isNamedServer ? (node.attr('href') || '') : '');
    const url = absolute(raw, baseUrl);
    if (!url || !/^https?:\/\//i.test(url) || seen.has(url) || new URL(url).origin === new URL(baseUrl).origin) return;
    const host = new URL(url).hostname.toLowerCase();
    if (/gofile|pixeldrain|filedon|acefile|mediafire|mega\.nz/.test(host)) return;
    if (/\.zip|\.rar|\.mkv|\.mp4($|\?)/i.test(url)) return;
    seen.add(url);
    const qualityMatch = label.match(/(360p|480p|720p|1080p|4k|x265|hd)/i);
    const quality = qualityMatch?.[1]?.toLowerCase() || 'default';
    const serverId = encodeServer(url);
    const providers = groups.get(quality) || [];
    providers.push({ provider: label, serverId }); groups.set(quality, providers);
    mirrorList.push({ quality, provider: label, serverId });
  });

  for (const [quality, providers] of groups) {
    mirrors.push({ quality, providers });
    qualities.push({ title: quality, serverList: providers.map((p) => ({ title: p.provider, serverId: p.serverId })) });
  }

  let animeSlug = '';
  let prevEpisode: EpisodeNavItem | null = null;
  let nextEpisode: EpisodeNavItem | null = null;
  $('a[href]').each((_, el) => {
    const a = $(el); const href = absolute(a.attr('href') || '', baseUrl); const text = cleanText(a.text()).toLowerCase();
    if (!href || new URL(href).origin !== new URL(baseUrl).origin) return;
    const epSlug = slugFromUrl(href, baseUrl);
    if (/all episode|semua episode|anime/i.test(text) && /\/anime\//.test(new URL(href).pathname)) animeSlug = epSlug;
    if (/previous|prev|sebelumnya/i.test(text)) prevEpisode = { title: cleanText(a.text()), slug: epSlug, episodeId: epSlug };
    if (/next|selanjutnya/i.test(text)) nextEpisode = { title: cleanText(a.text()), slug: epSlug, episodeId: epSlug };
  });

  const downloads: DownloadGroup[] = [];
  $('[class*="download"] li, .entry-content li').each((_, el) => {
    const item = $(el); const links: Array<{ host: string; url: string }> = [];
    item.find('a[href]').each((__, a) => {
      const url = absolute($(a).attr('href'), baseUrl); const host = cleanText($(a).text());
      if (host && url && new URL(url).origin !== new URL(baseUrl).origin) links.push({ host, url });
    });
    const quality = cleanText(item.find('strong,b').first().text() || item.text().match(/(360p|480p|720p|1080p|x265)/i)?.[0] || '');
    if (links.length) downloads.push({ quality, size: '', links });
  });

  return { title, slug, episodeId: slug, animeSlug, animeId: animeSlug, defaultStreamUrl, defaultStreamingUrl: defaultStreamUrl, streamUrl: defaultStreamUrl, prevEpisode, nextEpisode, mirrors, mirrorList, qualities, downloads };
}

export function decodeServerId(serverId: string): string {
  try {
    const normalized = serverId.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { url?: string };
    if (!parsed.url || !/^https?:\/\//i.test(parsed.url)) throw new Error('URL tidak tersedia');
    return parsed.url;
  } catch {
    throw new Error('serverId tidak valid atau bukan token mirror Samehadaku');
  }
}

export function parseBatchDetail(html: string, slug: string, baseUrl: string) {
  const $ = cheerio.load(html);
  const title = cleanText($('h1').first().text() || slug);
  const downloads: DownloadGroup[] = [];
  $('a[href]').each((_, el) => {
    const url = absolute($(el).attr('href'), baseUrl); const host = cleanText($(el).text());
    if (!host || !url || new URL(url).origin === new URL(baseUrl).origin) return;
    downloads.push({ quality: '', size: '', links: [{ host, url }] });
  });
  return { title, slug, poster: absolute($('meta[property="og:image"]').attr('content') || '', baseUrl), thumb: absolute($('meta[property="og:image"]').attr('content') || '', baseUrl), url: `${baseUrl}/${slug}/`, downloads };
}

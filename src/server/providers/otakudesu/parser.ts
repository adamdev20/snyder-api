import * as cheerio from 'cheerio';
import type {
  AnimeCard,
  AnimeDetail,
  DownloadGroup,
  EpisodeDetail,
  EpisodeNavItem,
  EpisodeSummary,
  GenreItem,
  MirrorGroup,
  MirrorLinkItem,
  PaginationInfo,
  StreamQuality,
} from '../../types';
import { cleanText, extractSlug } from '../../lib/slug';

export function parseAnimeCardsFromList(
  $: cheerio.CheerioAPI,
  container: ReturnType<cheerio.CheerioAPI>,
  baseUrl: string
): AnimeCard[] {
  const results: AnimeCard[] = [];

  container.find('ul li').each((_, el) => {
    const item = $(el);
    const linkEl = item.find('.thumb a').first();
    const href = linkEl.attr('href') || item.find('a').first().attr('href') || '';
    const slug = extractSlug(href, baseUrl);
    if (!slug) return;

    const title = cleanText(
      item.find('.jdlflm').text() || item.find('.thumbz img').attr('alt') || ''
    );
    const poster =
      item.find('.thumbz img').attr('src') ||
      item.find('.thumbz img').attr('data-src') ||
      item.find('img').attr('src') ||
      '';

    const rawEp = cleanText(item.find('.epz').text());
    const episode = rawEp.replace(/^Episode\s*/i, '').trim();
    const releaseDay = cleanText(item.find('.epztipe').text());
    const newestReleaseDate = cleanText(item.find('.newnime').text());

    results.push({
      title,
      slug,
      animeId: slug,
      poster,
      thumb: poster,
      episode: episode || undefined,
      episodes: episode || undefined,
      current_episode: episode || undefined,
      releaseDay: releaseDay || undefined,
      release_day: releaseDay || undefined,
      newestReleaseDate: newestReleaseDate || undefined,
      latestReleaseDate: newestReleaseDate || undefined,
      url: `${baseUrl}/anime/${slug}/`,
    });
  });

  return results;
}

export function parsePagination($: cheerio.CheerioAPI, currentPage: number): PaginationInfo {
  let maxPage = currentPage;

  $('.pagination .page-numbers, .pagenavix .page-numbers').each((_, el) => {
    const num = parseInt(cleanText($(el).text()), 10);
    if (!Number.isNaN(num) && num > maxPage) {
      maxPage = num;
    }
  });

  const hasNextPage =
    $('.pagination .next.page-numbers, .pagenavix .next.page-numbers').length > 0 ||
    currentPage < maxPage;
  const hasPrevPage = currentPage > 1;

  return {
    currentPage,
    hasNextPage,
    hasPrevPage,
    nextPage: hasNextPage ? currentPage + 1 : null,
    prevPage: hasPrevPage ? currentPage - 1 : null,
    totalPages: maxPage,
  };
}

export function parseSearchResults(html: string, baseUrl: string): AnimeCard[] {
  const $ = cheerio.load(html);
  const items: AnimeCard[] = [];

  $('.chivsrc li').each((_, el) => {
    const row = $(el);
    const titleAnchor = row.find('h2 a').first();
    const href = titleAnchor.attr('href') || '';
    const slug = extractSlug(href, baseUrl);
    if (!slug) return;

    const title = cleanText(titleAnchor.text());
    const poster = row.find('img').attr('src') || '';

    let status = '';
    let rating = '';
    const genres: GenreItem[] = [];

    row.find('.set').each((__, setEl) => {
      const text = cleanText($(setEl).text());
      if (/^Genres\s*:/i.test(text)) {
        $(setEl)
          .find('a')
          .each((___, gEl) => {
            const gName = cleanText($(gEl).text());
            const gSlug = extractSlug($(gEl).attr('href'), baseUrl);
            if (gName && gSlug) {
              genres.push({ name: gName, title: gName, slug: gSlug, genreId: gSlug });
            }
          });
      } else if (/^Status\s*:/i.test(text)) {
        status = text.replace(/^Status\s*:/i, '').trim();
      } else if (/^Rating\s*:/i.test(text)) {
        rating = text.replace(/^Rating\s*:/i, '').trim();
      }
    });

    items.push({
      title,
      slug,
      animeId: slug,
      poster,
      thumb: poster,
      status: status || undefined,
      rating: rating || undefined,
      score: rating || undefined,
      genres,
      url: `${baseUrl}/anime/${slug}/`,
    });
  });

  return items;
}

export function parseGenreCards(html: string, baseUrl: string): AnimeCard[] {
  const $ = cheerio.load(html);
  const items: AnimeCard[] = [];

  $('.col-anime').each((_, el) => {
    const card = $(el);
    const titleAnchor = card.find('.col-anime-title a').first();
    const href = titleAnchor.attr('href') || '';
    const slug = extractSlug(href, baseUrl);
    if (!slug) return;

    const title = cleanText(titleAnchor.text());
    const poster = card.find('.col-anime-cover img').attr('src') || '';
    const rating = cleanText(card.find('.col-anime-rating').text());
    const rawEp = cleanText(card.find('.col-anime-eps').text());
    const episode = rawEp.replace(/Eps?/gi, '').trim();
    const newestReleaseDate = cleanText(card.find('.col-anime-date').text());

    const genres: GenreItem[] = [];
    card.find('.col-anime-genre a').each((__, gEl) => {
      const gName = cleanText($(gEl).text());
      const gSlug = extractSlug($(gEl).attr('href'), baseUrl);
      if (gName && gSlug) {
        genres.push({ name: gName, title: gName, slug: gSlug, genreId: gSlug });
      }
    });

    items.push({
      title,
      slug,
      animeId: slug,
      poster,
      thumb: poster,
      rating: rating || undefined,
      score: rating || undefined,
      episode: episode || undefined,
      episodes: episode || undefined,
      current_episode: episode || undefined,
      newestReleaseDate: newestReleaseDate || undefined,
      latestReleaseDate: newestReleaseDate || undefined,
      genres,
      url: `${baseUrl}/anime/${slug}/`,
    });
  });

  return items;
}

export function parseAnimeDetail(html: string, slug: string, baseUrl: string): AnimeDetail {
  const $ = cheerio.load(html);

  const infoMap: Record<string, string> = {};
  const genres: GenreItem[] = [];

  $('.infozingle p').each((_, el) => {
    const rawText = cleanText($(el).text());
    const colonIdx = rawText.indexOf(':');
    if (colonIdx === -1) return;

    const key = rawText.slice(0, colonIdx).trim().toLowerCase();
    const val = rawText.slice(colonIdx + 1).trim();
    infoMap[key] = val;

    if (key === 'genre') {
      $(el)
        .find('a')
        .each((__, gEl) => {
          const gName = cleanText($(gEl).text());
          const gSlug = extractSlug($(gEl).attr('href'), baseUrl);
          if (gName && gSlug) {
            genres.push({ name: gName, title: gName, slug: gSlug, genreId: gSlug });
          }
        });
    }
  });

  const synopsisParagraphs: string[] = [];
  $('.sinopc p').each((_, el) => {
    const t = cleanText($(el).text());
    if (t) synopsisParagraphs.push(t);
  });

  const episodes: EpisodeSummary[] = [];
  let batch: { title: string; slug: string } | null = null;

  $('.episodelist').each((_, listEl) => {
    const heading = cleanText($(listEl).find('.smokelister').text()).toLowerCase();
    const isBatchSection = heading.includes('batch');

    $(listEl)
      .find('ul li')
      .each((__, li) => {
        const anchor = $(li).find('a').first();
        const href = anchor.attr('href') || '';
        const epSlug = extractSlug(href, baseUrl);
        const epTitle = cleanText(anchor.text());
        const epDate = cleanText($(li).find('.zeebr').text());

        if (!epSlug) return;

        if (isBatchSection || href.includes('/batch/')) {
          if (!batch) {
            batch = { title: epTitle, slug: epSlug };
          }
        } else if (href.includes('/episode/')) {
          const epMatch = epTitle.match(/Episode\s*([\d.]+)/i);
          episodes.push({
            title: epTitle,
            episode: epMatch ? epMatch[1] : '',
            slug: epSlug,
            episodeId: epSlug,
            date: epDate,
          });
        }
      });
  });

  const recommendations: AnimeCard[] = [];
  $('.isi-recommend-anime-series .isi-konten').each((_, el) => {
    const card = $(el);
    const anchor = card.find('.judul-anime a').first();
    const href = anchor.attr('href') || '';
    const recSlug = extractSlug(href, baseUrl);
    if (!recSlug) return;

    const recTitle = cleanText(anchor.text());
    const recPoster = card.find('img').attr('src') || '';

    recommendations.push({
      title: recTitle,
      slug: recSlug,
      animeId: recSlug,
      poster: recPoster,
      thumb: recPoster,
      url: `${baseUrl}/anime/${recSlug}/`,
    });
  });

  const title = infoMap['judul'] || cleanText($('.jdlrx h1').text()) || slug;
  const poster = $('.fotoanime img').attr('src') || '';
  const score = infoMap['skor'] || '';
  const totalEpisode = infoMap['total episode'] || '';
  const releaseDate = infoMap['tanggal rilis'] || '';
  const studio = infoMap['studio'] || '';

  return {
    title,
    japanese: infoMap['japanese'] || '',
    slug,
    animeId: slug,
    poster,
    thumb: poster,
    score,
    rating: score,
    producer: infoMap['produser'] || '',
    type: infoMap['tipe'] || '',
    status: infoMap['status'] || '',
    totalEpisode,
    episodes: totalEpisode,
    duration: infoMap['durasi'] || '',
    releaseDate,
    aired: releaseDate,
    studio,
    studios: studio,
    synopsis: synopsisParagraphs.join('\n\n'),
    genres,
    episodeList: episodes,
    batch,
    recommendations,
  };
}

export function parseEpisodeDetail(html: string, slug: string, baseUrl: string): EpisodeDetail {
  const $ = cheerio.load(html);

  const title = cleanText($('.venutama .posttl').text()) || slug;
  const defaultStreamUrl =
    $('#embed_holder iframe').attr('src') ||
    $('#pembed iframe').attr('src') ||
    '';

  let animeSlug = '';
  let prevEpisode: EpisodeNavItem | null = null;
  let nextEpisode: EpisodeNavItem | null = null;

  $('.flir a').each((_, el) => {
    const anchor = $(el);
    const text = cleanText(anchor.text()).toLowerCase();
    const href = anchor.attr('href') || '';
    const linkSlug = extractSlug(href, baseUrl);
    if (!linkSlug) return;

    if (text.includes('previous') || text.includes('sebelumnya')) {
      prevEpisode = { title: cleanText(anchor.text()), slug: linkSlug, episodeId: linkSlug };
    } else if (text.includes('next') || text.includes('selanjutnya')) {
      nextEpisode = { title: cleanText(anchor.text()), slug: linkSlug, episodeId: linkSlug };
    } else if (text.includes('see all') || href.includes('/anime/')) {
      animeSlug = linkSlug;
    }
  });

  const mirrors: MirrorGroup[] = [];
  const mirrorList: MirrorLinkItem[] = [];
  const qualities: StreamQuality[] = [];

  $('.mirrorstream ul').each((_, ul) => {
    const rawClass = $(ul).attr('class') || '';
    const quality = rawClass.replace(/^m/i, '').trim() || 'default';
    const providers: Array<{ provider: string; serverId: string }> = [];
    const serverList: Array<{ title: string; serverId: string }> = [];

    $(ul)
      .find('li a')
      .each((__, a) => {
        const serverId = $(a).attr('data-content') || '';
        const provider = cleanText($(a).text());
        if (serverId) {
          providers.push({ provider, serverId });
          serverList.push({ title: provider, serverId });
          mirrorList.push({ quality, provider, serverId });
        }
      });

    if (providers.length > 0) {
      mirrors.push({ quality, providers });
      qualities.push({ title: quality, serverList });
    }
  });

  const downloads: DownloadGroup[] = [];
  $('.download ul li').each((_, li) => {
    const quality = cleanText($(li).find('strong').text());
    const size = cleanText($(li).find('i').text());
    const links: Array<{ host: string; url: string }> = [];

    $(li)
      .find('a')
      .each((__, a) => {
        const host = cleanText($(a).text());
        const url = $(a).attr('href') || '';
        if (host && url) {
          links.push({ host, url });
        }
      });

    if (quality || links.length > 0) {
      downloads.push({ quality, size, links });
    }
  });

  return {
    title,
    slug,
    episodeId: slug,
    animeSlug,
    animeId: animeSlug,
    defaultStreamUrl,
    defaultStreamingUrl: defaultStreamUrl,
    streamUrl: defaultStreamUrl,
    prevEpisode,
    nextEpisode,
    mirrors,
    mirrorList,
    qualities,
    downloads,
  };
}

export function parseBatchDetail(html: string, slug: string, baseUrl: string) {
  const $ = cheerio.load(html);
  const title = cleanText($('.jdlrx h1').text()) || slug;
  const poster = $('.imganime img').attr('src') || $('.fotoanime img').attr('src') || '';

  const downloads: DownloadGroup[] = [];
  $('.batchlink ul li, .download ul li').each((_, li) => {
    const quality = cleanText($(li).find('strong').text());
    const size = cleanText($(li).find('i').text());
    const links: Array<{ host: string; url: string }> = [];

    $(li)
      .find('a')
      .each((__, a) => {
        const host = cleanText($(a).text());
        const url = $(a).attr('href') || '';
        if (host && url) {
          links.push({ host, url });
        }
      });

    if (quality || links.length > 0) {
      downloads.push({ quality, size, links });
    }
  });

  return {
    title,
    slug,
    poster,
    thumb: poster,
    url: `${baseUrl}/batch/${slug}/`,
    downloads,
  };
}

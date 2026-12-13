import * as cheerio from "cheerio";
import type { PaginationMeta } from "../../../types/api";
import type {
  BatchDetailData,
  DownloadLinkItem,
  DownloadQualityGroup,
  EpisodeDetailData,
  EpisodeSummary,
  GenreItem,
  MediaCardItem,
  MediaDetailData,
  MediaHomeData,
  ScheduleDayGroup,
  StreamQualityGroup,
  UnlimitedIndexGroup,
} from "../../../types/media";
import { pickImageUrl, deriveSeriesSlug, extractEpisodeNumber } from "../../../utils/media";
import { cleanText, encodeBase64Url, extractSlugFromUrl } from "../../../utils/text";

function parsePagination($: cheerio.CheerioAPI, currentPage: number): PaginationMeta {
  const hasNext = $(".hpage a.r, .pagination .next").length > 0;
  return {
    currentPage,
    hasNextPage: hasNext,
    nextPage: hasNext ? currentPage + 1 : null,
    hasPrevPage: currentPage > 1,
    prevPage: currentPage > 1 ? currentPage - 1 : null,
    totalPages: null,
  };
}

function imgOf($: cheerio.CheerioAPI, scope: cheerio.Cheerio<any>): string {
  const $img = scope.find("img").first();
  return pickImageUrl(($img.attr() as Record<string, string | undefined> | undefined) ?? {});
}

function parseBsCards($: cheerio.CheerioAPI, container: cheerio.Cheerio<any>): MediaCardItem[] {
  const items: MediaCardItem[] = [];

  container.find("article.bs, .bs").each((_, el) => {
    const $el = $(el);
    const $a = $el.find(".bsx > a").first();
    const url = $a.attr("href") || "";
    const slug = extractSlugFromUrl(url);
    const title = cleanText($el.find(".tt h2").text()) || cleanText($a.attr("title"));
    const poster = imgOf($, $el.find(".limit")) || imgOf($, $el);
    const epText = cleanText($el.find(".bt .epx").text());
    const typeText = cleanText($el.find(".typez").text());

    if (!title || !slug) return;

    // Di beranda Anichin, link kartu mengarah ke EPISODE, bukan ke halaman seri.
    const seriesSlug = deriveSeriesSlug(slug);
    const epNumber = extractEpisodeNumber(epText);

    items.push({
      title,
      slug: seriesSlug ?? slug,
      poster,
      kind: seriesSlug ? "episode" : "series",
      ...(seriesSlug ? { episodeSlug: slug } : {}),
      ...(epText ? { currentEpisode: epText } : {}),
      ...(epNumber ? { episodeNumber: epNumber } : {}),
      ...(typeText ? { status: typeText } : {}),
    });
  });

  return items;
}

export class AnichinParser {
  public parseHome(html: string): MediaHomeData {
    const $ = cheerio.load(html);

    // Cari section berdasarkan judulnya ("Rilisan Terbaru"), bukan urutan .bixbox
    let latest: cheerio.Cheerio<any> = $();
    $(".bixbox").each((_, el) => {
      const heading = cleanText($(el).find(".releases h1, .releases h2, .releases h3, h2, h3").first().text());
      if (/rilisan\s*terbaru|latest\s*release/i.test(heading) && $(el).find("article.bs, .bs").length > 0) {
        latest = $(el);
        return false;
      }
      return undefined;
    });
    if (latest.length === 0) latest = $(".bixbox").eq(0);

    const cards = parseBsCards($, latest);
    // Kartu bertanda "Completed" dipisah dari yang masih tayang.
    const isCompleted = (c: MediaCardItem) => /completed|tamat|end/i.test(c.status ?? "") || /\b(end|tamat)\b/i.test(c.currentEpisode ?? "");
    const ongoing = cards.filter((c) => !isCompleted(c));
    const completed = cards.filter(isCompleted);

    return { ongoing: ongoing.length > 0 ? ongoing : cards, completed };
  }

  public parseList(html: string, page: number): { items: MediaCardItem[]; pagination: PaginationMeta } {
    const $ = cheerio.load(html);
    const items = parseBsCards($, $(".listupd").first());
    const pagination = parsePagination($, page);
    return { items, pagination };
  }

  public parseSchedule(html: string): ScheduleDayGroup[] {
    const $ = cheerio.load(html);
    const schedule: ScheduleDayGroup[] = [];

    $(".bixbox.schedulepage").each((_, el) => {
      const $el = $(el);
      const day = cleanText($el.find(".releases h3").text());
      const animeList: ScheduleDayGroup["animeList"] = [];

      $el.find(".bs").each((__, card) => {
        const $card = $(card);
        const $a = $card.find(".bsx > a").first();
        const url = $a.attr("href") || "";
        const slug = extractSlugFromUrl(url);
        const title = cleanText($card.find(".tt").text()) || cleanText($a.attr("title"));
        const poster = imgOf($, $card);
        const currentEpisode = cleanText($card.find(".epx").text());

        if (title && slug) {
          animeList.push({
            title,
            slug,
            ...(poster ? { poster } : {}),
            ...(currentEpisode ? { currentEpisode } : {}),
          });
        }
      });

      if (day) {
        schedule.push({ day, animeList });
      }
    });

    return schedule;
  }

  public parseGenres(html: string): GenreItem[] {
    const $ = cheerio.load(html);
    const genres: GenreItem[] = [];

    $("ul.genre li a, .genxed a").each((_, el) => {
      const $a = $(el);
      const name = cleanText($a.text());
      const slug = extractSlugFromUrl($a.attr("href"));
      if (name && slug) {
        genres.push({ name, slug });
      }
    });

    return genres;
  }

  public parseDetail(html: string, slug: string): MediaDetailData {
    const $ = cheerio.load(html);
    const title = cleanText($("h1.entry-title").text());
    const japaneseTitle = cleanText($(".alter").text());
    const poster = pickImageUrl(($(".thumb img").first().attr() as Record<string, string | undefined>) ?? {});
    const rating = cleanText($(".rating strong").text()).replace(/^rating\s*/i, "");

    const infoMap: Record<string, string> = {};
    $(".info-content .spe span").each((_, el) => {
      const text = cleanText($(el).text());
      const idx = text.indexOf(":");
      if (idx !== -1) {
        const k = cleanText(text.slice(0, idx)).toLowerCase();
        const v = cleanText(text.slice(idx + 1));
        infoMap[k] = v;
      }
    });

    const genres: GenreItem[] = [];
    $(".genxed a").each((_, el) => {
      const name = cleanText($(el).text());
      const gSlug = extractSlugFromUrl($(el).attr("href"));
      if (name && gSlug) {
        genres.push({ name, slug: gSlug });
      }
    });

    const synopsis = cleanText($(".entry-content[itemprop='description']").text()) || "Sinopsis tidak tersedia.";

    const episodes: EpisodeSummary[] = [];
    $(".eplister ul li").each((_, li) => {
      const $li = $(li);
      const $a = $li.find("a").first();
      const epSlug = extractSlugFromUrl($a.attr("href"));
      const epNumText = cleanText($li.find(".epl-num").text());
      const epTitle = cleanText($li.find(".epl-title").text()) || `Episode ${epNumText}`;
      const releaseDate = cleanText($li.find(".epl-date").text());
      const num = Number(epNumText);

      if (epSlug) {
        episodes.push({
          episodeNumber: Number.isFinite(num) ? num : epNumText,
          title: epTitle,
          slug: epSlug,
          releaseDate,
        });
      }
    });

    const recommendations: MediaCardItem[] = parseBsCards($, $(".relat .listupd"));

    return {
      title,
      japaneseTitle,
      slug,
      poster,
      status: infoMap["status"] || "",
      studio: infoMap["studio"] || "",
      rating,
      producer: infoMap["network"] || "",
      type: infoMap["type"] || "Donghua",
      totalEpisodes: infoMap["episodes"] || "",
      duration: infoMap["duration"] || "",
      releaseDate: infoMap["released"] || "",
      synopsis,
      genres,
      batch: null,
      episodes,
      recommendations,
    };
  }

  public parseEpisodeDetail(html: string, slug: string): EpisodeDetailData {
    const $ = cheerio.load(html);
    const title = cleanText($("h1.entry-title").text());
    const animeTitle = cleanText($(".ts-breadcrumb a").eq(1).text()) || title;
    const animeSlug = extractSlugFromUrl($(".ts-breadcrumb a").eq(1).attr("href")) || null;
    const defaultStreamUrl = $("#pembed iframe, .player-embed iframe").attr("src") || null;

    const prevHref = $(".naveps .nvs a[rel='prev']").attr("href");
    const nextHref = $(".naveps .nvs a[rel='next']").attr("href");

    const servers: StreamQualityGroup["servers"] = [];
    $("select.mirror option").each((_, opt) => {
      const $opt = $(opt);
      const val = ($opt.attr("value") || "").trim();
      const name = cleanText($opt.text());
      if (val && name && !/select/i.test(name)) {
        servers.push({
          serverId: encodeBase64Url(val),
          name,
        });
      }
    });

    const downloads: DownloadQualityGroup[] = [];
    $(".soraddlx .soraurlx").each((_, el) => {
      const $el = $(el);
      const quality = cleanText($el.find("strong").text());
      const links: DownloadLinkItem[] = [];
      $el.find("a").each((__, a) => {
        const provider = cleanText($(a).text());
        const url = $(a).attr("href") || "";
        if (provider && url) links.push({ provider, url });
      });
      if (quality && links.length > 0) {
        downloads.push({ quality, size: "", links });
      }
    });

    return {
      title,
      animeTitle,
      animeSlug,
      slug,
      releaseInfo: cleanText($(".updated").text()),
      defaultStreamUrl,
      navigation: {
        prevEpisodeSlug: prevHref ? extractSlugFromUrl(prevHref) : null,
        nextEpisodeSlug: nextHref ? extractSlugFromUrl(nextHref) : null,
      },
      streamQualities: servers.length > 0 ? [{ quality: "default", servers }] : [],
      downloads,
    };
  }

  public parseBatchDetail(html: string, slug: string): BatchDetailData {
    const $ = cheerio.load(html);
    return {
      title: cleanText($("h1.entry-title").text()) || slug,
      slug,
      poster: pickImageUrl(($(".thumb img").first().attr() as Record<string, string | undefined>) ?? {}),
      downloads: [],
    };
  }

  public parseUnlimited(html: string): UnlimitedIndexGroup[] {
    const $ = cheerio.load(html);
    const groups: UnlimitedIndexGroup[] = [];

    $(".soralist .blix").each((_, el) => {
      const $el = $(el);
      const letter = cleanText($el.find("span a").text());
      const animeList: UnlimitedIndexGroup["animeList"] = [];

      $el.find("ul li a").each((__, a) => {
        const $a = $(a);
        const title = cleanText($a.text());
        const slug = extractSlugFromUrl($a.attr("href"));
        if (title && slug) {
          animeList.push({ title, slug, status: "Donghua" });
        }
      });

      if (letter && animeList.length > 0) {
        groups.push({ letter, animeList });
      }
    });

    return groups;
  }
}

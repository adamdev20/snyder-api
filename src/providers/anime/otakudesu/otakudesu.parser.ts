import { pickImageUrl } from "../../../utils/media";
import * as cheerio from "cheerio";
import type { PaginationMeta } from "../../../types/api";
import type {
  BatchDetailData,
  BatchReference,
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
import { cleanText, encodeBase64Url, extractSlugFromUrl } from "../../../utils/text";

function parsePagination($: cheerio.CheerioAPI, currentPage: number): PaginationMeta {
  const pageNumbers: number[] = [];

  $(".pagination .page-numbers").each((_, el) => {
    const num = Number.parseInt(cleanText($(el).text()), 10);
    if (Number.isFinite(num)) {
      pageNumbers.push(num);
    }
  });

  const hasNextLink = $(".pagination .next.page-numbers").length > 0;
  const maxPage = pageNumbers.length > 0 ? Math.max(...pageNumbers) : currentPage;
  const hasNextPage = hasNextLink || currentPage < maxPage;

  return {
    currentPage,
    hasNextPage,
    nextPage: hasNextPage ? currentPage + 1 : null,
    hasPrevPage: currentPage > 1,
    prevPage: currentPage > 1 ? currentPage - 1 : null,
    totalPages: pageNumbers.length > 0 ? maxPage : null,
  };
}

function parseVenzCards(
  $: cheerio.CheerioAPI,
  container: cheerio.Cheerio<any>,
  defaultStatus?: "Ongoing" | "Completed"
): MediaCardItem[] {
  const items: MediaCardItem[] = [];

  container.find("ul > li").each((_, el) => {
    const $el = $(el);
    const linkEl = $el.find(".thumb a").first();
    const url = linkEl.attr("href") || "";
    const slug = extractSlugFromUrl(url);
    const title = cleanText($el.find(".jdlflm").text());
    const poster = pickImageUrl((($el.find(".thumbz img")).first().attr() as Record<string, string | undefined>) ?? {});

    const epzText = cleanText($el.find(".epz").text());
    const epztipeText = cleanText($el.find(".epztipe").text());
    const newnomeText = cleanText($el.find(".newnome").text());

    if (!title || !slug) return;

    const isCompletedCard = /episode/i.test(epzText) && !/ep\s*\d+/i.test(epzText);
    const numericRating = /^[0-9.]+$/.test(epztipeText) ? epztipeText : undefined;

    items.push({
      title,
      slug,
      poster,
      ...(isCompletedCard ? { totalEpisodes: epzText } : epzText ? { currentEpisode: epzText } : {}),
      ...(!numericRating && epztipeText ? { releaseDay: epztipeText } : {}),
      ...(numericRating ? { rating: numericRating } : {}),
      ...(newnomeText ? { latestReleaseDate: newnomeText } : {}),
      ...(defaultStatus ? { status: defaultStatus } : {}),
    });
  });

  return items;
}

export class OtakudesuParser {
  public parseHome(html: string): MediaHomeData {
    const $ = cheerio.load(html);
    const venzSections = $(".venz");

    const ongoing = parseVenzCards($, venzSections.eq(0), "Ongoing");
    const completed = parseVenzCards($, venzSections.eq(1), "Completed");

    return { ongoing, completed };
  }

  public parsePaginatedList(
    html: string,
    page: number,
    status: "Ongoing" | "Completed"
  ): { items: MediaCardItem[]; pagination: PaginationMeta } {
    const $ = cheerio.load(html);
    const items = parseVenzCards($, $(".venz").first(), status);
    const pagination = parsePagination($, page);
    return { items, pagination };
  }

  public parseSchedule(html: string): ScheduleDayGroup[] {
    const $ = cheerio.load(html);
    const schedule: ScheduleDayGroup[] = [];

    $(".kgjdwl321").each((_, el) => {
      const $el = $(el);
      const day = cleanText($el.find("h2").text());
      const animeList: ScheduleDayGroup["animeList"] = [];

      $el.find("ul li a").each((__, anchor) => {
        const $a = $(anchor);
        const title = cleanText($a.text());
        const url = $a.attr("href") || "";
        const slug = extractSlugFromUrl(url);
        if (title && slug) {
          animeList.push({ title, slug });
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

    $("ul.genres li a").each((_, el) => {
      const $a = $(el);
      const name = cleanText($a.text());
      const url = $a.attr("href") || "";
      const slug = extractSlugFromUrl(url);
      if (name && slug) {
        genres.push({ name, slug });
      }
    });

    return genres;
  }

  public parseByGenre(
    html: string,
    page: number
  ): { items: MediaCardItem[]; pagination: PaginationMeta } {
    const $ = cheerio.load(html);
    const items: MediaCardItem[] = [];

    $(".col-anime").each((_, el) => {
      const $el = $(el);
      const titleAnchor = $el.find(".col-anime-title a").first();
      const title = cleanText(titleAnchor.text());
      const url = titleAnchor.attr("href") || "";
      const slug = extractSlugFromUrl(url);
      const poster = pickImageUrl((($el.find(".col-anime-cover img")).first().attr() as Record<string, string | undefined>) ?? {});
      const rating = cleanText($el.find(".col-anime-rating").text());
      const totalEpisodes = cleanText($el.find(".col-anime-eps").text());
      const latestReleaseDate = cleanText($el.find(".col-anime-date").text());

      const genres: string[] = [];
      $el.find(".col-anime-genre a").each((__, g) => {
        const gName = cleanText($(g).text());
        if (gName) genres.push(gName);
      });

      if (title && slug) {
        items.push({
          title,
          slug,
          poster,
          ...(rating ? { rating } : {}),
          ...(totalEpisodes ? { totalEpisodes } : {}),
          ...(latestReleaseDate ? { latestReleaseDate } : {}),
          ...(genres.length > 0 ? { genres } : {}),
        });
      }
    });

    const pagination = parsePagination($, page);
    return { items, pagination };
  }

  public parseSearch(html: string): MediaCardItem[] {
    const $ = cheerio.load(html);
    const results: MediaCardItem[] = [];

    $("ul.chivsrc > li").each((_, el) => {
      const $el = $(el);
      const titleAnchor = $el.find("h2 a").first();
      const title = cleanText(titleAnchor.text());
      const url = titleAnchor.attr("href") || "";
      const slug = extractSlugFromUrl(url);
      const poster = pickImageUrl((($el.find("img")).first().attr() as Record<string, string | undefined>) ?? {});

      const genres: string[] = [];
      let status = "";
      let rating = "";

      $el.find(".set").each((__, setEl) => {
        const text = cleanText($(setEl).text());
        if (text.toLowerCase().startsWith("genres")) {
          $(setEl)
            .find("a")
            .each((___, gEl) => {
              const gName = cleanText($(gEl).text());
              if (gName) genres.push(gName);
            });
        } else if (text.toLowerCase().startsWith("status")) {
          status = cleanText(text.replace(/^status\s*:\s*/i, ""));
        } else if (text.toLowerCase().startsWith("rating")) {
          rating = cleanText(text.replace(/^rating\s*:\s*/i, ""));
        }
      });

      if (title && slug) {
        results.push({
          title,
          slug,
          poster,
          ...(status ? { status } : {}),
          ...(rating ? { rating } : {}),
          ...(genres.length > 0 ? { genres } : {}),
        });
      }
    });

    return results;
  }

  public parseDetail(html: string, slug: string): MediaDetailData {
    const $ = cheerio.load(html);

    const poster = pickImageUrl((($(".fotoanime img")).first().attr() as Record<string, string | undefined>) ?? {});
    const infoMap: Record<string, string> = {};
    const genres: GenreItem[] = [];

    $(".infozingle p").each((_, el) => {
      const $p = $(el);
      const rawText = cleanText($p.text());
      const colonIdx = rawText.indexOf(":");
      if (colonIdx !== -1) {
        const key = cleanText(rawText.slice(0, colonIdx)).toLowerCase();
        const val = cleanText(rawText.slice(colonIdx + 1));
        infoMap[key] = val;
      }

      if (rawText.toLowerCase().startsWith("genre")) {
        $p.find("a").each((__, aEl) => {
          const name = cleanText($(aEl).text());
          const url = $(aEl).attr("href") || "";
          const gSlug = extractSlugFromUrl(url);
          if (name && gSlug) {
            genres.push({ name, slug: gSlug });
          }
        });
      }
    });

    const synopsisParagraphs: string[] = [];
    $(".sinopc p").each((_, el) => {
      const text = cleanText($(el).text());
      if (text) synopsisParagraphs.push(text);
    });

    let batch: BatchReference | null = null;
    const episodes: EpisodeSummary[] = [];

    $(".episodelist").each((_, listEl) => {
      const $list = $(listEl);
      const heading = cleanText($list.find(".monktit").text()).toLowerCase();

      if (heading.includes("batch")) {
        const batchAnchor = $list.find("ul li a").first();
        const bTitle = cleanText(batchAnchor.text());
        const bUrl = batchAnchor.attr("href") || "";
        const bSlug = extractSlugFromUrl(bUrl);
        if (bTitle && bSlug) {
          batch = { title: bTitle, slug: bSlug };
        }
      } else if (heading.includes("episode")) {
        $list.find("ul li").each((__, liEl) => {
          const $li = $(liEl);
          const $a = $li.find("a").first();
          const epTitle = cleanText($a.text());
          const epUrl = $a.attr("href") || "";
          const epSlug = extractSlugFromUrl(epUrl);
          const releaseDate = cleanText($li.find(".zeebr").text());
          const epMatch = epTitle.match(/episode\s+(\d+(?:\.\d+)?)/i);
          const parsedNum = epMatch?.[1] ? Number(epMatch[1]) : epTitle;

          if (epTitle && epSlug) {
            episodes.push({
              episodeNumber: Number.isFinite(parsedNum) ? parsedNum : epTitle,
              title: epTitle,
              slug: epSlug,
              releaseDate,
            });
          }
        });
      }
    });

    const recommendations: MediaCardItem[] = [];
    $(".isi-recommend-anime-series .isi-konten").each((_, recEl) => {
      const $rec = $(recEl);
      const $a = $rec.find(".judul-anime a").first();
      const rTitle = cleanText($a.text());
      const rUrl = $a.attr("href") || "";
      const rSlug = extractSlugFromUrl(rUrl);
      const rPoster = pickImageUrl((($rec.find("img")).first().attr() as Record<string, string | undefined>) ?? {});

      if (rTitle && rSlug) {
        recommendations.push({
          title: rTitle,
          slug: rSlug,
          poster: rPoster,
        });
      }
    });

    return {
      title: infoMap["judul"] || cleanText($(".jdlrx h1").text()),
      japaneseTitle: infoMap["japanese"] || "",
      slug,
      poster,
      status: infoMap["status"] || "",
      studio: infoMap["studio"] || "",
      rating: infoMap["skor"] || "",
      producer: infoMap["produser"] || "",
      type: infoMap["tipe"] || "",
      totalEpisodes: infoMap["total episode"] || "",
      duration: infoMap["durasi"] || "",
      releaseDate: infoMap["tanggal rilis"] || "",
      synopsis: synopsisParagraphs.join("\n\n"),
      genres,
      batch,
      episodes,
      recommendations,
    };
  }

  public parseEpisodeDetail(html: string, slug: string): EpisodeDetailData {
    const $ = cheerio.load(html);

    // Tema Otakudesu dapat mengubah wrapper judul; gunakan selector berlapis.
    const title = cleanText(
      $(".venutama h1.posttl, .venutama h1, h1.posttl, h1.entry-title").first().text()
    );
    const animeTitle = cleanText(title.replace(/episode\s+\d+.*$/i, ""));
    const releaseInfo = cleanText($(".kategoz").text());
    const defaultStreamUrl = $("#embed_holder iframe").attr("src") || null;

    let animeSlug: string | null = null;
    let prevEpisodeSlug: string | null = null;
    let nextEpisodeSlug: string | null = null;

    $(".flir a").each((_, el) => {
      const $a = $(el);
      const text = cleanText($a.text()).toLowerCase();
      const href = $a.attr("href") || "";
      const extracted = extractSlugFromUrl(href);

      if (!extracted) return;

      if (text.includes("see all") || text.includes("semua episode")) {
        animeSlug = extracted;
      } else if (text.includes("previous") || text.includes("sebelumnya")) {
        prevEpisodeSlug = extracted;
      } else if (text.includes("next") || text.includes("selanjutnya")) {
        nextEpisodeSlug = extracted;
      }
    });

    const streamQualities: StreamQualityGroup[] = [];
    $(".mirrorstream ul").each((_, ulEl) => {
      const $ul = $(ulEl);
      const classAttr = $ul.attr("class") || "";
      const qualityMatch = classAttr.match(/m(\d+p)/i);
      const quality = qualityMatch?.[1] || "default";
      const servers: StreamQualityGroup["servers"] = [];

      $ul.find("li a").each((__, aEl) => {
        const $a = $(aEl);
        const name = cleanText($a.text());
        const dataContent = $a.attr("data-content") || "";

        if (name && dataContent) {
          servers.push({
            serverId: encodeBase64Url(dataContent),
            name,
          });
        }
      });

      if (servers.length > 0) {
        const existing = streamQualities.find((q) => q.quality === quality);
        if (existing) {
          existing.servers.push(...servers);
        } else {
          streamQualities.push({ quality, servers });
        }
      }
    });

    const downloads: DownloadQualityGroup[] = [];
    $(".download ul li").each((_, liEl) => {
      const $li = $(liEl);
      const quality = cleanText($li.find("strong").text());
      const size = cleanText($li.find("i").text());
      const links: DownloadLinkItem[] = [];

      $li.find("a").each((__, aEl) => {
        const $a = $(aEl);
        const provider = cleanText($a.text());
        const url = $a.attr("href") || "";
        if (provider && url) {
          links.push({ provider, url });
        }
      });

      if (quality || links.length > 0) {
        downloads.push({ quality, size, links });
      }
    });

    return {
      title,
      animeTitle: animeTitle || title,
      animeSlug,
      slug,
      releaseInfo,
      defaultStreamUrl,
      navigation: {
        prevEpisodeSlug,
        nextEpisodeSlug,
      },
      streamQualities,
      downloads,
    };
  }

  public extractAjaxActions(html: string): { nonceAction: string; streamAction: string } {
    const matches = html.match(/action\s*:\s*["']([a-zA-Z0-9_-]+)["']/g) || [];
    const actions = matches
      .map((item) => item.replace(/action\s*:\s*["']|["']/g, ""))
      .filter(Boolean);

    return {
      nonceAction: actions[1] || "aa1208d27f29ca340c92c66d1926f13f",
      streamAction: actions[0] || "2a3505c93b0035d3f455df82bf976b84",
    };
  }

  public parseEmbedIframeHtml(html: string): string {
    const $ = cheerio.load(html);
    return $("iframe").attr("src") || "";
  }

  public parseBatchDetail(html: string, slug: string): BatchDetailData {
    const $ = cheerio.load(html);
    const title = cleanText($(".jdlrx h1").text()) || cleanText($(".venutama h1").text());
    const poster = pickImageUrl((($(".imganime img")).first().attr() as Record<string, string | undefined>) ?? {}) ||
      pickImageUrl((($(".fotoanime img")).first().attr() as Record<string, string | undefined>) ?? {});

    const downloads: DownloadQualityGroup[] = [];
    $(".batchlink ul li, .download ul li").each((_, liEl) => {
      const $li = $(liEl);
      const quality = cleanText($li.find("strong").text());
      const size = cleanText($li.find("i").text());
      const links: DownloadLinkItem[] = [];

      $li.find("a").each((__, aEl) => {
        const $a = $(aEl);
        const provider = cleanText($a.text());
        const url = $a.attr("href") || "";
        if (provider && url) {
          links.push({ provider, url });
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
      downloads,
    };
  }

  public parseUnlimited(html: string): UnlimitedIndexGroup[] {
    const $ = cheerio.load(html);
    const groups: UnlimitedIndexGroup[] = [];

    $(".bariskelom").each((_, el) => {
      const $el = $(el);
      const letter = cleanText($el.find(".barispenz a").text());
      const animeList: UnlimitedIndexGroup["animeList"] = [];

      $el.find(".jdlbar ul li a.hodebgst").each((__, aEl) => {
        const $a = $(aEl);
        const rawText = cleanText($a.text());
        const url = $a.attr("href") || "";
        const slug = extractSlugFromUrl(url);

        const isOngoing = /on-?going/i.test(rawText);
        const cleanTitle = cleanText(rawText.replace(/\(\s*on-?going\s*\)/i, ""));

        if (cleanTitle && slug) {
          animeList.push({
            title: cleanTitle,
            slug,
            status: isOngoing ? "Ongoing" : "Completed",
          });
        }
      });

      if (letter && animeList.length > 0) {
        groups.push({ letter, animeList });
      }
    });

    return groups;
  }
}

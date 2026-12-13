import * as cheerio from "cheerio";
import type { ProviderUrls, RuntimeConfig } from "../../../config/env";
import { EdgeCacheManager, type CacheResult } from "../../../core/cache-manager";
import { ScraperError } from "../../../core/error-handler";
import { fetchFromProviderMirrors } from "../../../core/http-client";
import type { MediaCategory } from "../../../types/api";
import type {
  BatchDetailData,
  EpisodeDetailData,
  GenreItem,
  MediaCardItem,
  MediaDetailData,
  MediaHomeData,
  ScheduleDayGroup,
  StreamServerUrlData,
  UnlimitedIndexGroup,
} from "../../../types/media";
import { decodeBase64Url } from "../../../utils/text";
import type { MediaProvider, PaginatedMediaResult } from "../../media-provider.interface";
import { AnichinParser } from "./anichin.parser";

export class AnichinAdapter implements MediaProvider {
  public readonly name = "anichin";
  public readonly category: MediaCategory = "donghua";

  private readonly urls: ProviderUrls;
  private readonly timeoutMs: number;
  private readonly ttl: RuntimeConfig["cacheTtl"];
  private readonly cache: EdgeCacheManager;
  private readonly parser: AnichinParser;

  constructor(config: RuntimeConfig) {
    this.urls = config.anichin;
    this.timeoutMs = config.requestTimeoutMs;
    this.ttl = config.cacheTtl;
    this.cache = new EdgeCacheManager("donghua:anichin");
    this.parser = new AnichinParser();
  }

  private async fetchPage(path: string): Promise<string> {
    const { html } = await fetchFromProviderMirrors(this.urls, path, {
      timeoutMs: this.timeoutMs,
      retries: 2,
      provider: this.name,
    });
    return html;
  }

  /** Coba beberapa path berurutan; lanjut ke path berikutnya hanya jika 404. */
  private async fetchFirst(paths: string[]): Promise<string> {
    let last: unknown;
    for (const path of paths) {
      try {
        return await this.fetchPage(path);
      } catch (error) {
        last = error;
        if (!(error instanceof ScraperError && error.statusCode === 404)) throw error;
      }
    }
    throw last;
  }

  private listPaths(page: number, query: string): string[] {
    return [`/anime/?page=${page}&${query}`, `/seri/?page=${page}&${query}`];
  }

  public async getHome(): Promise<CacheResult<MediaHomeData>> {
    return this.cache.getOrSet("home", this.ttl.short, async () => {
      const html = await this.fetchPage("/");
      const home = this.parser.parseHome(html);

      // Daftar "completed" di beranda hanya beberapa item -> ambil dari halaman daftar.
      try {
        const completedHtml = await this.fetchFirst(this.listPaths(1, "status=completed&order=update"));
        const completed = this.parser.parseList(completedHtml, 1).items;
        if (completed.length > 0) home.completed = completed;
      } catch {
        /* abaikan: pakai hasil dari beranda */
      }

      if (home.ongoing.length === 0 && home.completed.length === 0) {
        throw new ScraperError({
          code: "PARSE_EMPTY_RESULT",
          message: "Failed to parse home lists; upstream HTML structure may have changed",
          statusCode: 502,
          category: this.category,
          provider: this.name,
        });
      }
      return home;
    });
  }

  public async getOngoing(page = 1): Promise<CacheResult<PaginatedMediaResult>> {
    const safePage = Math.max(1, page);
    return this.cache.getOrSet(`ongoing:p${safePage}`, this.ttl.short, async () => {
      const html = await this.fetchFirst(this.listPaths(safePage, "status=ongoing&order=update"));
      return this.parser.parseList(html, safePage);
    });
  }

  public async getCompleted(page = 1): Promise<CacheResult<PaginatedMediaResult>> {
    const safePage = Math.max(1, page);
    return this.cache.getOrSet(`completed:p${safePage}`, this.ttl.long, async () => {
      const html = await this.fetchFirst(this.listPaths(safePage, "status=completed&order=update"));
      return this.parser.parseList(html, safePage);
    });
  }

  public async getSchedule(): Promise<CacheResult<ScheduleDayGroup[]>> {
    return this.cache.getOrSet("schedule", this.ttl.short * 3, async () => {
      const html = await this.fetchPage("/schedule/");
      return this.parser.parseSchedule(html);
    });
  }

  public async getGenres(): Promise<CacheResult<GenreItem[]>> {
    return this.cache.getOrSet("genres", this.ttl.long, async () => {
      const html = await this.fetchFirst(["/anime/", "/seri/"]);
      return this.parser.parseGenres(html);
    });
  }

  public async getByGenre(slug: string, page = 1): Promise<CacheResult<PaginatedMediaResult>> {
    const safePage = Math.max(1, page);
    const cleanSlug = slug.trim().toLowerCase();
    return this.cache.getOrSet(`genre:${cleanSlug}:p${safePage}`, this.ttl.medium, async () => {
      const path =
        safePage === 1
          ? `/genres/${encodeURIComponent(cleanSlug)}/`
          : `/genres/${encodeURIComponent(cleanSlug)}/page/${safePage}/`;
      const html = await this.fetchPage(path);
      return this.parser.parseList(html, safePage);
    });
  }

  public async getRank(page = 1): Promise<CacheResult<PaginatedMediaResult>> {
    const safePage = Math.max(1, page);
    return this.cache.getOrSet(`rank:p${safePage}`, this.ttl.long, async () => {
      const html = await this.fetchFirst(this.listPaths(safePage, "order=popular"));
      return this.parser.parseList(html, safePage);
    });
  }

  public async search(keyword: string): Promise<CacheResult<MediaCardItem[]>> {
    const trimmed = keyword.trim();
    if (!trimmed) {
      throw new ScraperError({
        code: "INVALID_QUERY",
        message: "Search query parameter cannot be empty",
        statusCode: 400,
        category: this.category,
        provider: this.name,
      });
    }
    return this.cache.getOrSet(`search:${trimmed.toLowerCase()}`, this.ttl.short, async () => {
      const html = await this.fetchPage(`/?s=${encodeURIComponent(trimmed)}`);
      return this.parser.parseList(html, 1).items;
    });
  }

  public async getDetail(slug: string): Promise<CacheResult<MediaDetailData>> {
    const cleanSlug = slug.trim();
    return this.cache.getOrSet(`detail:${cleanSlug}`, this.ttl.medium, async () => {
      const enc = encodeURIComponent(cleanSlug);
      let detail: MediaDetailData | null = null;
      let lastError: unknown;
      for (const path of [`/${enc}/`, `/anime/${enc}/`, `/seri/${enc}/`]) {
        try {
          const html = await this.fetchPage(path);
          const parsed = this.parser.parseDetail(html, cleanSlug);
          if (parsed.title && parsed.episodes.length + parsed.genres.length > 0) {
            detail = parsed;
            break;
          }
        } catch (error) {
          lastError = error;
          if (!(error instanceof ScraperError && error.statusCode === 404)) throw error;
        }
      }
      if (!detail) {
        if (lastError instanceof ScraperError && lastError.statusCode !== 404) throw lastError;
        throw new ScraperError({
          code: "MEDIA_NOT_FOUND",
          message: `Donghua detail not found for slug '${cleanSlug}'`,
          statusCode: 404,
          category: this.category,
          provider: this.name,
        });
      }
      return detail;
    });
  }

  public async getEpisodeDetail(slug: string): Promise<CacheResult<EpisodeDetailData>> {
    const cleanSlug = slug.trim();
    return this.cache.getOrSet(`episode:${cleanSlug}`, this.ttl.medium, async () => {
      const html = await this.fetchPage(`/${encodeURIComponent(cleanSlug)}/`);
      const ep = this.parser.parseEpisodeDetail(html, cleanSlug);
      if (!ep.title) {
        throw new ScraperError({
          code: "EPISODE_NOT_FOUND",
          message: `Donghua episode not found for slug '${cleanSlug}'`,
          statusCode: 404,
          category: this.category,
          provider: this.name,
        });
      }
      return ep;
    });
  }

  public async getStreamServerUrl(serverId: string): Promise<CacheResult<StreamServerUrlData>> {
    const cleanId = serverId.trim();
    return this.cache.getOrSet(`server:${cleanId}`, this.ttl.long, async () => {
      try {
        const decodedEmbedHtml = atob(decodeBase64Url(cleanId));
        const $ = cheerio.load(decodedEmbedHtml);
        const streamUrl = $("iframe").attr("src") || "";
        if (!streamUrl) {
          throw new Error("Missing iframe src");
        }
        return { serverId: cleanId, streamUrl };
      } catch {
        throw new ScraperError({
          code: "INVALID_SERVER_ID",
          message: "Could not decode stream embed URL from serverId",
          statusCode: 400,
          category: this.category,
          provider: this.name,
        });
      }
    });
  }

  public async getBatchDetail(slug: string): Promise<CacheResult<BatchDetailData>> {
    const cleanSlug = slug.trim();
    return this.cache.getOrSet(`batch:${cleanSlug}`, this.ttl.long, async () => {
      const html = await this.fetchPage(`/${encodeURIComponent(cleanSlug)}/`);
      return this.parser.parseBatchDetail(html, cleanSlug);
    });
  }

  public async getUnlimited(): Promise<CacheResult<UnlimitedIndexGroup[]>> {
    return this.cache.getOrSet("unlimited", this.ttl.long, async () => {
      const html = await this.fetchFirst(["/anime/list-mode/", "/seri/list-mode/"]);
      return this.parser.parseUnlimited(html);
    });
  }
}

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

  public async getHome(): Promise<CacheResult<MediaHomeData>> {
    return this.cache.getOrSet("home", this.ttl.short, async () => {
      const html = await this.fetchPage("/");
      return this.parser.parseHome(html);
    });
  }

  public async getOngoing(page = 1): Promise<CacheResult<PaginatedMediaResult>> {
    const safePage = Math.max(1, page);
    return this.cache.getOrSet(`ongoing:p${safePage}`, this.ttl.short, async () => {
      const html = await this.fetchPage(`/seri/?page=${safePage}&status=ongoing&order=update`);
      return this.parser.parseList(html, safePage);
    });
  }

  public async getCompleted(page = 1): Promise<CacheResult<PaginatedMediaResult>> {
    const safePage = Math.max(1, page);
    return this.cache.getOrSet(`completed:p${safePage}`, this.ttl.long, async () => {
      const html = await this.fetchPage(`/seri/?page=${safePage}&status=completed&order=update`);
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
      const html = await this.fetchPage("/seri/");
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
      const html = await this.fetchPage(`/seri/?page=${safePage}&order=popular`);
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
      const html = await this.fetchPage(`/seri/${encodeURIComponent(cleanSlug)}/`);
      const detail = this.parser.parseDetail(html, cleanSlug);
      if (!detail.title) {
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
      const html = await this.fetchPage("/seri/list-mode/");
      return this.parser.parseUnlimited(html);
    });
  }
}

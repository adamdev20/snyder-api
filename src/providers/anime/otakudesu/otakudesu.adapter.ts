import type { ProviderUrls, RuntimeConfig } from "../../../config/env";
import { EdgeCacheManager, type CacheResult } from "../../../core/cache-manager";
import { ScraperError } from "../../../core/error-handler";
import { fetchFromProviderMirrors, fetchWithRetry } from "../../../core/http-client";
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
import { OtakudesuNormalizer } from "./otakudesu.normalizer";
import { OtakudesuParser } from "./otakudesu.parser";

export class OtakudesuAdapter implements MediaProvider {
  public readonly name = "otakudesu";
  public readonly category: MediaCategory = "anime";

  private readonly urls: ProviderUrls;
  private readonly timeoutMs: number;
  private readonly ttl: RuntimeConfig["cacheTtl"];
  private readonly cache: EdgeCacheManager;
  private readonly parser: OtakudesuParser;
  private readonly normalizer: OtakudesuNormalizer;

  constructor(config: RuntimeConfig) {
    this.urls = config.otakudesu;
    this.timeoutMs = config.requestTimeoutMs;
    this.ttl = config.cacheTtl;
    this.cache = new EdgeCacheManager("anime:otakudesu");
    this.parser = new OtakudesuParser();
    this.normalizer = new OtakudesuNormalizer();
  }

  private async fetchPage(path: string): Promise<{ html: string; activeBaseUrl: string }> {
    return fetchFromProviderMirrors(this.urls, path, {
      timeoutMs: this.timeoutMs,
      retries: 2,
      provider: this.name,
    });
  }

  public async getHome(): Promise<CacheResult<MediaHomeData>> {
    return this.cache.getOrSet("home", this.ttl.short, async () => {
      const { html } = await this.fetchPage("/");
      const parsed = this.parser.parseHome(html);

      if (parsed.ongoing.length === 0 && parsed.completed.length === 0) {
        throw new ScraperError({
          code: "PARSE_EMPTY_RESULT",
          message: "Failed to parse home lists; upstream HTML structure may have changed",
          statusCode: 502,
          category: this.category,
          provider: this.name,
        });
      }

      return this.normalizer.normalizeHome(parsed);
    });
  }

  public async getOngoing(page = 1): Promise<CacheResult<PaginatedMediaResult>> {
    const safePage = Math.max(1, page);
    return this.cache.getOrSet(`ongoing:p${safePage}`, this.ttl.short, async () => {
      const path = safePage === 1 ? "/ongoing-anime/" : `/ongoing-anime/page/${safePage}/`;
      const { html } = await this.fetchPage(path);
      const parsed = this.parser.parsePaginatedList(html, safePage, "Ongoing");
      return {
        items: this.normalizer.normalizeCardList(parsed.items),
        pagination: parsed.pagination,
      };
    });
  }

  public async getCompleted(page = 1): Promise<CacheResult<PaginatedMediaResult>> {
    const safePage = Math.max(1, page);
    return this.cache.getOrSet(`completed:p${safePage}`, this.ttl.long, async () => {
      const path = safePage === 1 ? "/complete-anime/" : `/complete-anime/page/${safePage}/`;
      const { html } = await this.fetchPage(path);
      const parsed = this.parser.parsePaginatedList(html, safePage, "Completed");
      return {
        items: this.normalizer.normalizeCardList(parsed.items),
        pagination: parsed.pagination,
      };
    });
  }

  public async getSchedule(): Promise<CacheResult<ScheduleDayGroup[]>> {
    return this.cache.getOrSet("schedule", this.ttl.short * 3, async () => {
      const { html } = await this.fetchPage("/jadwal-rilis/");
      const parsed = this.parser.parseSchedule(html);
      return this.normalizer.normalizeSchedule(parsed);
    });
  }

  public async getGenres(): Promise<CacheResult<GenreItem[]>> {
    return this.cache.getOrSet("genres", this.ttl.long, async () => {
      const { html } = await this.fetchPage("/genre-list/");
      const parsed = this.parser.parseGenres(html);
      return this.normalizer.normalizeGenres(parsed);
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
      const { html } = await this.fetchPage(path);
      const parsed = this.parser.parseByGenre(html, safePage);
      return {
        items: this.normalizer.normalizeCardList(parsed.items),
        pagination: parsed.pagination,
      };
    });
  }

  public async getRank(page = 1): Promise<CacheResult<PaginatedMediaResult>> {
    const safePage = Math.max(1, page);
    return this.cache.getOrSet(`rank:p${safePage}`, this.ttl.long, async () => {
      const path = safePage === 1 ? "/complete-anime/" : `/complete-anime/page/${safePage}/`;
      const { html } = await this.fetchPage(path);
      const parsed = this.parser.parsePaginatedList(html, safePage, "Completed");
      const sorted = [...parsed.items].sort((a, b) => {
        const ra = Number.parseFloat(a.rating || "0") || 0;
        const rb = Number.parseFloat(b.rating || "0") || 0;
        return rb - ra;
      });
      return {
        items: this.normalizer.normalizeCardList(sorted),
        pagination: parsed.pagination,
      };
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
      const { html } = await this.fetchPage(`/?s=${encodeURIComponent(trimmed)}&post_type=anime`);
      const parsed = this.parser.parseSearch(html);
      return this.normalizer.normalizeCardList(parsed);
    });
  }

  public async getDetail(slug: string): Promise<CacheResult<MediaDetailData>> {
    const cleanSlug = slug.trim();
    return this.cache.getOrSet(`detail:${cleanSlug}`, this.ttl.medium, async () => {
      const { html } = await this.fetchPage(`/anime/${encodeURIComponent(cleanSlug)}/`);
      const parsed = this.parser.parseDetail(html, cleanSlug);

      if (!parsed.title) {
        throw new ScraperError({
          code: "MEDIA_NOT_FOUND",
          message: `Anime detail not found for slug '${cleanSlug}'`,
          statusCode: 404,
          category: this.category,
          provider: this.name,
        });
      }

      return this.normalizer.normalizeDetail(parsed);
    });
  }

  public async getEpisodeDetail(slug: string): Promise<CacheResult<EpisodeDetailData>> {
    const cleanSlug = slug.trim();
    return this.cache.getOrSet(`episode:${cleanSlug}`, this.ttl.medium, async () => {
      const { html } = await this.fetchPage(`/episode/${encodeURIComponent(cleanSlug)}/`);
      const parsed = this.parser.parseEpisodeDetail(html, cleanSlug);

      if (!parsed.title) {
        throw new ScraperError({
          code: "EPISODE_NOT_FOUND",
          message: `Episode detail not found for slug '${cleanSlug}'`,
          statusCode: 404,
          category: this.category,
          provider: this.name,
        });
      }

      return this.normalizer.normalizeEpisodeDetail(parsed);
    });
  }

  public async getStreamServerUrl(serverId: string): Promise<CacheResult<StreamServerUrlData>> {
    const cleanId = serverId.trim();

    return this.cache.getOrSet(`server:${cleanId}`, this.ttl.long, async () => {
      let decodedJson: { id?: number | string; i?: number | string; q?: string };

      try {
        const raw = decodeBase64Url(cleanId);
        decodedJson = JSON.parse(raw);
      } catch {
        throw new ScraperError({
          code: "INVALID_SERVER_ID",
          message: "Malformed serverId token",
          statusCode: 400,
          category: this.category,
          provider: this.name,
        });
      }

      if (decodedJson.id === undefined || decodedJson.i === undefined || !decodedJson.q) {
        throw new ScraperError({
          code: "INVALID_SERVER_PAYLOAD",
          message: "serverId payload is missing required mirror fields (id, i, q)",
          statusCode: 400,
          category: this.category,
          provider: this.name,
        });
      }

      const { html: homeHtml, activeBaseUrl } = await this.fetchPage("/");
      const ajaxUrl = `${activeBaseUrl}/wp-admin/admin-ajax.php`;
      const { nonceAction, streamAction } = this.parser.extractAjaxActions(homeHtml);

      const nonceResponseText = await fetchWithRetry(ajaxUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "X-Requested-With": "XMLHttpRequest",
          Referer: `${activeBaseUrl}/`,
          Origin: activeBaseUrl,
        },
        body: new URLSearchParams({ action: nonceAction }).toString(),
        timeoutMs: this.timeoutMs,
        retries: 1,
        provider: this.name,
      });

      let nonce = "";
      try {
        const parsedNonce = JSON.parse(nonceResponseText) as { data?: string };
        nonce = parsedNonce.data || "";
      } catch {
        throw new ScraperError({
          code: "UPSTREAM_NONCE_PARSE_FAILED",
          message: "Failed to parse AJAX nonce response from upstream",
          statusCode: 502,
          category: this.category,
          provider: this.name,
        });
      }

      if (!nonce) {
        throw new ScraperError({
          code: "UPSTREAM_NONCE_EMPTY",
          message: "Upstream returned an empty AJAX nonce",
          statusCode: 502,
          category: this.category,
          provider: this.name,
        });
      }

      const streamResponseText = await fetchWithRetry(ajaxUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "X-Requested-With": "XMLHttpRequest",
          Referer: `${activeBaseUrl}/`,
          Origin: activeBaseUrl,
        },
        body: new URLSearchParams({
          id: String(decodedJson.id),
          i: String(decodedJson.i),
          q: String(decodedJson.q),
          nonce,
          action: streamAction,
        }).toString(),
        timeoutMs: this.timeoutMs,
        retries: 1,
        provider: this.name,
      });

      let iframeBase64 = "";
      try {
        const parsedStream = JSON.parse(streamResponseText) as { data?: string };
        iframeBase64 = parsedStream.data || "";
      } catch {
        throw new ScraperError({
          code: "UPSTREAM_STREAM_PARSE_FAILED",
          message: "Failed to parse stream embed response from upstream",
          statusCode: 502,
          category: this.category,
          provider: this.name,
        });
      }

      if (!iframeBase64) {
        throw new ScraperError({
          code: "STREAM_UNAVAILABLE",
          message: "Stream embed URL is unavailable for this serverId",
          statusCode: 404,
          category: this.category,
          provider: this.name,
        });
      }

      const decodedIframeHtml = atob(iframeBase64);
      const streamUrl = this.parser.parseEmbedIframeHtml(decodedIframeHtml);

      if (!streamUrl) {
        throw new ScraperError({
          code: "STREAM_IFRAME_MISSING",
          message: "Could not extract iframe src from upstream embed HTML",
          statusCode: 502,
          category: this.category,
          provider: this.name,
        });
      }

      return {
        serverId: cleanId,
        streamUrl,
      };
    });
  }

  public async getBatchDetail(slug: string): Promise<CacheResult<BatchDetailData>> {
    const cleanSlug = slug.trim();
    return this.cache.getOrSet(`batch:${cleanSlug}`, this.ttl.long, async () => {
      const { html } = await this.fetchPage(`/batch/${encodeURIComponent(cleanSlug)}/`);
      const parsed = this.parser.parseBatchDetail(html, cleanSlug);

      if (!parsed.title && parsed.downloads.length === 0) {
        throw new ScraperError({
          code: "BATCH_NOT_FOUND",
          message: `Batch detail not found for slug '${cleanSlug}'`,
          statusCode: 404,
          category: this.category,
          provider: this.name,
        });
      }

      return this.normalizer.normalizeBatchDetail(parsed);
    });
  }

  public async getUnlimited(): Promise<CacheResult<UnlimitedIndexGroup[]>> {
    return this.cache.getOrSet("unlimited", this.ttl.long, async () => {
      const { html } = await this.fetchPage("/anime-list/");
      const parsed = this.parser.parseUnlimited(html);
      return this.normalizer.normalizeUnlimited(parsed);
    });
  }
}

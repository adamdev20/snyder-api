import type { RuntimeConfig } from "../../../config/env";
import { EdgeCacheManager, type CacheResult } from "../../../core/cache-manager";
import { ScraperError } from "../../../core/error-handler";
import type { MediaCategory, PaginationMeta } from "../../../types/api";
import type {
  BatchDetailData,
  EpisodeDetailData,
  EpisodeSummary,
  GenreItem,
  MediaCardItem,
  MediaDetailData,
  MediaHomeData,
  ScheduleDayGroup,
  StreamQualityGroup,
  StreamServerUrlData,
  UnlimitedIndexGroup,
} from "../../../types/media";
import { absolutizeUrl, deriveSeriesSlug, extractEpisodeNumber } from "../../../utils/media";
import { decodeBase64Url, encodeBase64Url } from "../../../utils/text";
import type { MediaProvider, PaginatedMediaResult } from "../../media-provider.interface";

type Raw = Record<string, any>;

const str = (v: unknown): string => (v === undefined || v === null ? "" : String(v)).replace(/\s+/g, " ").trim();

function lastSegment(href: unknown): string {
  if (typeof href !== "string" || !href) return "";
  const parts = href.split("?")[0]!.replace(/\/+$/, "").split("/");
  return parts[parts.length - 1] || "";
}

function firstObjectArray(d: unknown, preferred: string[] = []): Raw[] {
  if (Array.isArray(d)) return d as Raw[];
  if (!d || typeof d !== "object") return [];
  const obj = d as Raw;
  for (const key of preferred) {
    if (Array.isArray(obj[key])) return obj[key] as Raw[];
  }
  for (const value of Object.values(obj)) {
    if (Array.isArray(value) && value.length > 0 && typeof value[0] === "object") return value as Raw[];
  }
  return [];
}

function pickPoster(it: Raw): string {
  for (const c of [it.poster, it.thumb, it.thumbnail, it.image, it.img, it.cover, it.poster_url]) {
    const url = typeof c === "string" ? c : c && typeof c === "object" ? str(c.url || c.src || c.large) : "";
    if (url.trim()) return absolutizeUrl(url);
  }
  return "";
}

function toCard(it: Raw): MediaCardItem | null {
  const rawSlug = str(it.slug || it.donghuaId || it.animeId || it.id) || lastSegment(it.href || it.anichinUrl || it.anichin_url);
  const title = str(it.title || it.name);
  if (!rawSlug || !title) return null;

  const seriesSlug = deriveSeriesSlug(rawSlug);
  const ep = str(it.current_episode || it.currentEpisode || it.episodes || it.episode);
  const epNumber = extractEpisodeNumber(ep);
  const status = str(it.status);

  return {
    title,
    slug: seriesSlug ?? rawSlug,
    poster: pickPoster(it),
    kind: seriesSlug ? "episode" : "series",
    ...(seriesSlug ? { episodeSlug: rawSlug } : {}),
    ...(ep ? { currentEpisode: ep } : {}),
    ...(epNumber ? { episodeNumber: epNumber } : {}),
    ...(status ? { status } : {}),
    ...(it.score || it.rating ? { rating: str(it.score || it.rating) } : {}),
  };
}

function toCards(list: Raw[]): MediaCardItem[] {
  return list.map(toCard).filter((c): c is MediaCardItem => c !== null);
}

function toPagination(p: Raw | undefined, page: number): PaginationMeta {
  const hasNext = Boolean(p?.hasNextPage ?? p?.has_next_page ?? false);
  return {
    currentPage: Number(p?.currentPage ?? p?.current_page ?? page) || page,
    hasNextPage: hasNext,
    nextPage: hasNext ? Number(p?.nextPage ?? p?.next_page ?? page + 1) || page + 1 : null,
    hasPrevPage: page > 1,
    prevPage: page > 1 ? page - 1 : null,
    totalPages: p?.totalPages ?? p?.total_pages ? Number(p?.totalPages ?? p?.total_pages) : null,
  };
}

/** Embed URL langsung -> serverId "u.<base64url>" yang bisa didecode tanpa request tambahan. */
function directServerId(url: string): string {
  return `u.${encodeBase64Url(url)}`;
}

function normalizeServers(d: Raw): StreamQualityGroup[] {
  const raw = d.server?.qualities ?? d.qualities ?? d.mirror ?? d.streaming ?? d.servers ?? [];

  const mapServer = (s: Raw, idx: number) => {
    const url = str(s.url || s.embedUrl || s.src);
    const id = /^https?:\/\//i.test(url) ? directServerId(url) : str(s.serverId || s.id || s.slug) || lastSegment(s.href);
    return { serverId: id, name: str(s.title || s.name || s.server) || `Server ${idx + 1}` };
  };

  if (Array.isArray(raw)) {
    const nested = raw.length > 0 && (Array.isArray(raw[0]?.serverList) || Array.isArray(raw[0]?.servers));
    if (!nested) {
      const servers = raw.map(mapServer).filter((s) => s.serverId);
      return servers.length ? [{ quality: "default", servers }] : [];
    }
    return raw
      .map((q: Raw) => ({
        quality: str(q.title || q.quality) || "default",
        servers: (q.serverList ?? q.servers ?? []).map(mapServer).filter((s: { serverId: string }) => s.serverId),
      }))
      .filter((q) => q.servers.length > 0);
  }

  if (raw && typeof raw === "object") {
    return Object.entries(raw as Raw)
      .map(([quality, list]) => ({
        quality,
        servers: Array.isArray(list) ? list.map(mapServer).filter((s) => s.serverId) : [],
      }))
      .filter((q) => q.servers.length > 0);
  }
  return [];
}

function extractSynopsis(v: unknown): string {
  if (typeof v === "string") return str(v);
  if (v && typeof v === "object" && Array.isArray((v as Raw).paragraphs)) {
    return (v as Raw).paragraphs.map((p: unknown) => str(p)).filter(Boolean).join("\n\n");
  }
  return "";
}

/**
 * Sumber data donghua: Sanka (https://www.sankavollerei.web.id/anime).
 * API JSON yang stabil, dipetakan ke kontrak SnyderStream API yang sama dengan anime.
 */
export class SankaDonghuaProvider implements MediaProvider {
  public readonly name = "sanka";
  public readonly category: MediaCategory = "donghua";

  private readonly base: string;
  private readonly ttl: RuntimeConfig["cacheTtl"];
  private readonly timeoutMs: number;
  private readonly cache = new EdgeCacheManager("donghua:sanka");

  constructor(config: RuntimeConfig) {
    this.base = config.sankaBaseUrl;
    this.ttl = config.cacheTtl;
    this.timeoutMs = config.requestTimeoutMs;
  }

  private async fetchJson(path: string, method: "GET" | "POST" = "GET"): Promise<Raw> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await fetch(`${this.base}${path}`, {
        method,
        headers: { Accept: "application/json", "User-Agent": "snyder-api/1.1 (+https://api.adamsnyder.my.id)" },
        signal: controller.signal,
      });
      const json = (await res.json().catch(() => null)) as Raw | null;
      if (!res.ok || !json || String(json.status).toLowerCase() === "error") {
        throw new ScraperError({
          code: res.status === 404 ? "SOURCE_NOT_FOUND" : "UPSTREAM_HTTP_ERROR",
          message: `Donghua source returned HTTP ${res.status} for ${path}`,
          statusCode: res.status === 404 ? 404 : 502,
          category: this.category,
          provider: this.name,
          details: { status: res.status },
        });
      }
      return json;
    } catch (error) {
      if (error instanceof ScraperError) throw error;
      throw new ScraperError({
        code: "UPSTREAM_FETCH_FAILED",
        message: "Failed to fetch data from donghua source",
        statusCode: 502,
        category: this.category,
        provider: this.name,
        details: { reason: error instanceof Error ? error.message : String(error) },
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private unsupported(what: string): ScraperError {
    return new ScraperError({
      code: "NOT_SUPPORTED",
      message: `${what} is not available for donghua`,
      statusCode: 501,
      category: this.category,
      provider: this.name,
    });
  }

  private async listPage(kind: "ongoing" | "completed", page: number): Promise<PaginatedMediaResult> {
    const json = await this.fetchJson(`/donghua/${kind}/${page}`);
    const d = (json.data ?? json) as Raw;
    const items = toCards(firstObjectArray(d, [`${kind}_donghua`, "donghuaList", "animeList", "list"]));
    return { items, pagination: toPagination((json.pagination ?? d.pagination) as Raw | undefined, page) };
  }

  public getHome(): Promise<CacheResult<MediaHomeData>> {
    return this.cache.getOrSet("home", this.ttl.short, async () => {
      const json = await this.fetchJson("/donghua/home/1");
      const d = (json.data ?? json) as Raw;
      const ongoing = toCards(firstObjectArray(d, ["latest_release", "ongoing", "ongoing_donghua", "donghuaList", "latestRelease"]));
      let completed = toCards(firstObjectArray({ x: d.completed ?? d.completed_donghua ?? d.complete_anime ?? [] }, ["x"]));
      if (completed.length === 0) {
        try {
          completed = (await this.listPage("completed", 1)).items;
        } catch {
          /* beranda tetap dikembalikan tanpa completed */
        }
      }
      if (ongoing.length === 0 && completed.length === 0) {
        throw new ScraperError({
          code: "PARSE_EMPTY_RESULT",
          message: "Donghua source returned no items",
          statusCode: 502,
          category: this.category,
          provider: this.name,
        });
      }
      return { ongoing, completed };
    });
  }

  public getOngoing(page: number): Promise<CacheResult<PaginatedMediaResult>> {
    return this.cache.getOrSet(`ongoing:p${page}`, this.ttl.short, () => this.listPage("ongoing", page));
  }

  public getCompleted(page: number): Promise<CacheResult<PaginatedMediaResult>> {
    return this.cache.getOrSet(`completed:p${page}`, this.ttl.long, () => this.listPage("completed", page));
  }

  public getRank(page: number): Promise<CacheResult<PaginatedMediaResult>> {
    return this.getOngoing(page);
  }

  public getSchedule(): Promise<CacheResult<ScheduleDayGroup[]>> {
    return this.cache.getOrSet("schedule", this.ttl.short * 3, async () => {
      const json = await this.fetchJson("/donghua/schedule");
      const d = (json.data ?? json) as Raw;
      const toGroup = (day: string, list: unknown): ScheduleDayGroup => ({
        day,
        animeList: toCards(firstObjectArray({ x: list }, ["x"])).map((c) => ({
          title: c.title,
          slug: c.slug,
          ...(c.poster ? { poster: c.poster } : {}),
          ...(c.currentEpisode ? { currentEpisode: c.currentEpisode } : {}),
        })),
      });

      const days: unknown = Array.isArray(d) ? d : Array.isArray(d.days) ? d.days : null;
      if (Array.isArray(days)) {
        return days.map((x: Raw) => toGroup(str(x.day), x.donghuaList ?? x.animeList ?? x.list ?? []));
      }
      return Object.entries(d)
        .filter(([, v]) => Array.isArray(v))
        .map(([day, v]) => toGroup(day, v));
    });
  }

  public async getGenres(): Promise<CacheResult<GenreItem[]>> {
    return { data: [], cached: false };
  }

  public getByGenre(): Promise<CacheResult<PaginatedMediaResult>> {
    return Promise.reject(this.unsupported("Genre listing"));
  }

  public search(keyword: string): Promise<CacheResult<MediaCardItem[]>> {
    const q = keyword.trim();
    return this.cache.getOrSet(`search:${q.toLowerCase()}`, this.ttl.short, async () => {
      let json: Raw;
      try {
        json = await this.fetchJson(`/donghua/search/${encodeURIComponent(q)}`);
      } catch {
        json = await this.fetchJson(`/donghua/search?q=${encodeURIComponent(q)}`);
      }
      const d = (json.data ?? json) as Raw;
      return toCards(firstObjectArray(d, ["search_results", "donghuaList", "animeList"]));
    });
  }

  public getDetail(slug: string): Promise<CacheResult<MediaDetailData>> {
    const clean = slug.trim();
    return this.cache.getOrSet(`detail:${clean}`, this.ttl.medium, async () => {
      const json = await this.fetchJson(`/donghua/detail/${encodeURIComponent(clean)}`);
      const root = (json.data ?? json) as Raw;
      const d = (root.details ?? root.donghua ?? root.anime ?? root) as Raw;

      const title = str(d.title);
      if (!title) {
        throw new ScraperError({
          code: "MEDIA_NOT_FOUND",
          message: `Donghua detail not found for slug '${clean}'`,
          statusCode: 404,
          category: this.category,
          provider: this.name,
        });
      }

      const episodes: EpisodeSummary[] = firstObjectArray(d, ["episodeList", "episode_lists", "episodes_list", "episodes"])
        .map((ep) => {
          const epSlug = str(ep.slug || ep.episodeId || ep.id) || lastSegment(ep.href || ep.anichinUrl || ep.anichin_url);
          const epTitle = str(ep.title || ep.episode) || "Episode";
          const num = extractEpisodeNumber(str(ep.episode || ep.number || ep.title));
          return {
            episodeNumber: num !== undefined && Number.isFinite(Number(num)) ? Number(num) : num ?? epTitle,
            title: epTitle,
            slug: epSlug,
            releaseDate: str(ep.date || ep.releaseDate || ep.release_date),
          };
        })
        .filter((ep) => ep.slug);

      const genres: GenreItem[] = (Array.isArray(d.genres) ? d.genres : Array.isArray(d.genreList) ? d.genreList : []).map(
        (g: Raw | string) => {
          const name = typeof g === "string" ? str(g) : str(g.title || g.name);
          const gSlug = typeof g === "string" ? name.toLowerCase().replace(/\s+/g, "-") : str(g.slug || g.genreId || g.id) || name.toLowerCase().replace(/\s+/g, "-");
          return { name, slug: gSlug };
        }
      );

      return {
        title,
        japaneseTitle: str(d.japanese || d.japaneseTitle || d.japanese_title || d.native),
        slug: clean,
        poster: pickPoster(d),
        status: str(d.status),
        studio: str(d.studios || d.studio),
        rating: str(d.score || d.rating),
        producer: str(d.network || d.producer),
        type: str(d.type) || "Donghua",
        totalEpisodes: str(d.totalEpisodes || d.total_episode || (!Array.isArray(d.episodes) ? d.episodes : "")),
        duration: str(d.duration),
        releaseDate: str(d.aired || d.release_date || d.released || d.releaseDate),
        synopsis: extractSynopsis(d.synopsis || d.description) || "Sinopsis tidak tersedia.",
        genres,
        batch: null,
        episodes,
        recommendations: [],
      };
    });
  }

  public getEpisodeDetail(slug: string): Promise<CacheResult<EpisodeDetailData>> {
    const clean = slug.trim();
    return this.cache.getOrSet(`episode:${clean}`, this.ttl.medium, async () => {
      const json = await this.fetchJson(`/donghua/episode/${encodeURIComponent(clean)}`);
      const d = (json.data ?? json) as Raw;

      const title = str(d.title || d.episode);
      if (!title) {
        throw new ScraperError({
          code: "EPISODE_NOT_FOUND",
          message: `Donghua episode not found for slug '${clean}'`,
          statusCode: 404,
          category: this.category,
          provider: this.name,
        });
      }

      const animeSlug =
        str(d.animeId || d.donghuaId || d.anime?.slug || d.donghua?.slug) ||
        lastSegment(d.donghua?.anichin_url || d.anime?.anichin_url) ||
        deriveSeriesSlug(clean) ||
        null;

      const prev = str(d.prevEpisode?.episodeId || d.previous_episode?.slug || d.nav?.prev?.slug) || lastSegment(d.prevEpisode?.href || d.nav?.prev?.href);
      const next = str(d.nextEpisode?.episodeId || d.next_episode?.slug || d.nav?.next?.slug) || lastSegment(d.nextEpisode?.href || d.nav?.next?.href);

      return {
        title,
        animeTitle: str(d.donghua?.title || d.anime?.title) || title,
        animeSlug,
        slug: clean,
        releaseInfo: str(d.releaseTime || d.release_time || d.date),
        defaultStreamUrl: str(d.defaultStreamingUrl || d.stream_url || d.streamingUrl || d.embedUrl || d.main_url) || null,
        navigation: { prevEpisodeSlug: prev || null, nextEpisodeSlug: next || null },
        streamQualities: normalizeServers(d),
        downloads: [],
      };
    });
  }

  public getStreamServerUrl(serverId: string): Promise<CacheResult<StreamServerUrlData>> {
    const id = serverId.trim();

    // serverId langsung ("u.<base64url>"): tidak perlu request ke sumber.
    if (id.startsWith("u.")) {
      try {
        const url = decodeBase64Url(id.slice(2));
        if (/^https?:\/\//i.test(url)) {
          return Promise.resolve({ data: { serverId: id, streamUrl: url }, cached: false });
        }
      } catch {
        /* lanjut: coba tanya sumber */
      }
    }

    return this.cache.getOrSet(`server:${id}`, this.ttl.long, async () => {
      let json: Raw;
      try {
        json = await this.fetchJson(`/donghua/server/${encodeURIComponent(id)}`);
      } catch {
        json = await this.fetchJson(`/donghua/server/${encodeURIComponent(id)}`, "POST");
      }
      const d = (json.data ?? json) as Raw;
      const streamUrl = str(d.url || d.embedUrl || d.streamUrl);
      if (!streamUrl) {
        throw new ScraperError({
          code: "INVALID_SERVER_ID",
          message: "Donghua source returned no embed URL for this serverId",
          statusCode: 400,
          category: this.category,
          provider: this.name,
        });
      }
      return { serverId: id, streamUrl };
    });
  }

  public getBatchDetail(): Promise<CacheResult<BatchDetailData>> {
    return Promise.reject(this.unsupported("Batch download"));
  }

  public getUnlimited(): Promise<CacheResult<UnlimitedIndexGroup[]>> {
    return Promise.reject(this.unsupported("A-Z index"));
  }
}

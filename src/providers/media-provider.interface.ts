import type { CacheResult } from "../core/cache-manager";
import type { MediaCategory, PaginationMeta } from "../types/api";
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
} from "../types/media";

export interface PaginatedMediaResult {
  items: MediaCardItem[];
  pagination: PaginationMeta;
}

export interface MediaProvider {
  readonly name: string;
  readonly category: MediaCategory;

  getHome(): Promise<CacheResult<MediaHomeData>>;
  getOngoing(page: number): Promise<CacheResult<PaginatedMediaResult>>;
  getCompleted(page: number): Promise<CacheResult<PaginatedMediaResult>>;
  getSchedule(): Promise<CacheResult<ScheduleDayGroup[]>>;
  getGenres(): Promise<CacheResult<GenreItem[]>>;
  getByGenre(slug: string, page: number): Promise<CacheResult<PaginatedMediaResult>>;
  getRank(page: number): Promise<CacheResult<PaginatedMediaResult>>;
  search(keyword: string): Promise<CacheResult<MediaCardItem[]>>;
  getDetail(slug: string): Promise<CacheResult<MediaDetailData>>;
  getEpisodeDetail(slug: string): Promise<CacheResult<EpisodeDetailData>>;
  getStreamServerUrl(serverId: string): Promise<CacheResult<StreamServerUrlData>>;
  getBatchDetail(slug: string): Promise<CacheResult<BatchDetailData>>;
  getUnlimited(): Promise<CacheResult<UnlimitedIndexGroup[]>>;
}

export interface AppBindings {
  ASSETS?: Fetcher;
  SAMEHADAKU_BASE_URL?: string;
  ALLOWED_ORIGINS?: string;
  /** ID action admin-ajax untuk mengambil nonce; kosongkan untuk melewati langkah nonce. */
  NONCE_ACTION?: string;
  /** ID action admin-ajax untuk mengambil embed player. */
  STREAM_ACTION?: string;
}

export interface GenreItem {
  name: string;
  title: string;
  slug: string;
  genreId: string;
}

export interface AnimeCard {
  title: string;
  slug: string;
  animeId: string;
  poster: string;
  thumb: string;
  episode?: string;
  episodes?: string;
  current_episode?: string;
  releaseDay?: string;
  release_day?: string;
  newestReleaseDate?: string;
  latestReleaseDate?: string;
  rating?: string;
  score?: string;
  status?: string;
  genres?: GenreItem[];
  url: string;
}

export interface PaginationInfo {
  currentPage: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  nextPage: number | null;
  prevPage: number | null;
  totalPages: number;
}

export interface PaginatedAnimeResult {
  items: AnimeCard[];
  animeList: AnimeCard[];
  pagination: PaginationInfo;
}

export interface EpisodeSummary {
  title: string;
  episode: string;
  slug: string;
  episodeId: string;
  date: string;
}

export interface AnimeDetail {
  title: string;
  japanese: string;
  slug: string;
  animeId: string;
  poster: string;
  thumb: string;
  score: string;
  rating: string;
  producer: string;
  type: string;
  status: string;
  totalEpisode: string;
  episodes: string;
  duration: string;
  releaseDate: string;
  aired: string;
  studio: string;
  studios: string;
  synopsis: string;
  genres: GenreItem[];
  episodeList: EpisodeSummary[];
  batch: { title: string; slug: string } | null;
  recommendations: AnimeCard[];
}

export interface MirrorLinkItem {
  quality: string;
  provider: string;
  serverId: string;
}

export interface MirrorGroup {
  quality: string;
  providers: Array<{
    provider: string;
    serverId: string;
  }>;
}

export interface StreamQuality {
  title: string;
  serverList: Array<{
    title: string;
    serverId: string;
  }>;
}

export interface DownloadGroup {
  quality: string;
  size: string;
  links: Array<{
    host: string;
    url: string;
  }>;
}

export interface EpisodeNavItem {
  title: string;
  slug: string;
  episodeId: string;
}

export interface EpisodeDetail {
  title: string;
  slug: string;
  episodeId: string;
  animeSlug: string;
  animeId: string;
  defaultStreamUrl: string;
  defaultStreamingUrl: string;
  streamUrl: string;
  prevEpisode: EpisodeNavItem | null;
  nextEpisode: EpisodeNavItem | null;
  mirrors: MirrorGroup[];
  mirrorList: MirrorLinkItem[];
  qualities: StreamQuality[];
  downloads: DownloadGroup[];
}

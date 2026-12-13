export interface AppBindings {
  ASSETS: Fetcher;
  OTAKUDESU_BASE_URL?: string;
  ALLOWED_ORIGINS?: string;
}

export interface GenreItem {
  name: string;
  title: string;
  slug: string;
}

export interface AnimeCard {
  title: string;
  slug: string;
  poster: string;
  thumb: string;
  episode?: string;
  current_episode?: string;
  releaseDay?: string;
  release_day?: string;
  newestReleaseDate?: string;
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
  date: string;
}

export interface AnimeDetail {
  title: string;
  japanese: string;
  slug: string;
  poster: string;
  thumb: string;
  score: string;
  rating: string;
  producer: string;
  type: string;
  status: string;
  totalEpisode: string;
  duration: string;
  releaseDate: string;
  studio: string;
  synopsis: string;
  genres: GenreItem[];
  episodes: EpisodeSummary[];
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

export interface DownloadGroup {
  quality: string;
  size: string;
  links: Array<{
    host: string;
    url: string;
  }>;
}

export interface EpisodeDetail {
  title: string;
  slug: string;
  animeSlug: string;
  defaultStreamUrl: string;
  streamUrl: string;
  prevEpisode: { title: string; slug: string } | null;
  nextEpisode: { title: string; slug: string } | null;
  mirrors: MirrorGroup[];
  mirrorList: MirrorLinkItem[];
  downloads: DownloadGroup[];
}

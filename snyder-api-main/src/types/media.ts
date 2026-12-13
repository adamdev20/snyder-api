export interface MediaCardItem {
  title: string;
  /** Slug seri (aman dipakai untuk /detail/:slug). */
  slug: string;
  poster: string;
  /** Diisi bila kartu ini sebenarnya rilis sebuah episode. */
  kind?: "series" | "episode";
  episodeSlug?: string;
  currentEpisode?: string;
  episodeNumber?: string;
  releaseDay?: string;
  latestReleaseDate?: string;
  totalEpisodes?: string;
  rating?: string;
  genres?: string[];
  status?: string;
}

export interface MediaHomeData {
  ongoing: MediaCardItem[];
  completed: MediaCardItem[];
}

export interface ScheduleDayGroup {
  day: string;
  animeList: Array<{
    title: string;
    slug: string;
    poster?: string;
    currentEpisode?: string;
  }>;
}

export interface GenreItem {
  name: string;
  slug: string;
}

export interface EpisodeSummary {
  episodeNumber: number | string;
  title: string;
  slug: string;
  releaseDate: string;
}

export interface BatchReference {
  title: string;
  slug: string;
}

export interface MediaDetailData {
  title: string;
  japaneseTitle: string;
  slug: string;
  poster: string;
  status: string;
  studio: string;
  rating: string;
  producer: string;
  type: string;
  totalEpisodes: string;
  duration: string;
  releaseDate: string;
  synopsis: string;
  genres: GenreItem[];
  batch: BatchReference | null;
  episodes: EpisodeSummary[];
  recommendations: MediaCardItem[];
}

export interface StreamServerOption {
  serverId: string;
  name: string;
}

export interface StreamQualityGroup {
  quality: string;
  servers: StreamServerOption[];
}

export interface DownloadLinkItem {
  provider: string;
  url: string;
}

export interface DownloadQualityGroup {
  quality: string;
  size: string;
  links: DownloadLinkItem[];
}

export interface EpisodeDetailData {
  title: string;
  animeTitle: string;
  animeSlug: string | null;
  slug: string;
  releaseInfo: string;
  defaultStreamUrl: string | null;
  navigation: {
    prevEpisodeSlug: string | null;
    nextEpisodeSlug: string | null;
  };
  streamQualities: StreamQualityGroup[];
  downloads: DownloadQualityGroup[];
}

export interface StreamServerUrlData {
  serverId: string;
  streamUrl: string;
}

export interface BatchDetailData {
  title: string;
  slug: string;
  poster: string;
  downloads: DownloadQualityGroup[];
}

export interface UnlimitedIndexGroup {
  letter: string;
  animeList: Array<{
    title: string;
    slug: string;
    status: string;
  }>;
}

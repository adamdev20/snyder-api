import type {
  BatchDetailData,
  EpisodeDetailData,
  GenreItem,
  MediaCardItem,
  MediaDetailData,
  MediaHomeData,
  ScheduleDayGroup,
  UnlimitedIndexGroup,
} from "../../../types/media";

export class OtakudesuNormalizer {
  public normalizeCardList(items: MediaCardItem[]): MediaCardItem[] {
    return items.map((item) => ({
      ...item,
      title: item.title.trim(),
      slug: item.slug.trim(),
    }));
  }

  public normalizeHome(data: MediaHomeData): MediaHomeData {
    return {
      ongoing: this.normalizeCardList(data.ongoing),
      completed: this.normalizeCardList(data.completed),
    };
  }

  public normalizeSchedule(groups: ScheduleDayGroup[]): ScheduleDayGroup[] {
    return groups.filter((group) => group.day.length > 0);
  }

  public normalizeGenres(genres: GenreItem[]): GenreItem[] {
    return genres.filter((genre) => genre.name.length > 0 && genre.slug.length > 0);
  }

  public normalizeDetail(detail: MediaDetailData): MediaDetailData {
    return {
      ...detail,
      title: detail.title || detail.slug,
      synopsis: detail.synopsis || "Sinopsis tidak tersedia.",
    };
  }

  public normalizeEpisodeDetail(detail: EpisodeDetailData): EpisodeDetailData {
    return {
      ...detail,
      title: detail.title || detail.slug,
    };
  }

  public normalizeBatchDetail(detail: BatchDetailData): BatchDetailData {
    return {
      ...detail,
      title: detail.title || detail.slug,
    };
  }

  public normalizeUnlimited(groups: UnlimitedIndexGroup[]): UnlimitedIndexGroup[] {
    return groups.filter((group) => group.animeList.length > 0);
  }
}

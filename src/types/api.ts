export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export type ParamLocation = 'path' | 'query';

export interface ApiParam {
  name: string;
  in: ParamLocation;
  required: boolean;
  type: string;
  defaultValue?: string;
  description: string;
  example: string;
}

export interface ApiProvider {
  id: string;
  label: string;
  engine: string;
  pathPrefix: string;
  upstreamUrl: string;
  note?: string;
}

export interface ApiEndpoint {
  id: string;
  title: string;
  method: HttpMethod;
  /**
   * Jika category.apiPrefix === '/v1' dan punya provider, path ditulis relatif setelah provider,
   * misalnya '/resolve/:slug' -> hasil akhir '/v1/anime/resolve/:slug'.
   * Jika category.apiPrefix === '', path ditulis penuh dari root, misalnya '/v1/search' atau '/health'.
   */
  path: string;
  description: string;
  params: ApiParam[];
  /** Batasi endpoint hanya muncul di provider tertentu (mis. ['anime']) */
  only?: string[];
  /** Contoh path per provider id */
  examples?: Record<string, string>;
  /** Contoh path tunggal untuk kategori tanpa sub-provider */
  example?: string;
  /** Alias backend opsional */
  aliases?: string[];
  /** Tipe respons untuk API Tester (default: 'json') */
  responseType?: 'json' | 'image';
}

export type CategoryIconName = 'clapperboard' | 'wrench' | 'book' | 'globe' | 'terminal';

export interface ApiCategory {
  id: string;
  slug: string;
  label: string;
  shortLabel: string;
  description: string;
  iconName: CategoryIconName;
  apiPrefix: string;
  providers: ApiProvider[];
  endpoints: ApiEndpoint[];
}

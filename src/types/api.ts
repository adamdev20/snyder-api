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
  path: string;
  description: string;
  params: ApiParam[];
  only?: string[];
  examples?: Record<string, string>;
  example?: string;
  aliases?: string[];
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

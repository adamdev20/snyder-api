export interface Bindings {
  API_VERSION: string;
  ENVIRONMENT: string;
  OTAKUDESU_BASE_URL: string;
  OTAKUDESU_BACKUP_URLS?: string;
  ANICHIN_BASE_URL: string;
  ANICHIN_BACKUP_URLS?: string;
  CACHE_TTL_SHORT: string;
  CACHE_TTL_MEDIUM: string;
  CACHE_TTL_LONG: string;
  REQUEST_TIMEOUT_MS: string;
}

export interface ProviderUrls {
  primary: string;
  backups: string[];
}

export interface RuntimeConfig {
  apiVersion: string;
  environment: string;
  otakudesu: ProviderUrls;
  anichin: ProviderUrls;
  cacheTtl: {
    short: number;
    medium: number;
    long: number;
  };
  requestTimeoutMs: number;
}

function parseUrls(primaryRaw: string | undefined, backupsRaw: string | undefined, fallback: string): ProviderUrls {
  const primary = (primaryRaw || fallback).trim().replace(/\/+$/, "");
  const backups = (backupsRaw || "")
    .split(",")
    .map((u) => u.trim().replace(/\/+$/, ""))
    .filter((u) => u.length > 0 && u !== primary);
  return { primary, backups };
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const n = Number.parseInt(raw || "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function getRuntimeConfig(env: Bindings): RuntimeConfig {
  return {
    apiVersion: env.API_VERSION || "v1",
    environment: env.ENVIRONMENT || "production",
    otakudesu: parseUrls(env.OTAKUDESU_BASE_URL, env.OTAKUDESU_BACKUP_URLS, "https://otakudesu.cloud"),
    anichin: parseUrls(env.ANICHIN_BASE_URL, env.ANICHIN_BACKUP_URLS, "https://anichin.moe"),
    cacheTtl: {
      short: parsePositiveInt(env.CACHE_TTL_SHORT, 600),
      medium: parsePositiveInt(env.CACHE_TTL_MEDIUM, 7200),
      long: parsePositiveInt(env.CACHE_TTL_LONG, 43200),
    },
    requestTimeoutMs: parsePositiveInt(env.REQUEST_TIMEOUT_MS, 10000),
  };
}

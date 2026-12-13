import type { ProviderUrls } from "../config/env";
import { ScraperError } from "./error-handler";

export interface HttpRequestOptions {
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  retries?: number;
  provider?: string;
}

const DEFAULT_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchWithRetry(url: string, options: HttpRequestOptions = {}): Promise<string> {
  const {
    method = "GET",
    headers = {},
    body,
    timeoutMs = 10000,
    retries = 2,
    provider = "http-client",
  } = options;

  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method,
        headers: {
          ...DEFAULT_HEADERS,
          ...headers,
        },
        body,
        signal: controller.signal,
      });

      if (!response.ok) {
        // Lepaskan body error agar koneksi tidak tertahan.
        try { await response.body?.cancel(); } catch { /* ignore */ }

        if (response.status === 404) {
          throw new ScraperError({
            code: "SOURCE_NOT_FOUND",
            message: `Resource not found at upstream source (${response.status})`,
            statusCode: 404,
            provider,
            details: { status: response.status },
          });
        }

        if (response.status === 403 || response.status === 429 || response.status === 503) {
          throw new ScraperError({
            code: "UPSTREAM_RATE_OR_BLOCK",
            message: `Upstream source rejected request with status ${response.status}`,
            statusCode: 502,
            provider,
            details: { status: response.status },
          });
        }

        throw new ScraperError({
          code: "UPSTREAM_HTTP_ERROR",
          message: `Upstream returned HTTP ${response.status}`,
          statusCode: 502,
          provider,
          details: { status: response.status },
        });
      }

      // Timeout tetap aktif sampai body selesai dibaca, bukan hanya sampai header diterima.
      return await response.text();
    } catch (error) {
      lastError = error;

      if (
        error instanceof ScraperError &&
        (error.statusCode === 404 || error.code === "UPSTREAM_RATE_OR_BLOCK")
      ) {
        throw error;
      }

      if (attempt < retries) {
        await sleep(250 * (attempt + 1));
      }
    } finally {
      clearTimeout(timer);
    }
  }

  if (lastError instanceof ScraperError) {
    throw lastError;
  }

  const isAbort = lastError instanceof Error && lastError.name === "AbortError";
  throw new ScraperError({
    code: isAbort ? "UPSTREAM_TIMEOUT" : "UPSTREAM_FETCH_FAILED",
    message: isAbort
      ? `Upstream request timed out after ${timeoutMs}ms`
      : "Failed to fetch data from upstream source",
    statusCode: isAbort ? 504 : 502,
    provider,
    details: {
      reason: lastError instanceof Error ? lastError.message : String(lastError),
    },
  });
}

/**
 * Mencoba primary base URL terlebih dahulu; jika gagal karena timeout/blokir/network,
 * otomatis mencoba daftar backup mirror URL jika dikonfigurasi.
 */
export async function fetchFromProviderMirrors(
  urls: ProviderUrls,
  path: string,
  options: Omit<HttpRequestOptions, "headers"> & { headers?: (activeBaseUrl: string) => Record<string, string> } = {}
): Promise<{ html: string; activeBaseUrl: string }> {
  const candidates = [urls.primary, ...urls.backups];
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const attempts: Array<{ baseUrl: string; code: string; status?: number }> = [];
  let firstError: unknown;

  const withAttempts = (error: unknown): unknown => {
    if (!(error instanceof ScraperError)) return error;
    const base = (error.details && typeof error.details === "object" ? error.details : {}) as Record<string, unknown>;
    return new ScraperError({
      code: error.code,
      message: error.message,
      statusCode: error.statusCode,
      category: error.category,
      provider: error.provider,
      details: { ...base, attempts },
    });
  };

  for (const baseUrl of candidates) {
    try {
      const targetUrl = `${baseUrl}${normalizedPath}`;
      const html = await fetchWithRetry(targetUrl, {
        ...options,
        headers: {
          Referer: `${baseUrl}/`,
          ...(options.headers ? options.headers(baseUrl) : {}),
        },
      });
      return { html, activeBaseUrl: baseUrl };
    } catch (error) {
      if (firstError === undefined) firstError = error;
      const status =
        error instanceof ScraperError && error.details && typeof error.details === "object"
          ? ((error.details as { status?: number }).status ?? undefined)
          : undefined;
      attempts.push({
        baseUrl,
        code: error instanceof ScraperError ? error.code : "UNKNOWN",
        ...(status !== undefined ? { status } : {}),
      });
      // 404 murni dari situs utama -> mirror lain tidak perlu dicoba
      if (error instanceof ScraperError && error.statusCode === 404) {
        throw withAttempts(error);
      }
    }
  }

  // Laporkan error dari mirror UTAMA (bukan mirror terakhir) + daftar semua percobaan.
  throw withAttempts(firstError);
}

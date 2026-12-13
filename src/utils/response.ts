import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { addPosterProxy } from "./poster-proxy";
import type { ApiErrorResponse, ApiSuccessResponse, MediaCategory, PaginationMeta } from "../types/api";

interface SuccessOptions {
  category: MediaCategory | "system";
  provider: string;
  cached?: boolean;
  stale?: boolean;
  fallback?: string;
  /** Detik cache untuk browser/CDN (default 60). 0 = no-store. */
  maxAge?: number;
  message?: string;
  statusCode?: ContentfulStatusCode;
  pagination?: PaginationMeta;
}

export function sendSuccess<T>(c: Context, data: T, options: SuccessOptions) {
  const statusCode = options.statusCode ?? 200;
  const payload: ApiSuccessResponse<T> = {
    status: "success",
    statusCode,
    message: options.message ?? "Request processed successfully",
    meta: {
      category: options.category,
      provider: options.provider,
      cached: options.cached ?? false,
      ...(options.stale ? { stale: true } : {}),
      ...(options.fallback ? { fallback: options.fallback } : {}),
      timestamp: new Date().toISOString(),
      ...(options.pagination ? { pagination: options.pagination } : {}),
    },
    data: addPosterProxy(data, new URL(c.req.url).origin),
  };

  const maxAge = options.maxAge ?? 60;
  c.header(
    "Cache-Control",
    maxAge > 0
      ? `public, max-age=${maxAge}, s-maxage=${maxAge * 5}, stale-while-revalidate=${maxAge * 10}`
      : "no-store"
  );

  return c.json(payload, statusCode);
}

export function sendError(
  c: Context,
  statusCode: ContentfulStatusCode,
  code: string,
  message: string,
  meta?: { category?: MediaCategory | "system"; provider?: string },
  details?: unknown
) {
  const payload: ApiErrorResponse = {
    status: "error",
    statusCode,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
    meta: {
      ...(meta?.category ? { category: meta.category } : {}),
      ...(meta?.provider ? { provider: meta.provider } : {}),
      timestamp: new Date().toISOString(),
    },
  };

  return c.json(payload, statusCode);
}

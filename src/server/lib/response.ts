import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { PaginationInfo } from '../types';

export const CREATOR = 'Adam Snyder';

export interface ApiEnvelope<T> {
  status: 'success' | 'error';
  creator: string;
  message: string;
  data: T | null;
  pagination: PaginationInfo | null;
  /** Dipertahankan dari format lama agar konsumen yang membaca error.code tidak rusak. */
  error?: { code: string; message: string };
}

export function buildSuccess<T>(
  data: T,
  opts: { message?: string; pagination?: PaginationInfo | null } = {}
): ApiEnvelope<T> {
  return {
    status: 'success',
    creator: CREATOR,
    message: opts.message ?? '',
    data,
    pagination: opts.pagination ?? null,
  };
}

export function buildError(code: string, message: string): ApiEnvelope<never> {
  return {
    status: 'error',
    creator: CREATOR,
    message,
    data: null,
    pagination: null,
    error: { code, message },
  };
}

export function ok<T>(c: Context, data: T, opts: { message?: string; pagination?: PaginationInfo | null } = {}) {
  return c.json(buildSuccess(data, opts));
}

export function fail(c: Context, code: string, message: string, status: number = 400) {
  return c.json(buildError(code, message), status as ContentfulStatusCode);
}

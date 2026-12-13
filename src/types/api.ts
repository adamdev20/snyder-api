export type MediaCategory = "anime" | "donghua";

export interface PaginationMeta {
  currentPage: number;
  hasNextPage: boolean;
  nextPage: number | null;
  hasPrevPage: boolean;
  prevPage: number | null;
  totalPages: number | null;
}

export interface ApiMeta {
  category: MediaCategory | "system";
  provider: string;
  cached: boolean;
  stale?: boolean;
  fallback?: string;
  timestamp: string;
  pagination?: PaginationMeta;
}

export interface ApiSuccessResponse<T> {
  status: "success";
  statusCode: number;
  message: string;
  meta: ApiMeta;
  data: T;
}

export interface ApiErrorResponse {
  status: "error";
  statusCode: number;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta: {
    category?: MediaCategory | "system";
    provider?: string;
    timestamp: string;
  };
}

export type ErrorCode =
  | 'MISSING_QUERY'
  | 'MISSING_URL'
  | 'INVALID_URL'
  | 'INVALID_SLUG'
  | 'INVALID_SERVER_ID'
  | 'ENDPOINT_NOT_FOUND'
  | 'NOT_FOUND'
  | 'UNSAFE_URL'
  | 'UNSUPPORTED_SERVER'
  | 'SERVER_UNRESOLVED'
  | 'UPSTREAM_BLOCKED'
  | 'UPSTREAM_REJECTED'
  | 'UPSTREAM_ERROR'
  | 'UPSTREAM_TIMEOUT'
  | 'UPSTREAM_UNREACHABLE'
  | 'UPSTREAM_REDIRECT'
  | 'UPSTREAM_PARSE_ERROR'
  | 'INVALID_TITLE'
  | 'POSTER_NOT_FOUND'
  | 'INTERNAL_ERROR';

/** Error yang aman ditampilkan ke client (pesan tidak mengandung rahasia). */
export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly status: number = 500
  ) {
    super(message);
    this.name = 'AppError';
  }
}

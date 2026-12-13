import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { MediaCategory } from "../types/api";

export class ScraperError extends Error {
  public readonly code: string;
  public readonly statusCode: ContentfulStatusCode;
  public readonly category?: MediaCategory | "system";
  public readonly provider: string;
  public readonly details?: unknown;

  constructor(params: {
    code: string;
    message: string;
    statusCode?: ContentfulStatusCode;
    category?: MediaCategory | "system";
    provider?: string;
    details?: unknown;
  }) {
    super(params.message);
    this.name = "ScraperError";
    this.code = params.code;
    this.statusCode = params.statusCode ?? 502;
    this.category = params.category;
    this.provider = params.provider ?? "unknown";
    this.details = params.details;
  }
}

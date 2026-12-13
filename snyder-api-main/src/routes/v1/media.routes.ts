import { Hono } from "hono";
import type { Bindings } from "../../config/env";
import { ScraperError } from "../../core/error-handler";
import { getProvider } from "../../core/registry";
import type { MediaCategory } from "../../types/api";
import { deriveSeriesSlug, looksLikeEpisodeSlug } from "../../utils/media";
import { sendSuccess } from "../../utils/response";

function parsePageParam(rawPage: string | undefined): number {
  const parsed = Number.parseInt(rawPage || "1", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function createMediaRouter(category: MediaCategory) {
  const router = new Hono<{ Bindings: Bindings }>();

  // Tangkap placeholder yang belum diganti (mis. /episode/:slug) dengan pesan yang jelas.
  router.use("*", async (c, next) => {
    const placeholder = c.req.path.split("/").find((seg) => /^(%3A|:)[a-z]/i.test(seg));
    if (placeholder) {
      throw new ScraperError({
        code: "PLACEHOLDER_NOT_REPLACED",
        message: `Path contains the placeholder '${decodeURIComponent(placeholder)}'. Replace it with a real value, e.g. /episode/naruto-episode-1-sub-indo`,
        statusCode: 400,
        category,
        provider: "none",
      });
    }
    await next();
  });

  function resolveProvider(env: Bindings, requestedProvider?: string) {
    return getProvider(env, category, requestedProvider);
  }

  // GET /v1/:category/resolve/:slug
  // Slug dari beranda bisa berupa slug episode; endpoint ini memastikan slug seri yang benar.
  router.get("/resolve/:slug", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const slug = c.req.param("slug");
    const isEpisode = looksLikeEpisodeSlug(slug);
    const failures: Array<{ attempt: "episode" | "series"; code: string; statusCode: number; message: string }> = [];
    let lastError: unknown;

    const tryEpisode = async () => {
      const r = await provider.getEpisodeDetail(slug);
      return {
        cached: r.cached,
        data: {
          kind: "episode" as const,
          seriesSlug: r.data.animeSlug || deriveSeriesSlug(slug),
          episodeSlug: slug,
          animeTitle: r.data.animeTitle,
        },
      };
    };
    const trySeries = async () => {
      const r = await provider.getDetail(slug);
      return {
        cached: r.cached,
        data: { kind: "series" as const, seriesSlug: slug, episodeSlug: null, animeTitle: r.data.title },
      };
    };

    for (const attempt of isEpisode ? [tryEpisode, trySeries] : [trySeries, tryEpisode]) {
      try {
        const result = await attempt();
        return sendSuccess(c, result.data, {
          category,
          provider: provider.name,
          cached: result.cached,
          maxAge: 3600,
          message: `Slug resolved as ${result.data.kind}`,
        });
      } catch (error) {
        lastError = error;
        const attemptName = attempt === tryEpisode ? "episode" : "series";
        failures.push({
          attempt: attemptName,
          code: error instanceof ScraperError ? error.code : "UNEXPECTED_ERROR",
          statusCode: error instanceof ScraperError ? error.statusCode : 500,
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }

    // Prefer a real upstream failure (403/429/5xx/timeout) over a secondary
    // not-found result. This prevents a failed first lookup being hidden by
    // the fallback lookup's 404.
    const meaningfulFailure = failures.find((failure) => failure.statusCode >= 500);
    if (meaningfulFailure) {
      throw new ScraperError({
        code: meaningfulFailure.code,
        message: `Slug resolution failed during ${meaningfulFailure.attempt} lookup: ${meaningfulFailure.message}`,
        statusCode: meaningfulFailure.statusCode as 502 | 504,
        category,
        provider: provider.name,
        details: { slug, attempts: failures },
      });
    }

    if (lastError instanceof ScraperError && failures.length === 1) throw lastError;
    throw new ScraperError({
      code: "SLUG_NOT_RESOLVED",
      message: `Could not resolve slug '${slug}' as an episode or series`,
      statusCode: 404,
      category,
      provider: provider.name,
      details: { slug, attempts: failures },
    });
  });

  // GET /v1/:category/home
  router.get("/home", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const result = await provider.getHome();
    return sendSuccess(c, result.data, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: `${category} home data retrieved`,
    });
  });

  // GET /v1/:category/ongoing & /ongoing-anime
  router.get("/:route(ongoing|ongoing-anime)", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const page = parsePageParam(c.req.query("page"));
    const result = await provider.getOngoing(page);
    return sendSuccess(c, result.data.items, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: `Ongoing ${category} list retrieved`,
      pagination: result.data.pagination,
    });
  });

  // GET /v1/:category/completed & /complete-anime
  router.get("/:route(completed|complete-anime)", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const page = parsePageParam(c.req.query("page"));
    const result = await provider.getCompleted(page);
    return sendSuccess(c, result.data.items, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: `Completed ${category} list retrieved`,
      pagination: result.data.pagination,
    });
  });

  // GET /v1/:category/latest
  router.get("/latest", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const page = parsePageParam(c.req.query("page"));
    const result = await provider.getOngoing(page);
    return sendSuccess(c, result.data.items, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: `Latest ${category} releases retrieved`,
      pagination: result.data.pagination,
    });
  });

  // GET /v1/:category/rank
  router.get("/rank", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const page = parsePageParam(c.req.query("page"));
    const result = await provider.getRank(page);
    return sendSuccess(c, result.data.items, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: `Top ranked ${category} list retrieved`,
      pagination: result.data.pagination,
    });
  });

  // GET /v1/:category/schedule
  router.get("/schedule", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const result = await provider.getSchedule();
    return sendSuccess(c, result.data, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: `${category} release schedule retrieved`,
    });
  });

  // GET /v1/:category/genre
  router.get("/genre", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const result = await provider.getGenres();
    return sendSuccess(c, result.data, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: `${category} genres retrieved`,
    });
  });

  // GET /v1/:category/genre/:slug
  router.get("/genre/:slug", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const slug = c.req.param("slug");
    const page = parsePageParam(c.req.query("page"));
    const result = await provider.getByGenre(slug, page);
    return sendSuccess(c, result.data.items, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: `${category} list for genre '${slug}' retrieved`,
      pagination: result.data.pagination,
    });
  });

  // GET /v1/:category/search?q=...
  router.get("/search", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const q = c.req.query("q") || "";
    const result = await provider.search(q);
    return sendSuccess(c, result.data, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: `Search results for '${q}' retrieved`,
    });
  });

  // GET /v1/:category/search/:keyword
  router.get("/search/:keyword", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const keyword = decodeURIComponent(c.req.param("keyword"));
    const result = await provider.search(keyword);
    return sendSuccess(c, result.data, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: `Search results for '${keyword}' retrieved`,
    });
  });

  // GET /v1/:category/detail/:slug & /anime/:slug
  router.get("/:route(detail|anime)/:slug", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const slug = c.req.param("slug");
    const result = await provider.getDetail(slug);
    return sendSuccess(c, result.data, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: `${category} detail retrieved`,
    });
  });

  // GET /v1/:category/episode/:slug
  router.get("/episode/:slug", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const slug = c.req.param("slug");
    const result = await provider.getEpisodeDetail(slug);
    return sendSuccess(c, result.data, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: `${category} episode detail retrieved`,
    });
  });

  // GET /v1/:category/server/:serverId
  router.get("/server/:serverId", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const serverId = c.req.param("serverId");
    const result = await provider.getStreamServerUrl(serverId);
    return sendSuccess(c, result.data, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: "Stream server embed URL retrieved",
    });
  });

  // GET /v1/:category/batch/:slug
  router.get("/batch/:slug", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const slug = c.req.param("slug");
    const result = await provider.getBatchDetail(slug);
    return sendSuccess(c, result.data, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: "Batch download links retrieved",
    });
  });

  // GET /v1/:category/unlimited
  router.get("/unlimited", async (c) => {
    const provider = resolveProvider(c.env, c.req.query("provider"));
    const result = await provider.getUnlimited();
    return sendSuccess(c, result.data, {
      category,
      provider: provider.name,
      cached: result.cached,
      stale: result.stale,
      message: `Complete A-Z ${category} index retrieved`,
    });
  });

  return router;
}

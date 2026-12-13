import { Hono } from "hono";
import type { Bindings } from "../../config/env";
import { getRuntimeConfig } from "../../config/env";
import { EdgeCacheManager } from "../../core/cache-manager";
import { ScraperError } from "../../core/error-handler";
import { getProvider } from "../../core/registry";
import { cleanSeriesTitle } from "../../utils/media";
import { sendSuccess } from "../../utils/response";

const posterCache = new EdgeCacheManager("poster-lookup");
const POSTER_TTL = 7 * 24 * 3600;

function allowedImageHost(hostname: string, env: Bindings): boolean {
  const cfg = getRuntimeConfig(env);
  const configured = [cfg.otakudesu, cfg.anichin]
    .flatMap((u) => [u.primary, ...u.backups])
    .map((u) => {
      try {
        return new URL(u).hostname;
      } catch {
        return "";
      }
    })
    .filter(Boolean);

  if (configured.includes(hostname)) return true;
  return /(^|\.)(anichin\.[a-z]+|otakudesu\.[a-z]+|wp\.com|anilist\.co)$/i.test(hostname);
}

async function queryAniList(search: string, cn: boolean): Promise<string | null> {
  let res: Response;
  try {
    res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        query: `query($q:String,$cn:CountryCode){
          Media(search:$q,type:ANIME,countryOfOrigin:$cn,sort:SEARCH_MATCH){
            coverImage{extraLarge large}
          }
        }`,
        variables: { q: search, cn: cn ? "CN" : null },
      }),
    });
  } catch {
    throw new ScraperError({
      code: "POSTER_LOOKUP_UNAVAILABLE",
      message: "Poster lookup service is unreachable",
      statusCode: 503,
      category: "system",
      provider: "anilist",
    });
  }

  if (res.status === 404) return null; // AniList: tidak ada hasil
  if (!res.ok) {
    throw new ScraperError({
      code: "POSTER_LOOKUP_UNAVAILABLE",
      message: `Poster lookup service returned ${res.status}`,
      statusCode: 503,
      category: "system",
      provider: "anilist",
    });
  }
  const json = (await res.json()) as {
    data?: { Media?: { coverImage?: { extraLarge?: string; large?: string } } };
  };
  const cover = json.data?.Media?.coverImage;
  return cover?.extraLarge || cover?.large || null;
}

export function createAssetsRouter() {
  const router = new Hono<{ Bindings: Bindings }>();

  // GET /v1/img?url=<gambar>  -> proxy gambar dengan Referer sumber (anti-hotlink)
  router.get("/img", async (c) => {
    const target = c.req.query("url") || "";
    let parsed: URL;
    try {
      parsed = new URL(target);
    } catch {
      return c.text("Invalid url", 400);
    }

    if (!/^https?:$/.test(parsed.protocol) || !allowedImageHost(parsed.hostname, c.env)) {
      return c.text("Host not allowed", 403);
    }

    const cacheStorage = (caches as unknown as { default?: Cache }).default;
    const cacheKey = new Request(c.req.url, { method: "GET" });
    if (cacheStorage) {
      const hit = await cacheStorage.match(cacheKey);
      if (hit) return hit;
    }

    let upstream: Response;
    try {
      upstream = await fetch(parsed.toString(), {
        headers: {
          Referer: `${parsed.protocol}//${parsed.hostname}/`,
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept: "image/avif,image/webp,image/*,*/*;q=0.8",
        },
      });
    } catch {
      return c.text("Upstream fetch failed", 502);
    }

    const type = upstream.headers.get("content-type") || "";
    if (!upstream.ok || !type.startsWith("image/")) {
      return c.text("Upstream is not an image", 502);
    }

    const response = new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=86400, s-maxage=2592000",
        "Cross-Origin-Resource-Policy": "cross-origin",
      },
    });

    if (cacheStorage) {
      try {
        c.executionCtx.waitUntil(cacheStorage.put(cacheKey, response.clone()));
      } catch {
        /* tanpa executionCtx (mis. saat test) -> lewati cache */
      }
    }
    return response;
  });

  // GET /v1/poster?title=...&category=donghua  -> poster pengganti via AniList (di-cache 7 hari)
  router.get("/poster", async (c) => {
    const title = cleanSeriesTitle(c.req.query("title") || "");
    if (title.length < 2) {
      throw new ScraperError({
        code: "INVALID_QUERY",
        message: "Query parameter 'title' is required",
        statusCode: 400,
        category: "system",
        provider: "anilist",
      });
    }
    const cn = c.req.query("category") === "donghua" || c.req.query("cn") === "1";

    const result = await posterCache.getOrSet(
      `t:${cn ? "cn" : "any"}:${title.toLowerCase()}`,
      POSTER_TTL,
      async () => {
        let found = await queryAniList(title, cn);
        if (!found && cn) found = await queryAniList(title, false);
        return { title, poster: found || "", source: "anilist" };
      }
    );

    return sendSuccess(c, result.data, {
      category: "system",
      provider: "anilist",
      cached: result.cached,
      stale: result.stale,
      maxAge: 3600,
      message: result.data.poster ? "Poster found" : "No poster found for this title",
    });
  });

  // GET /v1/search?q=...  -> cari di anime & donghua sekaligus
  router.get("/search", async (c) => {
    const q = (c.req.query("q") || "").trim();
    if (!q) {
      throw new ScraperError({
        code: "INVALID_QUERY",
        message: "Search query parameter cannot be empty",
        statusCode: 400,
        category: "system",
        provider: "system",
      });
    }

    const [anime, donghua] = await Promise.allSettled([
      getProvider(c.env, "anime").search(q),
      getProvider(c.env, "donghua").search(q),
    ]);

    return sendSuccess(
      c,
      {
        query: q,
        anime: anime.status === "fulfilled" ? anime.value.data : [],
        donghua: donghua.status === "fulfilled" ? donghua.value.data : [],
        errors: {
          anime: anime.status === "rejected" ? String((anime.reason as Error)?.message ?? "error") : null,
          donghua: donghua.status === "rejected" ? String((donghua.reason as Error)?.message ?? "error") : null,
        },
      },
      { category: "system", provider: "all", message: `Unified search results for '${q}'`, maxAge: 120 }
    );
  });

  return router;
}

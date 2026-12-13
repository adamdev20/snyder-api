const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export function buildUpstreamHeaders(baseUrl: string, extra?: Record<string, string>): HeadersInit {
  return {
    'User-Agent': BROWSER_USER_AGENT,
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
    Referer: `${baseUrl}/`,
    ...extra,
  };
}

function getEdgeCache(): Cache | null {
  try {
    const storage = caches as unknown as { default?: Cache };
    return storage.default ?? null;
  } catch {
    return null;
  }
}

export async function fetchHtmlCached(
  url: string,
  baseUrl: string,
  ttlSeconds = 300
): Promise<string> {
  const cache = getEdgeCache();
  const cacheKey = new Request(url, { method: 'GET' });

  if (cache && ttlSeconds > 0) {
    const hit = await cache.match(cacheKey);
    if (hit) {
      return hit.text();
    }
  }

  const res = await fetch(url, {
    headers: buildUpstreamHeaders(baseUrl),
    redirect: 'follow',
  });

  if (!res.ok) {
    throw new Error(`Upstream HTTP ${res.status} saat mengakses ${url}`);
  }

  const html = await res.text();

  if (cache && ttlSeconds > 0 && html.length > 0) {
    const cacheable = new Response(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': `public, max-age=${ttlSeconds}`,
      },
    });
    await cache.put(cacheKey, cacheable);
  }

  return html;
}

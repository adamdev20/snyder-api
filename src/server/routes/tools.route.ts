import { Hono } from 'hono';
import { getOtakudesuBaseUrl } from '../config/sources';
import { buildUpstreamHeaders } from '../lib/http';
import { fail, ok } from '../lib/response';
import { OtakudesuService } from '../providers/otakudesu/service';
import type { AppBindings } from '../types';

export const toolsRoute = new Hono<{ Bindings: AppBindings }>();

toolsRoute.get('/', (c) => {
  const baseUrl = getOtakudesuBaseUrl(c.env);
  return ok(c, {
    name: 'SnyderAPI',
    version: '1.2.0',
    groups: ['anime', 'tools'],
    providers: {
      anime: {
        engine: 'otakudesu',
        upstream: baseUrl,
      },
    },
  });
});

toolsRoute.get('/search', async (c) => {
  const q = (c.req.query('q') || '').trim();
  if (!q) {
    return fail(c, 'MISSING_QUERY', 'Parameter query ?q= wajib diisi', 400);
  }
  const service = new OtakudesuService(getOtakudesuBaseUrl(c.env));
  const anime = await service.search(q);
  return ok(c, { query: q, anime, results: anime });
});

toolsRoute.get('/img', async (c) => {
  const rawUrl = (c.req.query('url') || '').trim();
  if (!rawUrl) {
    return fail(c, 'MISSING_URL', 'Parameter query ?url= wajib diisi', 400);
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return fail(c, 'INVALID_URL', 'Format URL gambar tidak valid', 400);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return fail(c, 'INVALID_PROTOCOL', 'Hanya mendukung protokol http/https', 400);
  }

  const baseUrl = getOtakudesuBaseUrl(c.env);
  const upstreamRes = await fetch(parsed.toString(), {
    headers: buildUpstreamHeaders(baseUrl, {
      Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
    }),
    redirect: 'follow',
  });

  if (!upstreamRes.ok) {
    return fail(
      c,
      'IMAGE_FETCH_FAILED',
      `Gagal mengambil gambar upstream (HTTP ${upstreamRes.status})`,
      502
    );
  }

  return new Response(upstreamRes.body, {
    status: 200,
    headers: {
      'Content-Type': upstreamRes.headers.get('Content-Type') || 'image/webp',
      'Cache-Control': 'public, max-age=86400',
      'Access-Control-Allow-Origin': '*',
    },
  });
});

toolsRoute.get('/poster', async (c) => {
  const title = (c.req.query('title') || '').trim();
  if (title.length < 2) {
    return fail(c, 'INVALID_TITLE', 'Parameter ?title= minimal 2 karakter', 400);
  }

  const service = new OtakudesuService(getOtakudesuBaseUrl(c.env));
  const matches = await service.search(title);
  const first = matches[0];

  if (!first || !first.poster) {
    return fail(c, 'POSTER_NOT_FOUND', 'Poster pengganti tidak ditemukan', 404);
  }

  return ok(c, {
    title: first.title,
    slug: first.slug,
    poster: first.poster,
  });
});

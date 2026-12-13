import { Hono } from 'hono';
import { getSamehadakuBaseUrl } from '../config/sources';
import { AppError } from '../lib/errors';
import { ok } from '../lib/response';
import { SamehadakuService } from '../providers/samehadaku/service';
import type { AppBindings } from '../types';

export const toolsRoute = new Hono<{ Bindings: AppBindings }>();
toolsRoute.get('/', (c) => {
  const baseUrl = getSamehadakuBaseUrl(c.env);
  return ok(c, { name: 'SnyderAPI', version: '1.4.0', groups: ['anime', 'tools'], providers: { anime: { engine: 'samehadaku', upstream: baseUrl } } });
});
toolsRoute.get('/search', async (c) => {
  const q = (c.req.query('q') || '').trim();
  if (!q) throw new AppError('MISSING_QUERY', 'Parameter query ?q= wajib diisi', 400);
  const anime = await new SamehadakuService(getSamehadakuBaseUrl(c.env)).search(q);
  return ok(c, { query: q, anime, results: anime });
});
toolsRoute.get('/img', async (c) => {
  const rawUrl = (c.req.query('url') || '').trim();
  if (!rawUrl) throw new AppError('MISSING_URL', 'Parameter query ?url= wajib diisi', 400);
  let parsed: URL;
  try { parsed = new URL(rawUrl); } catch { throw new AppError('INVALID_URL', 'Format URL gambar tidak valid', 400); }
  // Validasi keamanan (skema, host internal, redirect, content-type) dilakukan di SamehadakuService.fetchPoster.
  const response = await new SamehadakuService(getSamehadakuBaseUrl(c.env)).fetchPoster(parsed.toString());
  return new Response(response.body, { status: 200, headers: { 'Content-Type': response.headers.get('Content-Type') || 'image/webp', 'Cache-Control': 'public, max-age=86400', 'Access-Control-Allow-Origin': '*' } });
});
toolsRoute.get('/poster', async (c) => {
  const title = (c.req.query('title') || '').trim();
  if (title.length < 2) throw new AppError('INVALID_TITLE', 'Parameter ?title= minimal 2 karakter', 400);
  const matches = await new SamehadakuService(getSamehadakuBaseUrl(c.env)).search(title);
  const first = matches[0];
  if (!first?.poster) throw new AppError('POSTER_NOT_FOUND', 'Poster pengganti tidak ditemukan', 404);
  return ok(c, { title: first.title, slug: first.slug, poster: first.poster });
});

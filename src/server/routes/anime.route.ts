import { Hono } from 'hono';
import { getSamehadakuApiBaseUrl } from '../config/sources';
import { fail, ok } from '../lib/response';
import { SamehadakuService } from '../providers/samehadaku/service';
import type { AppBindings } from '../types';

export const animeRoute = new Hono<{ Bindings: AppBindings }>();

function getService(env?: AppBindings): SamehadakuService {
  return new SamehadakuService(getSamehadakuApiBaseUrl(env));
}

animeRoute.get('/resolve/:slug', async (c) => {
  const slug = c.req.param('slug');
  const data = await getService(c.env).resolveSlug(slug);
  return ok(c, data);
});

animeRoute.get('/home', async (c) => {
  const data = await getService(c.env).getHome();
  return ok(c, data);
});

animeRoute.get('/schedule', async (c) => {
  const data = await getService(c.env).getSchedule();
  return ok(c, data);
});

animeRoute.get('/ongoing', async (c) => {
  const page = Number(c.req.query('page') || '1') || 1;
  const data = await getService(c.env).getOngoing(page);
  return ok(c, data);
});

// Alias SnyderStream: /ongoing-anime?page=1
animeRoute.get('/ongoing-anime', async (c) => {
  const page = Number(c.req.query('page') || '1') || 1;
  const data = await getService(c.env).getOngoing(page);
  return ok(c, data);
});

animeRoute.get('/completed', async (c) => {
  const page = Number(c.req.query('page') || '1') || 1;
  const data = await getService(c.env).getCompleted(page);
  return ok(c, data);
});

// Alias SnyderStream: /complete-anime?page=1
animeRoute.get('/complete-anime', async (c) => {
  const page = Number(c.req.query('page') || '1') || 1;
  const data = await getService(c.env).getCompleted(page);
  return ok(c, data);
});

animeRoute.get('/rank', async (c) => {
  const page = Number(c.req.query('page') || '1') || 1;
  const data = await getService(c.env).getRank(page);
  return ok(c, data);
});

animeRoute.get('/genre', async (c) => {
  const data = await getService(c.env).getGenres();
  return ok(c, data);
});

animeRoute.get('/genre/:slug', async (c) => {
  const slug = c.req.param('slug');
  const page = Number(c.req.query('page') || '1') || 1;
  const data = await getService(c.env).getByGenre(slug, page);
  return ok(c, data);
});

animeRoute.get('/search', async (c) => {
  const q = (c.req.query('q') || '').trim();
  if (!q) {
    return fail(c, 'MISSING_QUERY', 'Parameter query ?q= wajib diisi', 400);
  }
  const data = await getService(c.env).search(q);
  return ok(c, data);
});

// Alias path search/:keyword
animeRoute.get('/search/:keyword', async (c) => {
  const keyword = decodeURIComponent(c.req.param('keyword') || '').trim();
  if (!keyword) {
    return fail(c, 'MISSING_QUERY', 'Kata kunci pencarian tidak boleh kosong', 400);
  }
  const data = await getService(c.env).search(keyword);
  return ok(c, data);
});

animeRoute.get('/detail/:slug', async (c) => {
  const slug = c.req.param('slug');
  const data = await getService(c.env).getDetail(slug);
  return ok(c, data);
});

// Alias SnyderStream: /anime/:slug
animeRoute.get('/anime/:slug', async (c) => {
  const slug = c.req.param('slug');
  const data = await getService(c.env).getDetail(slug);
  return ok(c, data);
});

animeRoute.get('/episode/:slug', async (c) => {
  const slug = c.req.param('slug');
  const data = await getService(c.env).getEpisode(slug);
  return ok(c, data);
});

animeRoute.get('/server/:serverId', async (c) => {
  const serverId = c.req.param('serverId');
  const streamUrl = await getService(c.env).resolveServerUrl(serverId);
  return ok(c, { url: streamUrl, embedUrl: streamUrl, streamUrl });
});

animeRoute.post('/server/:serverId', async (c) => {
  const serverId = c.req.param('serverId');
  const streamUrl = await getService(c.env).resolveServerUrl(serverId);
  return ok(c, { url: streamUrl, embedUrl: streamUrl, streamUrl });
});

animeRoute.get('/batch/:slug', async (c) => {
  const slug = c.req.param('slug');
  const data = await getService(c.env).getBatch(slug);
  return ok(c, data);
});

animeRoute.get('/unlimited', async (c) => {
  const data = await getService(c.env).getUnlimited();
  return ok(c, data);
});

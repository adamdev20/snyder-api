import { Hono } from 'hono';
import { getSamehadakuBaseUrl } from '../config/sources';
import { fail, ok } from '../lib/response';
import { SamehadakuService } from '../providers/samehadaku/service';
import type { AppBindings } from '../types';

export const animeRoute = new Hono<{ Bindings: AppBindings }>();
function getService(env?: AppBindings): SamehadakuService { return new SamehadakuService(getSamehadakuBaseUrl(env)); }

animeRoute.get('/resolve/:slug', async (c) => ok(c, await getService(c.env).resolveSlug(c.req.param('slug'))));
animeRoute.get('/home', async (c) => ok(c, await getService(c.env).getHome()));
animeRoute.get('/schedule', async (c) => ok(c, await getService(c.env).getSchedule()));
animeRoute.get('/ongoing', async (c) => ok(c, await getService(c.env).getOngoing(Number(c.req.query('page') || '1') || 1)));
animeRoute.get('/ongoing-anime', async (c) => ok(c, await getService(c.env).getOngoing(Number(c.req.query('page') || '1') || 1)));
animeRoute.get('/completed', async (c) => ok(c, await getService(c.env).getCompleted(Number(c.req.query('page') || '1') || 1)));
animeRoute.get('/complete-anime', async (c) => ok(c, await getService(c.env).getCompleted(Number(c.req.query('page') || '1') || 1)));
animeRoute.get('/rank', async (c) => ok(c, await getService(c.env).getRank(Number(c.req.query('page') || '1') || 1)));
animeRoute.get('/genre', async (c) => ok(c, await getService(c.env).getGenres()));
animeRoute.get('/genre/:slug', async (c) => ok(c, await getService(c.env).getByGenre(c.req.param('slug'), Number(c.req.query('page') || '1') || 1)));
animeRoute.get('/search', async (c) => {
  const q = (c.req.query('q') || '').trim();
  if (!q) return fail(c, 'MISSING_QUERY', 'Parameter query ?q= wajib diisi', 400);
  return ok(c, await getService(c.env).search(q));
});
animeRoute.get('/search/:keyword', async (c) => {
  const keyword = decodeURIComponent(c.req.param('keyword') || '').trim();
  if (!keyword) return fail(c, 'MISSING_QUERY', 'Kata kunci pencarian tidak boleh kosong', 400);
  return ok(c, await getService(c.env).search(keyword));
});
animeRoute.get('/detail/:slug', async (c) => ok(c, await getService(c.env).getDetail(c.req.param('slug'))));
animeRoute.get('/anime/:slug', async (c) => ok(c, await getService(c.env).getDetail(c.req.param('slug'))));
animeRoute.get('/episode/:slug', async (c) => ok(c, await getService(c.env).getEpisode(c.req.param('slug'))));
animeRoute.get('/server/:serverId', async (c) => {
  const url = await getService(c.env).resolveServerUrl(c.req.param('serverId'));
  return ok(c, { url, embedUrl: url, streamUrl: url });
});
animeRoute.post('/server/:serverId', async (c) => {
  const url = await getService(c.env).resolveServerUrl(c.req.param('serverId'));
  return ok(c, { url, embedUrl: url, streamUrl: url });
});
animeRoute.get('/batch/:slug', async (c) => ok(c, await getService(c.env).getBatch(c.req.param('slug'))));
animeRoute.get('/unlimited', async (c) => ok(c, await getService(c.env).getUnlimited()));

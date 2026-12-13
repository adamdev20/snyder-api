import { Hono } from 'hono';
import type { Context } from 'hono';
import { getAjaxActions, getSamehadakuBaseUrl } from '../config/sources';
import { AppError } from '../lib/errors';
import { ok } from '../lib/response';
import { SamehadakuService } from '../providers/samehadaku/service';
import type { AppBindings, PaginatedAnimeResult } from '../types';

export const animeRoute = new Hono<{ Bindings: AppBindings }>();

type Ctx = Context<{ Bindings: AppBindings }>;

const svc = (c: Ctx) => new SamehadakuService(getSamehadakuBaseUrl(c.env), getAjaxActions(c.env));

/** Halaman harus bilangan bulat 1..500; nilai lain jatuh ke 1 (perilaku lama dipertahankan). */
function pageParam(c: Ctx): number {
  const n = Number(c.req.query('page') || '1');
  return Number.isInteger(n) && n >= 1 && n <= 500 ? n : 1;
}

/** `data` tetap memuat items/animeList/pagination (kontrak lama); pagination juga diangkat ke envelope. */
const paged = (c: Ctx, result: PaginatedAnimeResult) => ok(c, result, { pagination: result.pagination });

const serverUrl = async (c: Ctx) => {
  const url = await svc(c).resolveServerUrl(c.req.param('serverId') ?? '');
  // `url` adalah field utama; embedUrl/streamUrl dipertahankan untuk kompatibilitas frontend lama.
  return ok(c, { url, embedUrl: url, streamUrl: url });
};

const search = async (c: Ctx, keyword: string) => {
  if (!keyword) throw new AppError('MISSING_QUERY', 'Kata kunci pencarian tidak boleh kosong', 400);
  return ok(c, await svc(c).search(keyword));
};

animeRoute.get('/resolve/:slug', async (c) => ok(c, await svc(c).resolveSlug(c.req.param('slug'))));
animeRoute.get('/home', async (c) => ok(c, await svc(c).getHome()));
animeRoute.get('/schedule', async (c) => ok(c, await svc(c).getSchedule()));
animeRoute.get('/ongoing', async (c) => paged(c, await svc(c).getOngoing(pageParam(c))));
animeRoute.get('/ongoing-anime', async (c) => paged(c, await svc(c).getOngoing(pageParam(c))));
animeRoute.get('/completed', async (c) => paged(c, await svc(c).getCompleted(pageParam(c))));
animeRoute.get('/complete-anime', async (c) => paged(c, await svc(c).getCompleted(pageParam(c))));
animeRoute.get('/rank', async (c) => paged(c, await svc(c).getRank(pageParam(c))));
animeRoute.get('/genre', async (c) => ok(c, await svc(c).getGenres()));
animeRoute.get('/genre/:slug', async (c) => paged(c, await svc(c).getByGenre(c.req.param('slug'), pageParam(c))));
animeRoute.get('/search', (c) => search(c, (c.req.query('q') || '').trim()));
animeRoute.get('/search/:keyword', (c) => {
  let keyword = c.req.param('keyword') || '';
  try { keyword = decodeURIComponent(keyword); } catch { /* pakai nilai apa adanya */ }
  return search(c, keyword.trim());
});
animeRoute.get('/detail/:slug', async (c) => ok(c, await svc(c).getDetail(c.req.param('slug'))));
animeRoute.get('/anime/:slug', async (c) => ok(c, await svc(c).getDetail(c.req.param('slug'))));
animeRoute.get('/episode/:slug', async (c) => {
  const episode = await svc(c).getEpisode(c.req.param('slug'));
  const hasPlayer = episode.mirrorList.length > 0 || episode.defaultStreamUrl !== '';
  // Episode dimuat tetapi tanpa server: sampaikan jelas, jangan pura-pura lengkap.
  return ok(c, episode, {
    message: hasPlayer ? '' : 'Episode dimuat tetapi tidak ada server player yang dapat dikenali; struktur upstream mungkin berubah',
  });
});
animeRoute.get('/server/:serverId', serverUrl);
animeRoute.post('/server/:serverId', serverUrl);
animeRoute.get('/batch/:slug', async (c) => ok(c, await svc(c).getBatch(c.req.param('slug'))));
animeRoute.get('/unlimited', async (c) => ok(c, await svc(c).getUnlimited()));

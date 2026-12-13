
import { Hono } from 'hono';
import otakudesuConfig from './configs/otakudesu.config';
import kuramanimeConfig from './configs/kuramanime.config';
import oploverzConfig from './configs/oploverz.config';
import otakudesuScraper from './scrapers/otakudesu.scraper';
import kuramanimeScraper from './scrapers/kuramanime.scraper';
import oploverzScraper from './scrapers/oploverz.scraper';
import otakudesuParser from './parsers/otakudesu.parser';
import kuramanimeParser from './parsers/kuramanime.parser';
import oploverzParser from './parsers/oploverz.parser';

const route = new Hono();
const payload = (data: unknown, pagination: unknown = null, message = '') =>
  ({ statusCode: 200, statusMessage: 'OK', message, data, pagination });
const page = (c: any) => {
  const n = Number(c.req.query('page') || 1);
  return Number.isInteger(n) && n > 0 && n <= 500 ? n : 1;
};
const segment = (value: string) => encodeURIComponent(value);
const otaku = async (path: string, sanitize = false) =>
  otakudesuScraper.scrapeDOM(path, otakudesuConfig.baseUrl, sanitize);
const kurama = async (path: string) =>
  kuramanimeScraper.scrapeDOM(path, kuramanimeConfig.baseUrl);
const oplo = async (path: string) =>
  oploverzScraper.scrapeDOM(path, oploverzConfig.baseUrl);

// Otakudesu endpoints from Wajik Anime API.
const o = new Hono();
o.get('/', (c) => c.json(payload({ provider: 'otakudesu', endpoints: ['home','schedule','anime','genre','ongoing','completed','search','genre/:genreId','batch/:batchId','anime/:animeId','episode/:episodeId','server/:serverId'] })));
o.get('/home', async c => c.json(payload(otakudesuParser.parseHome(await otaku('/', false)))));
o.get('/schedule', async c => c.json(payload({ scheduleList: otakudesuParser.parseSchedules(await otaku('/jadwal-rilis/')) })));
o.get('/anime', async c => c.json(payload({ list: otakudesuParser.parseAllAnimes(await otaku('/anime-list/', true)) })));
o.get('/genre', async c => c.json(payload({ genreList: otakudesuParser.parseAllGenres(await otaku('/genre-list/')) })));
o.get('/ongoing', async c => { const p=page(c), d=await otaku(p>1?`/ongoing-anime/page/${p}/`:'/ongoing-anime/'); return c.json(payload({animeList:otakudesuParser.parseOngoingAnimes(d)},otakudesuParser.parsePagination(d))); });
o.get('/completed', async c => { const p=page(c), d=await otaku(p>1?`/complete-anime/page/${p}/`:'/complete-anime/'); return c.json(payload({animeList:otakudesuParser.parseCompletedAnimes(d)},otakudesuParser.parsePagination(d))); });
o.get('/search', async c => { const q=(c.req.query('q')||'').trim(); if(!q) return c.json(payload(null,null,'Parameter ?q= wajib diisi'),400); return c.json(payload({animeList:otakudesuParser.parseSearchedAnimes(await otaku(`/?s=${encodeURIComponent(q)}&post_type=anime`))})); });
o.get('/genre/:genreId', async c => { const p=page(c), id=segment(c.req.param('genreId')), d=await otaku(p>1?`/genres/${id}/page/${p}/`:`/genres/${id}/`); return c.json(payload({animeList:otakudesuParser.parseAnimesByGenre(d)},otakudesuParser.parsePagination(d))); });
o.get('/batch/:batchId', async c => c.json(payload({details:otakudesuParser.parseBatchDetails(await otaku(`/batch/${segment(c.req.param('batchId'))}/`))})));
o.get('/anime/:animeId', async c => c.json(payload({details:otakudesuParser.parseAnimeDetails(await otaku(`/anime/${segment(c.req.param('animeId'))}/`))})));
o.get('/episode/:episodeId', async c => { const id=segment(c.req.param('episodeId')), d=await otaku(`/episode/${id}/`); return c.json(payload({details:await otakudesuParser.parseEpisodeDetails(d,new URL(`/episode/${id}/`,otakudesuConfig.baseUrl).toString())})); });
o.get('/server/:serverId', async c => c.json(payload({details:await otakudesuParser.parseServerDetails(c.req.param('serverId'))})));
o.post('/server/:serverId', async c => c.json(payload({details:await otakudesuParser.parseServerDetails(c.req.param('serverId'))})));
route.route('/otakudesu', o);

// Oploverz endpoints from Wajik Anime API.
const p = new Hono();
p.get('/', c => c.json(payload({provider:'oploverz',endpoints:['home','schedule','anime','anime/:animeId','episode/:episodeId','search']})));
p.get('/home', async c => c.json(payload(oploverzParser.parseHome(await oplo('/')))));
p.get('/schedule', async c => c.json(payload(oploverzParser.parseSchedule(await oplo('/jadwal-rilis/')))));
p.get('/anime', async c => c.json(payload(oploverzParser.parseAnimeDirectory(await oplo('/anime/list-mode/')))));
p.get('/search', async c => { const q=(c.req.query('q')||'').trim(); if(!q) return c.json(payload(null,null,'Parameter ?q= wajib diisi'),400); return c.json(payload({animeList:oploverzParser.parseSearchedAnimes(await oplo(`/?s=${encodeURIComponent(q)}`))})); });
p.get('/anime/:animeId', async c => c.json(payload({details:oploverzParser.parseAnimeDetails(await oplo(`/anime/${segment(c.req.param('animeId'))}/`))})));
p.get('/episode/:episodeId', async c => c.json(payload({details:oploverzParser.parseEpisodeDetails(await oplo(`/${segment(c.req.param('episodeId'))}/`))})));
route.route('/oploverz', p);

// Kuramanime endpoints from Wajik Anime API.
const k = new Hono();
k.get('/', c => c.json(payload({provider:'kuramanime',endpoints:['home','anime','schedule','properties/:propertyType','properties/:propertyType/:propertyId','anime/:animeId/:animeSlug','batch/:animeId/:animeSlug/:batchId','episode/:animeId/:animeSlug/:episodeId']})));
k.get('/home', async c => c.json(payload(kuramanimeParser.parseHome(await kurama('/')))));
k.get('/anime', async c => { const status=c.req.query('status')||'', search=c.req.query('search')||'', p=page(c), sort=c.req.query('sort')|| (status==='ongoing'?'updated':'latest'); const order=sort==='a-z'?'ascending':sort==='z-a'?'descending':sort; const path=status?`/quick/${status==='completed'?'finished':segment(status)}?order_by=${encodeURIComponent(order)}&page=${p}`:`/anime?order_by=${encodeURIComponent(order)}&page=${p}${search?`&search=${encodeURIComponent(search)}`:''}`; const d=await kurama(path); return c.json(payload({animeList:status==='ongoing'?undefined:kuramanimeParser.parseAnimes(d),episodeList:status==='ongoing'?kuramanimeParser.parseEpisodes(d):undefined},kuramanimeParser.parsePagination(d))); });
k.get('/schedule', async c => { const p=page(c), day=c.req.query('day')||'all', d=await kurama(`/schedule?scheduled_day=${encodeURIComponent(day)}&page=${p}`); return c.json(payload({animeList:kuramanimeParser.parseScheduledAnimes(d)},kuramanimeParser.parsePagination(d))); });
k.get('/properties/:propertyType', async c => { const t=segment(c.req.param('propertyType')); return c.json(payload({propertyType:t,propertyList:kuramanimeParser.parseProperties(await kurama(`/properties/${t}`))})); });
k.get('/properties/:propertyType/:propertyId', async c => { const t=segment(c.req.param('propertyType')), id=segment(c.req.param('propertyId')), p=page(c), sort=c.req.query('sort')||'latest', d=await kurama(`/properties/${t}/${id}?order_by=${encodeURIComponent(sort)}&page=${p}`); return c.json(payload({animeList:kuramanimeParser.parseAnimes(d)},kuramanimeParser.parsePagination(d))); });
k.get('/anime/:animeId/:animeSlug', async c => { const params={animeId:c.req.param('animeId'),animeSlug:c.req.param('animeSlug')}; return c.json(payload({details:kuramanimeParser.parseAnimeDetails(await kurama(`/anime/${segment(params.animeId)}/${segment(params.animeSlug)}`),params)})); });
k.get('/batch/:animeId/:animeSlug/:batchId', async c => {
  const params={animeId:c.req.param('animeId'),animeSlug:c.req.param('animeSlug'),batchId:c.req.param('batchId')};
  const mainPath=`/anime/${segment(params.animeId)}/${segment(params.animeSlug)}/batch/${segment(params.batchId)}`;
  const secret=await kuramanimeScraper.scrapeSecret(`${kuramanimeConfig.baseUrl}${mainPath}`);
  const d=await kurama(`${mainPath}?Ub3BzhijicHXZdv=${encodeURIComponent(secret)}&C2XAPerzX1BM7V9=kuramadrive&page=1`);
  return c.json(payload({details:kuramanimeParser.parseBatchDetails(d,params)}));
});
k.get('/episode/:animeId/:animeSlug/:episodeId', async c => {
  const params={animeId:c.req.param('animeId'),animeSlug:c.req.param('animeSlug'),episodeId:c.req.param('episodeId')};
  const mainPath=`/anime/${segment(params.animeId)}/${segment(params.animeSlug)}/episode/${segment(params.episodeId)}`;
  const secret=await kuramanimeScraper.scrapeSecret(`${kuramanimeConfig.baseUrl}${mainPath}`);
  const d=await kurama(`${mainPath}?Ub3BzhijicHXZdv=${encodeURIComponent(secret)}&C2XAPerzX1BM7V9=kuramadrive&page=1`);
  return c.json(payload({details:kuramanimeParser.parseEpisodeDetails(d,params)}));
});
route.route('/kuramanime', k);

route.get('/', c => c.json(payload({name:'SnyderAPI',version:'2.0.0',providers:['otakudesu','kuramanime','oploverz'],routes:['/otakudesu','/kuramanime','/oploverz','/samehadaku (OFF)']})));
export default route;

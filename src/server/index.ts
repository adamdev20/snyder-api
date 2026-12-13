import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getAllowedOrigins, getSamehadakuApiBaseUrl } from './config/sources';
import { fail, ok } from './lib/response';
import { animeRoute } from './routes/anime.route';
import { toolsRoute } from './routes/tools.route';
import type { AppBindings } from './types';

const app = new Hono<{ Bindings: AppBindings }>();

app.use('/v1/*', async (c, next) => {
  const allowed = getAllowedOrigins(c.env);
  const middleware = cors({
    origin: (origin) => {
      if (!origin) return '*';
      return allowed.includes(origin) ? origin : '*';
    },
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
  });
  return middleware(c, next);
});

app.use('/health', cors({ origin: '*', allowMethods: ['GET', 'OPTIONS'] }));

app.get('/health', (c) => {
  return ok(c, {
    service: 'snyder-api',
    upstream: getSamehadakuApiBaseUrl(c.env),
    timestamp: new Date().toISOString(),
  });
});

app.route('/v1/anime', animeRoute);
app.route('/v1', toolsRoute);

app.notFound((c) => {
  if (c.req.path.startsWith('/v1/') || c.req.path === '/health') {
    return fail(c, 'ENDPOINT_NOT_FOUND', 'Route ' + c.req.path + ' tidak tersedia', 404);
  }
  if (c.env?.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text('SnyderAPI aktif. Akses /health atau /v1/anime/home', 200);
});

app.onError((err, c) => {
  return fail(
    c,
    'UPSTREAM_OR_SERVER_ERROR',
    err.message || 'Terjadi kesalahan internal pada server',
    502
  );
});

export default app;

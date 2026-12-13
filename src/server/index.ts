import { Hono } from 'hono';
import { cors } from 'hono/cors';
import wajikRoute from './wajik/routes';

const app = new Hono();

app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400,
}));

app.get('/health', (c) => c.json({
  status: 'success',
  service: 'SnyderAPI',
  version: '2.0.0',
  providers: ['otakudesu', 'kuramanime', 'oploverz'],
  timestamp: new Date().toISOString(),
}));

app.route('/v1', wajikRoute);
app.get('/v1/samehadaku', (c) => c.json({
  statusCode: 200,
  statusMessage: 'OK',
  message: 'Provider Samehadaku pada source Wajik berstatus OFF.',
  data: { provider: 'samehadaku', status: 'OFF' },
  pagination: null,
}));

app.notFound((c) => c.json({
  statusCode: 404,
  statusMessage: 'Not Found',
  message: `Route ${c.req.path} tidak tersedia`,
  data: null,
  pagination: null,
}, 404));

app.onError((error, c) => {
  const candidate = error as { status?: number; message?: string };
  const status = typeof candidate.status === 'number' && candidate.status >= 400 && candidate.status <= 599
    ? candidate.status
    : 502;
  return new Response(JSON.stringify({
    statusCode: status,
    statusMessage: status === 404 ? 'Not Found' : 'Upstream Error',
    message: candidate.message || 'Terjadi kesalahan saat mengambil data dari upstream',
    data: null,
    pagination: null,
  }), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
});

export default app;

import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { resolveServerUrl } from '../src/server/providers/samehadaku/resolver';
import { encodeServerRef } from '../src/server/providers/samehadaku/serverToken';
import { fetchHtmlCached, safeFetch } from '../src/server/lib/http';
import { assertPublicHttpUrl } from '../src/server/lib/urlSafety';
import { AppError } from '../src/server/lib/errors';

const BASE = 'https://v2.samehadaku.how';
const TOKEN = encodeServerRef({ post: '777', nume: '2', type: 'schtml', episode: 'skyb-episode-1-sub-indo' });
const realFetch = globalThis.fetch;
let calls: Array<{ url: string; init?: RequestInit }> = [];

function mockFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  calls = [];
  globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    return handler(url, init);
  }) as typeof fetch;
}
afterEach(() => { globalThis.fetch = realFetch; });

const rejectsWith = (p: Promise<unknown>, code: string) =>
  assert.rejects(p, (e: unknown) => e instanceof AppError && e.code === code);

test('resolve sukses: POST player_ajax ke endpoint dari konfigurasi dan mengembalikan iframe src', async () => {
  mockFetch(() => new Response('<iframe src="https://stream-host.net/embed/xyz" frameborder="0"></iframe>'));
  const url = await resolveServerUrl(TOKEN, BASE);
  assert.equal(url, 'https://stream-host.net/embed/xyz');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, `${BASE}/wp-admin/admin-ajax.php`);
  assert.equal(calls[0].init?.method, 'POST');
  const body = new URLSearchParams(String(calls[0].init?.body));
  assert.deepEqual(Object.fromEntries(body), { action: 'player_ajax', post: '777', nume: '2', type: 'schtml' });
  const headers = calls[0].init?.headers as Record<string, string>;
  assert.equal(headers['X-Requested-With'], 'XMLHttpRequest');
  assert.equal(headers['Referer'], `${BASE}/episode/skyb-episode-1-sub-indo/`);
});

test('domain upstream hanya dari konfigurasi (ganti BASE -> endpoint ikut berubah)', async () => {
  mockFetch(() => new Response('<iframe src="https://stream-host.net/e/1"></iframe>'));
  await resolveServerUrl(TOKEN, 'https://new-domain.test');
  assert.equal(calls[0].url, 'https://new-domain.test/wp-admin/admin-ajax.php');
});

test('memilih iframe aman pertama; melewati yang tidak aman', async () => {
  mockFetch(() => new Response('<iframe src="https://googleads.g.doubleclick.net/x"></iframe><iframe src="https://stream-host.net/e/2"></iframe>'));
  assert.equal(await resolveServerUrl(TOKEN, BASE), 'https://stream-host.net/e/2');
});

test('respons "0" dari admin-ajax -> SERVER_UNRESOLVED (bukan sukses)', async () => {
  mockFetch(() => new Response('0'));
  await rejectsWith(resolveServerUrl(TOKEN, BASE), 'SERVER_UNRESOLVED');
});
test('iframe ke localhost -> UNSAFE_URL', async () => {
  mockFetch(() => new Response('<iframe src="http://127.0.0.1:80/admin"></iframe>'));
  await rejectsWith(resolveServerUrl(TOKEN, BASE), 'UNSAFE_URL');
});
test('iframe ke domain iklan saja -> UNSUPPORTED_SERVER', async () => {
  mockFetch(() => new Response('<iframe src="https://bit.ly/abc"></iframe>'));
  await rejectsWith(resolveServerUrl(TOKEN, BASE), 'UNSUPPORTED_SERVER');
});
test('serverId tidak valid -> INVALID_SERVER_ID dan TIDAK ada request keluar', async () => {
  mockFetch(() => new Response('x'));
  await rejectsWith(resolveServerUrl('bogus', BASE), 'INVALID_SERVER_ID');
  const legacy = Buffer.from(JSON.stringify({ url: 'http://169.254.169.254/' })).toString('base64url');
  await rejectsWith(resolveServerUrl(legacy, BASE), 'INVALID_SERVER_ID');
  assert.equal(calls.length, 0);
});

test('HTTP 403 -> UPSTREAM_BLOCKED', async () => {
  mockFetch(() => new Response('forbidden', { status: 403 }));
  await rejectsWith(resolveServerUrl(TOKEN, BASE), 'UPSTREAM_BLOCKED');
});
test('HTTP 500 -> UPSTREAM_ERROR', async () => {
  mockFetch(() => new Response('boom', { status: 500 }));
  await rejectsWith(resolveServerUrl(TOKEN, BASE), 'UPSTREAM_ERROR');
});
test('network error -> UPSTREAM_UNREACHABLE', async () => {
  mockFetch(() => { throw new TypeError('fetch failed'); });
  await rejectsWith(resolveServerUrl(TOKEN, BASE), 'UPSTREAM_UNREACHABLE');
});
test('timeout -> UPSTREAM_TIMEOUT', async () => {
  mockFetch(() => { const e = new Error('t'); e.name = 'TimeoutError'; throw e; });
  await rejectsWith(resolveServerUrl(TOKEN, BASE), 'UPSTREAM_TIMEOUT');
});
test('redirect pada POST -> UPSTREAM_REDIRECT (tidak diikuti)', async () => {
  mockFetch(() => new Response(null, { status: 301, headers: { Location: 'https://other.test/wp-admin/admin-ajax.php' } }));
  await rejectsWith(resolveServerUrl(TOKEN, BASE), 'UPSTREAM_REDIRECT');
  assert.equal(calls.length, 1);
});

test('GET: redirect ke domain lain -> UPSTREAM_REDIRECT dengan petunjuk konfigurasi', async () => {
  mockFetch(() => new Response(null, { status: 302, headers: { Location: 'https://moved.test/' } }));
  await assert.rejects(fetchHtmlCached(`${BASE}/x/`, BASE, 0), (e: unknown) => e instanceof AppError && e.code === 'UPSTREAM_REDIRECT' && /SAMEHADAKU_BASE_URL/.test(e.message));
  assert.equal(calls.length, 1);
});
test('GET: redirect di host sama diikuti', async () => {
  mockFetch((url) => url.endsWith('/a/') ? new Response(null, { status: 301, headers: { Location: '/b/' } }) : new Response('<html><title>ok</title></html>'));
  assert.match(await fetchHtmlCached(`${BASE}/a/`, BASE, 0), /ok/);
  assert.equal(calls.length, 2);
});
test('GET: 404 -> NOT_FOUND; halaman tantangan Cloudflare -> UPSTREAM_BLOCKED; body kosong -> UPSTREAM_ERROR', async () => {
  mockFetch(() => new Response('nf', { status: 404 }));
  await rejectsWith(fetchHtmlCached(`${BASE}/x/`, BASE, 0), 'NOT_FOUND');
  mockFetch(() => new Response('<html><head><title>Just a moment...</title></head></html>'));
  await rejectsWith(fetchHtmlCached(`${BASE}/x/`, BASE, 0), 'UPSTREAM_BLOCKED');
  mockFetch(() => new Response('   '));
  await rejectsWith(fetchHtmlCached(`${BASE}/x/`, BASE, 0), 'UPSTREAM_ERROR');
});

test('proxy gambar: redirect ke alamat privat diblokir sebelum request kedua', async () => {
  mockFetch(() => new Response(null, { status: 302, headers: { Location: 'http://169.254.169.254/latest/meta-data' } }));
  await rejectsWith(safeFetch('https://img-host.net/p.jpg', { validateTarget: assertPublicHttpUrl }), 'UNSAFE_URL');
  assert.equal(calls.length, 1);
});
test('proxy gambar: URL awal privat ditolak tanpa request', async () => {
  mockFetch(() => new Response('x'));
  await rejectsWith(safeFetch('http://10.0.0.5/p.jpg', { validateTarget: assertPublicHttpUrl }), 'UNSAFE_URL');
  assert.equal(calls.length, 0);
});
test('redirect berantai > 3 hop ditolak', async () => {
  mockFetch(() => new Response(null, { status: 302, headers: { Location: '/next/' } }));
  await rejectsWith(fetchHtmlCached(`${BASE}/x/`, BASE, 0), 'UPSTREAM_REDIRECT');
});

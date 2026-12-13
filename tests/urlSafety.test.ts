import test from 'node:test';
import assert from 'node:assert/strict';
import { assertSafePlayerUrl, safePlayerUrlOrNull } from '../src/server/lib/urlSafety';
import { AppError } from '../src/server/lib/errors';

const BASE = 'https://v2.samehadaku.how';

test('menerima URL player publik http/https', () => {
  assert.equal(assertSafePlayerUrl('https://stream-host.net/v/abc?x=1', BASE), 'https://stream-host.net/v/abc?x=1');
  assert.equal(assertSafePlayerUrl('http://stream-host.net/v/abc', BASE), 'http://stream-host.net/v/abc');
  assert.equal(assertSafePlayerUrl('//cdn.stream-host.net/e/1', BASE), 'https://cdn.stream-host.net/e/1');
  assert.equal(assertSafePlayerUrl('https://stream-host.net/hls/master.m3u8', BASE), 'https://stream-host.net/hls/master.m3u8');
});

const REJECTED = [
  'ftp://stream-host.net/x',
  'javascript:alert(1)',
  'data:text/html,<script>1</script>',
  'file:///etc/passwd',
  'http://localhost/x',
  'http://localhost./x',
  'http://app.localhost/x',
  'http://localhost:8080/x',
  'http://127.0.0.1/x',
  'http://2130706433/x', // desimal -> 127.0.0.1
  'http://0x7f.1/x', // heksadesimal -> 127.0.0.1
  'http://0.0.0.0/x',
  'http://10.1.2.3/x',
  'http://172.16.5.4/x',
  'http://192.168.0.1/x',
  'http://169.254.169.254/latest/meta-data',
  'http://100.64.0.1/x',
  'http://[::1]/x',
  'http://[::ffff:127.0.0.1]/x',
  'http://[fd00::1]/x',
  'http://metadata/x',
  'http://metadata.google.internal/x',
  'http://printer.local/x',
  'http://user:pass@stream-host.net/x',
  'https://stream-host.net:8443/x',
  'https://stream-host.net/poster.jpg',
  'https://stream-host.net/app.js',
  'https://stream-host.net/file.zip',
  'https://googleads.g.doubleclick.net/pagead/x',
  'https://bit.ly/abc',
  'https://www.facebook.com/plugins/page.php',
  'https://sub.adsterra.com/x',
];

for (const url of REJECTED) {
  test(`menolak ${url}`, () => {
    assert.throws(() => assertSafePlayerUrl(url, BASE), (e: unknown) => e instanceof AppError && ['UNSAFE_URL', 'UNSUPPORTED_SERVER'].includes(e.code));
    assert.equal(safePlayerUrlOrNull(url, BASE), null);
  });
}

test('host mirip domain iklan tetapi bukan subdomain tidak ikut diblokir', () => {
  assert.equal(safePlayerUrlOrNull('https://notbit.ly.stream-host.net/x', BASE) !== null, true);
  assert.equal(safePlayerUrlOrNull('https://mybit.ly/x', BASE) !== null, true);
});

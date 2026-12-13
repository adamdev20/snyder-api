import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeServerRef, encodeServerRef } from '../src/server/providers/samehadaku/serverToken';
import { AppError } from '../src/server/lib/errors';

const ref = { post: '123456', nume: '2', type: 'schtml', episode: 'skyb-episode-1-sub-indo' };
const b64url = (s: string) => Buffer.from(s).toString('base64url');

test('encode/decode round-trip', () => {
  const token = encodeServerRef(ref);
  assert.match(token, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(decodeServerRef(token), ref);
});

const BAD: Array<[string, string]> = [
  ['kosong', ''],
  ['bukan base64', '!!!***'],
  ['bukan JSON', b64url('hello')],
  ['token lama berisi URL (tidak lagi diterima)', b64url(JSON.stringify({ url: 'http://169.254.169.254/' }))],
  ['post non-numerik', b64url(JSON.stringify({ p: '1;DROP', n: '1', t: 'schtml', e: 'a-b' }))],
  ['nume terlalu panjang', b64url(JSON.stringify({ p: '1', n: '12345', t: 'schtml', e: 'a-b' }))],
  ['type berisi karakter aneh', b64url(JSON.stringify({ p: '1', n: '1', t: 'x&action=evil', e: 'a-b' }))],
  ['slug mengandung path traversal', b64url(JSON.stringify({ p: '1', n: '1', t: 'schtml', e: '../../admin' }))],
  ['JSON null', b64url('null')],
  ['terlalu panjang', 'A'.repeat(600)],
];
for (const [name, token] of BAD) {
  test(`menolak token: ${name}`, () => {
    assert.throws(() => decodeServerRef(token), (e: unknown) => e instanceof AppError && e.code === 'INVALID_SERVER_ID' && e.status === 400);
  });
}

test('encode menolak data tidak valid', () => {
  assert.throws(() => encodeServerRef({ ...ref, post: 'abc' }), (e: unknown) => e instanceof AppError);
});

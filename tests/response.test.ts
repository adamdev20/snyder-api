import test from 'node:test';
import assert from 'node:assert/strict';
import { buildError, buildSuccess, CREATOR } from '../src/server/lib/response';

test('envelope sukses', () => {
  const r = buildSuccess({ url: 'https://stream-host.net/v/1' });
  assert.deepEqual(r, { status: 'success', creator: 'Adam Snyder', message: '', data: { url: 'https://stream-host.net/v/1' }, pagination: null });
  assert.equal(CREATOR, 'Adam Snyder');
});
test('envelope sukses dengan pagination objek', () => {
  const pagination = { currentPage: 1, hasNextPage: true, hasPrevPage: false, nextPage: 2, prevPage: null, totalPages: 5 };
  assert.deepEqual(buildSuccess([], { pagination }).pagination, pagination);
});
test('envelope error tidak membawa data palsu', () => {
  const r = buildError('SERVER_UNRESOLVED', 'gagal');
  assert.equal(r.status, 'error');
  assert.equal(r.data, null);
  assert.equal(r.pagination, null);
  assert.equal(r.message, 'gagal');
  assert.deepEqual(r.error, { code: 'SERVER_UNRESOLVED', message: 'gagal' });
});

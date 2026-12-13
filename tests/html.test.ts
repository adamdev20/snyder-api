import test from 'node:test';
import assert from 'node:assert/strict';
import { extractIframeSources } from '../src/server/lib/html';

test('mengambil src iframe berurutan dan decode entity', () => {
  const html = `<div><iframe src="https://a.test/e?x=1&amp;y=2" width=1></iframe><IFRAME SRC='https://b.test/e'></IFRAME></div>`;
  assert.deepEqual(extractIframeSources(html), ['https://a.test/e?x=1&y=2', 'https://b.test/e']);
});
test('fallback ke data-src, abaikan about:blank/javascript/data', () => {
  assert.deepEqual(extractIframeSources('<iframe src="about:blank" data-src="https://c.test/p"></iframe>'), ['https://c.test/p']);
  assert.deepEqual(extractIframeSources('<iframe src="javascript:alert(1)"></iframe><iframe src="data:text/html,x"></iframe>'), []);
});
test('tanpa iframe -> kosong (mis. respons "0" dari admin-ajax)', () => {
  assert.deepEqual(extractIframeSources('0'), []);
  assert.deepEqual(extractIframeSources(''), []);
});

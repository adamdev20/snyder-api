/**
 * Membutuhkan dependensi terpasang (`npm install`) karena parser memakai cheerio.
 * Fixture di bawah SINTETIS: dibuat mengikuti struktur data-post/data-nume/data-type yang didokumentasikan
 * scraper komunitas; BUKAN hasil tangkapan halaman Samehadaku asli.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseEpisodeDetail, parseServerEntries } from '../src/server/providers/samehadaku/parser';
import { decodeServerRef } from '../src/server/providers/samehadaku/serverToken';

const BASE = 'https://v2.samehadaku.how';
const SLUG = 'skyb-episode-1-sub-indo';
const FIXTURE = `<html><body><h1>SkyB Episode 1 Sub Indo</h1>
<div id="player"><iframe src="https://googleads.g.doubleclick.net/ad"></iframe></div>
<div id="server"><ul>
  <li><div class="east_player_option" data-post="9001" data-nume="1" data-type="schtml"><span>Premium 720p</span></div></li>
  <li><div class="east_player_option" data-post="9001" data-nume="2" data-type="schtml"><span>Mega 480p</span></div></li>
  <li><div class="east_player_option" data-post="9001" data-nume="2" data-type="schtml"><span>Duplikat</span></div></li>
  <li><div data-post="9001" data-nume="3"><span>Tanpa type</span></div></li>
  <li><div data-post="abc" data-nume="4" data-type="schtml"><span>Post tidak valid</span></div></li>
</ul></div>
<a href="https://some-host.net/x">Server VIP</a><button data-url="https://evil.test/x">Mirror</button>
</body></html>`;

test('parseServerEntries: hanya entri lengkap & valid, tanpa duplikat', () => {
  const entries = parseServerEntries(FIXTURE, SLUG);
  assert.deepEqual(entries.map((e) => [e.ref.nume, e.label]), [['1', 'Premium 720p'], ['2', 'Mega 480p']]);
});

test('parseEpisodeDetail: serverId dapat di-decode; link/button biasa tidak dijadikan server; iframe iklan tidak jadi default', () => {
  const ep = parseEpisodeDetail(FIXTURE, SLUG, BASE);
  assert.equal(ep.mirrorList.length, 2);
  assert.deepEqual(decodeServerRef(ep.mirrorList[0].serverId), { post: '9001', nume: '1', type: 'schtml', episode: SLUG });
  assert.equal(ep.mirrorList[0].quality, '720p');
  assert.equal(ep.defaultStreamUrl, '');
  assert.equal(ep.streamUrl, '');
});

# SnyderAPI v2.0 — Multi-provider Anime REST API

SnyderAPI menggabungkan portal dokumentasi React milik Snyder dengan parser/scraper dari Wajik Anime API. Deployment ditargetkan ke **Cloudflare Pages** (bukan server Express yang berjalan terus-menerus).

## Provider & base routes

Semua endpoint menggunakan prefix `https://api.adamsnyder.my.id/v1`:

- `/otakudesu` — katalog, home, jadwal, genre, ongoing, completed, search, detail anime/episode/batch, server.
- `/kuramanime` — home, katalog/filter, jadwal, properties, detail anime, batch, episode.
- `/oploverz` — home, jadwal, direktori, search, detail anime, episode.
- `/samehadaku` — status provider Samehadaku pada source Wajik adalah OFF.
- `/` — metadata API; `/health` — health check.

Contoh: `/v1/otakudesu/ongoing?page=1`, `/v1/kuramanime/anime?status=ongoing`, `/v1/oploverz/schedule`.

## Runtime

Wajik versi asal memakai Express. Modul parser, scraper, schema, helper, interface, dan konfigurasi Wajik disalin ke `src/server/wajik`; routing HTTP diadaptasi ke Hono agar dapat berjalan pada Cloudflare Pages Functions. `functions/[[path]].ts` meneruskan request API ke Hono dan membiarkan request dokumentasi/static assets diteruskan ke Pages.

## Local development

```bash
npm install
npm run build
npm run dev
```

Untuk uji Pages Functions lokal, jalankan Vite dan Wrangler Pages sesuai workflow Cloudflare Pages. `npm run dev:pages` menjalankan Pages preview untuk output `dist` setelah build.

## Deploy

1. Push repository ke GitHub.
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
3. Build command: `npm run build`.
4. Build output directory: `dist`.
5. Root directory: `/`.
6. Tambahkan custom domain `api.adamsnyder.my.id` pada project Pages dan ikuti instruksi DNS Cloudflare.
7. Setelah deploy, cek `/health` dan endpoint provider.

## Catatan kompatibilitas

- Parser scraping bergantung pada struktur HTML dan proteksi anti-bot upstream; format situs dapat berubah sewaktu-waktu.
- Endpoint Kuramanime batch dan episode mengambil secret upstream secara dinamis seperti implementasi sumber Wajik; endpoint ini tetap rentan berubah jika mekanisme upstream berubah.
- URL upstream saat ini mengikuti konfigurasi sumber Wajik. Jika upstream berubah, ubah konfigurasi di `src/server/wajik/configs/`.
- Provider Samehadaku pada Wajik memang berstatus OFF; endpoint `/v1/samehadaku` hanya melaporkan status tersebut.

## License

SnyderAPI keeps its existing project license/attribution. Wajik-derived parser and scraper modules retain their upstream MIT license; see `LICENSE-WAJIK` for the applicable terms.

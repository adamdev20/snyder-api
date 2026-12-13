# SnyderAPI v1.3 — Samehadaku Provider

SnyderAPI adalah REST API berbasis **Hono + Cheerio** di Cloudflare Workers, terintegrasi dengan portal dokumentasi React dan kompatibel dengan frontend `stream.adamsnyder.my.id`.

## Provider dan konfigurasi upstream

Provider anime aktif: **Samehadaku**.

Base URL dikendalikan dari satu variabel:

```toml
[vars]
SAMEHADAKU_BASE_URL = "https://v2.samehadaku.how"
```

Jika domain upstream berpindah tetapi struktur halaman masih kompatibel, cukup ubah `SAMEHADAKU_BASE_URL` di `wrangler.toml` atau Cloudflare Workers → Settings → Variables and Secrets. Parser dan route tidak perlu diubah hanya untuk pergantian domain.

## Struktur modular

- `src/server/config/sources.ts` — konfigurasi domain upstream tunggal.
- `src/server/providers/samehadaku/parser.ts` — parser HTML katalog, detail, episode, dan mirror.
- `src/server/providers/samehadaku/service.ts` — request upstream dan service provider.
- `src/server/routes/anime.route.ts` — kontrak endpoint publik Snyder API.
- `src/server/routes/tools.route.ts` — metadata provider dan utilitas.

## Endpoint utama

- `GET /health`
- `GET /v1/anime/home`
- `GET /v1/anime/ongoing?page=1`
- `GET /v1/anime/completed?page=1`
- `GET /v1/anime/search?q=keyword`
- `GET /v1/anime/detail/:slug`
- `GET /v1/anime/episode/:slug`
- `GET /v1/anime/server/:serverId`

Endpoint publik dipertahankan agar frontend tidak perlu mengganti pola URL. Samehadaku v2 menggunakan halaman anime `/anime/:slug/` dan halaman episode `/:episode-slug/`; service provider menangani perbedaan rute ini secara internal.

## Build dan deploy

```bash
npm install
npm run build
npx wrangler deploy
```

## Catatan pengujian

Parser dibuat berdasarkan struktur halaman Samehadaku v2 yang terlihat saat revisi. Struktur HTML upstream dapat berubah sewaktu-waktu. Uji endpoint `/home`, `/detail/:slug`, dan `/episode/:slug` setelah deploy; resolver `/server/:serverId` hanya bisa mengembalikan URL jika halaman episode memuat URL embed yang dapat dibaca dari atribut HTML.

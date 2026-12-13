# SnyderAPI v2 — Modular Samehadaku REST API (`api.adamsnyder.my.id`)

SnyderAPI adalah backend Hono untuk Cloudflare Workers. Frontend SnyderStream cukup memakai endpoint SnyderAPI yang stabil; detail upstream Samehadaku ditangani di modul provider.

## Ganti alamat upstream dari satu tempat

Ubah hanya `SAMEHADAKU_API_BASE_URL` di `wrangler.toml`, atau melalui Cloudflare Dashboard → Workers & Pages → snyder-api → Settings → Variables and Secrets.

Nilai default saat ini mengikuti dokumentasi endpoint Samehadaku yang diberikan: `https://www.sankavollerei.web.id/anime/samehadaku`. Jika host atau prefix API berubah, cukup perbarui variabel tersebut selama pola endpoint-nya tetap kompatibel.

## Arsitektur modular

- `src/server/config/sources.ts` — satu sumber konfigurasi URL upstream.
- `src/server/providers/samehadaku/service.ts` — adapter HTTP, normalisasi katalog, detail anime, episode, mirror, dan server.
- `src/server/routes/` — kontrak endpoint SnyderAPI yang tetap stabil.
- `src/data/apiRegistry.ts` — dokumentasi endpoint pada portal.

## Endpoint publik SnyderAPI

- `GET /health`
- `GET /v1`
- `GET /v1/search?q=...`
- `GET /v1/anime/home`
- `GET /v1/anime/ongoing?page=1`
- `GET /v1/anime/completed?page=1`
- `GET /v1/anime/rank?page=1`
- `GET /v1/anime/schedule`
- `GET /v1/anime/genre` dan `/v1/anime/genre/:slug`
- `GET /v1/anime/detail/:slug`
- `GET /v1/anime/episode/:slug`
- `GET /v1/anime/server/:serverId`
- `GET /v1/anime/batch/:slug`
- `GET /v1/anime/unlimited`

## Catatan kompatibilitas

SnyderAPI mempertahankan bentuk endpoint internal yang sebelumnya dipakai frontend. Adapter melakukan normalisasi field umum dari respons JSON upstream. Struktur respons live Samehadaku tetap perlu dites setelah deploy; bila nama field upstream berbeda, penyesuaian dilakukan di `providers/samehadaku/service.ts`, bukan di routes atau frontend.

# SnyderAPI v1.4 — Samehadaku Provider

REST API berbasis **Hono + Cheerio** di Cloudflare Workers, dengan portal dokumentasi React. Provider anime aktif: **Samehadaku**.

## Konfigurasi upstream (satu tempat)

```toml
# wrangler.toml
[vars]
SAMEHADAKU_BASE_URL = "https://v2.samehadaku.how"
```

Jika domain berpindah tetapi struktur halaman sama, cukup ubah variabel ini (atau di Cloudflare → Workers → Settings → Variables). Jika upstream mengalihkan ke domain lain, API mengembalikan `UPSTREAM_REDIRECT` dengan petunjuk untuk memperbarui variabel ini; redirect lintas domain tidak pernah diikuti otomatis.

Pola path upstream (halaman episode, endpoint AJAX) ada di `src/server/config/sources.ts` (`SAMEHADAKU_PATHS`).

## Struktur

- `src/server/config/sources.ts` — base URL, pola path upstream, CORS origin.
- `src/server/lib/` — `response.ts` (envelope), `errors.ts` (AppError), `http.ts` (fetch aman: timeout, redirect terkontrol), `urlSafety.ts` (validasi URL), `html.ts` (ekstraksi iframe), `log.ts`.
- `src/server/providers/samehadaku/` — `parser.ts` (HTML → data), `serverToken.ts` (kode serverId), `resolver.ts` (serverId → URL player), `service.ts`.
- `src/server/routes/` — kontrak endpoint publik.
- `tests/` — pengujian (`npm test`).

## Format response

```json
{ "status": "success", "creator": "Adam Snyder", "message": "", "data": { }, "pagination": null }
```

Error (HTTP 4xx/5xx):

```json
{ "status": "error", "creator": "Adam Snyder", "message": "…", "data": null, "pagination": null,
  "error": { "code": "SERVER_UNRESOLVED", "message": "…" } }
```

- `status` adalah string `"success"` / `"error"` (sebelumnya boolean `true`/`false`).
- `pagination` adalah objek pada endpoint berpaginasi (`/ongoing`, `/completed`, `/rank`, `/genre/:slug`), selain itu `null`. Objek yang sama tetap ada di `data.pagination` untuk kompatibilitas.
- `error.{code,message}` dipertahankan dari format lama.
- Kode error: `MISSING_QUERY`, `MISSING_URL`, `INVALID_URL`, `INVALID_SLUG`, `INVALID_SERVER_ID`, `NOT_FOUND`, `UNSAFE_URL`, `UNSUPPORTED_SERVER`, `SERVER_UNRESOLVED`, `UPSTREAM_BLOCKED`, `UPSTREAM_ERROR`, `UPSTREAM_TIMEOUT`, `UPSTREAM_UNREACHABLE`, `UPSTREAM_REDIRECT`, `UPSTREAM_PARSE_ERROR`, `ENDPOINT_NOT_FOUND`, `INTERNAL_ERROR`.

## Alur episode → server → player

1. `GET /v1/anime/episode/:slug` membaca halaman episode (`/episode/{slug}/`, fallback `/{slug}/`) dan mengambil setiap elemen `[data-post][data-nume][data-type]` sebagai server. Setiap server mendapat `serverId` = Base64URL dari `{p: post, n: nume, t: type, e: slug}`. **Token tidak berisi URL.**
2. `GET /v1/anime/server/:serverId` memvalidasi token, lalu dua POST ke `{BASE}/wp-admin/admin-ajax.php` (endpoint dari konfigurasi, bukan dari token): (a) `action=<NONCE_ACTION>` untuk mengambil nonce, (b) `action=<STREAM_ACTION>&post=…&nume=…&type=…&nonce=…`. Lalu mengambil `<iframe src>` dari respons, memvalidasi URL, dan mengembalikan:

```json
{ "status": "success", "creator": "Adam Snyder", "message": "",
  "data": { "url": "<URL player nyata>", "embedUrl": "<sama>", "streamUrl": "<sama>" }, "pagination": null }
```

`embedUrl` / `streamUrl` hanya alias kompatibilitas dari `url`.

### ID action AJAX (NONCE_ACTION / STREAM_ACTION)

Samehadaku memakai action berupa hash yang bisa berubah. Default ada di `config/sources.ts` dan **belum diverifikasi**. Jika `/server/:id` mengembalikan `UPSTREAM_REJECTED` (HTTP 403, body `-1`), cari nilai yang benar: buka halaman episode → DevTools → Network → klik sebuah server → lihat dua request POST ke `admin-ajax.php` (pertama hanya `action`, kedua berisi `action, post, nume, type, nonce`). Isi di `wrangler.toml`:

```toml
[vars]
NONCE_ACTION = "<action request pertama>"   # kosongkan ("") bila tidak ada langkah nonce
STREAM_ACTION = "<action request kedua>"
```

### Keamanan URL

URL hasil resolusi hanya diterima bila: skema http/https; tanpa kredensial; port 80/443; bukan localhost/`.local`/`.internal`/hostname satu-label/IP privat-loopback-link-local/IPv6 literal; bukan domain iklan/pemendek tautan/widget (daftar di `lib/urlSafety.ts`); bukan berkas statis/unduhan. URL embed **tidak pernah di-fetch** oleh API. Endpoint `/v1/img` juga memvalidasi setiap hop redirect, mewajibkan `Content-Type: image/*`, dan membatasi 10 MB.

Jika server tidak dapat diselesaikan, API mengembalikan error eksplisit; tidak ada URL pengganti.

## Pengembangan & deploy

```bash
npm install
npm test            # unit test (node:test via tsx)
npm run build       # tsc -b && vite build
npx wrangler deploy
```

Setelah deploy, verifikasi manual terhadap upstream nyata (lihat bagian "Catatan pengujian"):

```bash
curl https://<worker>/health
curl https://<worker>/v1/anime/ongoing
curl https://<worker>/v1/anime/episode/skyb-episode-1-sub-indo
curl https://<worker>/v1/anime/server/<serverId dari respons episode>
```

## Catatan pengujian

Parser katalog/detail bersifat heuristik (berbasis pola umum) dan belum divalidasi terhadap HTML Samehadaku asli di repositori ini; parser server/episode mengikuti format `data-post/data-nume/data-type` + `player_ajax` yang didokumentasikan scraper komunitas. Struktur upstream dapat berubah; bila itu terjadi API mengembalikan `UPSTREAM_PARSE_ERROR` / `SERVER_UNRESOLVED`, bukan data kosong atau URL palsu. Jika Workers diblokir proteksi bot upstream, API mengembalikan `UPSTREAM_BLOCKED`.

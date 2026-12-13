# SnyderStream API (v1) — Modular Anime & Donghua REST API

Backend REST API mandiri untuk **SnyderStream** (`stream.adamsnyder.my.id`), berjalan 100% di **Cloudflare Workers** tanpa login, tanpa API key, dan tanpa biaya database.

## Fitur Utama
- **Identical Contract:** Endpoint `/v1/anime/*` (Otakudesu) dan `/v1/donghua/*` (Sanka) mengembalikan struktur JSON yang 100% identik.
- **Ganti Domain Tanpa Deploy Ulang:** Cukup ubah `OTAKUDESU_BASE_URL` atau `SANKA_BASE_URL` di Cloudflare Dashboard Variables jika situs sumber berpindah alamat.
- **Auto-Fallback Mirror:** Mendukung `OTAKUDESU_BACKUP_URLS` (dipisahkan koma).
- **Tiered Edge Caching:** Cache otomatis via Cloudflare Cache API (`SHORT`: 10 menit, `MEDIUM`: 2 jam, `LONG`: 12 jam).

## Baru di v1.1 (khusus SnyderStream)
- **Poster anti-gagal:** parser membaca poster lazy-load (`data-src`, `srcset`), dan setiap `poster` otomatis punya `posterProxy` (`/v1/img?url=`) yang mengirim Referer sumber. Menyelesaikan poster donghua yang tidak muncul karena hotlink protection.
- **`/v1/poster?title=&category=`:** poster pengganti dari AniList, di-cache 7 hari dan dipakai bersama semua pengunjung.
- **Slug donghua yang benar:** `slug` kartu selalu slug seri, dengan `kind`, `episodeSlug`, dan `episodeNumber` tambahan. `/v1/:category/resolve/:slug` menentukan slug seri yang pasti.
- **Tahan error:** cache `stale-if-error` (data lama dipakai sampai 24 jam bila sumber down, ditandai `meta.stale`), request identik digabung, dan header `Cache-Control` untuk browser dan CDN.
- **`/v1/search?q=`:** cari anime dan donghua sekaligus.
- Error upstream melaporkan semua percobaan mirror di `error.details.attempts`.

> Cache API Cloudflare **tidak aktif di `*.workers.dev`**. Pasang custom domain (mis. `api.adamsnyder.my.id`) supaya cache edge, proxy gambar, dan stale-if-error bekerja penuh.

## Pengelompokan API
Halaman utama (`/`) adalah dokumentasi yang dikelompokkan:

| Grup | Isi |
|---|---|
| **Stream** | `/v1/anime/*` (provider **Otakudesu**) dan `/v1/donghua/*` (provider **Sanka**) |
| **Utilitas** | `/v1/search`, `/v1/img`, `/v1/poster`, `/health` |

Buka langsung ke grup tertentu: `/#stream/anime`, `/#stream/donghua`, `/#tools`. Daftar grup juga tersedia sebagai JSON di `GET /v1`.

## Sumber donghua
Donghua memakai API JSON Sanka (`SANKA_BASE_URL`), bukan scraping Anichin, jadi tidak terkena proteksi bot. Konsekuensinya genre, batch, A-Z, dan rank hanya tersedia untuk anime (donghua menjawab HTTP 501 `NOT_SUPPORTED`).

## Instalasi & Menjalankan Lokal
```bash
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

## Deploy ke Cloudflare Workers
```bash
npx wrangler login
npm run deploy
```

# ADAM API (v1.2) — Modular Anime & Donghua REST API

Backend REST API mandiri untuk **SnyderStream** (`stream.adamsnyder.my.id`), berjalan 100% di **Cloudflare Workers** tanpa login, tanpa API key, dan tanpa biaya database.

## Fitur Utama
- **Identical Contract:** Endpoint `/v1/anime/*` (Otakudesu) dan `/v1/donghua/*` (Anichin) mengembalikan struktur JSON yang 100% identik.
- **Ganti Domain Tanpa Deploy Ulang:** Cukup ubah `OTAKUDESU_BASE_URL` atau `ANICHIN_BASE_URL` di Cloudflare Dashboard Variables jika situs sumber berpindah alamat.
- **Auto-Fallback Mirror:** Mendukung `OTAKUDESU_BACKUP_URLS` / `ANICHIN_BACKUP_URLS` (dipisahkan koma).
- **Tiered Edge Caching:** Cache otomatis via Cloudflare Cache API (`SHORT`: 10 menit, `MEDIUM`: 2 jam, `LONG`: 12 jam).

## Baru di v1.1 (khusus SnyderStream)
- **Poster anti-gagal:** parser membaca poster lazy-load (`data-src`, `srcset`), dan setiap `poster` otomatis punya `posterProxy` (`/v1/img?url=`) yang mengirim Referer sumber. Menyelesaikan poster donghua yang tidak muncul karena hotlink protection.
- **`/v1/poster?title=&category=`:** poster pengganti dari AniList, di-cache 7 hari dan dipakai bersama semua pengunjung.
- **Slug donghua yang benar:** kartu beranda Anichin mengarah ke episode. Sekarang `slug` selalu slug seri, dengan `kind`, `episodeSlug`, dan `episodeNumber` tambahan. `/v1/:category/resolve/:slug` menentukan slug seri yang pasti.
- **Tahan error:** cache `stale-if-error` (data lama dipakai sampai 24 jam bila sumber down, ditandai `meta.stale`), request identik digabung, dan header `Cache-Control` untuk browser dan CDN.
- **`/v1/search?q=`:** cari anime dan donghua sekaligus.
- Default `ANICHIN_BASE_URL` sekarang `https://anichin.moe`. Error upstream kini melaporkan semua percobaan mirror di `error.details.attempts`.

> Cache API Cloudflare **tidak aktif di `*.workers.dev`**. Pasang custom domain (mis. `api.adamsnyder.my.id`) supaya cache edge, proxy gambar, dan stale-if-error bekerja penuh.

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


## Catatan Operasional & Troubleshooting

### 1. Urutan mengambil data episode anime

Jangan menguji `/v1/anime/episode/` dengan slug contoh buatan. Slug episode harus berasal dari response detail seri:

1. Panggil `GET /v1/anime/detail/{seriesSlug}` menggunakan slug seri yang diambil dari hasil home/search.
2. Ambil salah satu nilai `data.episodes[].slug` dari response.
3. Panggil `GET /v1/anime/episode/{episodeSlug}` dengan nilai tersebut secara persis.
4. Ambil `serverId` dari response episode untuk memanggil `/v1/anime/server/{serverId}`.

Dokumentasi interaktif sengaja tidak mengisi slug episode Naruto statis karena slug itu belum tentu tersedia di provider dan dapat menghasilkan 404 yang menyesatkan.

### 2. Memahami error provider

- `SOURCE_NOT_FOUND` / HTTP 404: upstream menyatakan path/slug tidak ditemukan.
- `MEDIA_NOT_FOUND` atau `EPISODE_NOT_FOUND`: halaman berhasil diambil, tetapi parser belum menemukan judul media/episode yang diharapkan. Periksa slug aktual dan struktur HTML provider.
- `UPSTREAM_RATE_OR_BLOCK` / HTTP 502: upstream menolak request (misalnya 403 atau 429). Ini bukan error routing Hono.
- `UPSTREAM_TIMEOUT` / HTTP 504: upstream tidak merespons dalam batas waktu.
- `PARSE_EMPTY_RESULT`: halaman berhasil diambil tetapi daftar tidak bisa diparse; kemungkinan struktur HTML provider berubah.

HTTP 403 tidak boleh dianggap selesai hanya dengan mengubah User-Agent atau header. Gunakan domain/mirror cadangan yang memang dikelola atau diizinkan oleh sumbernya.

### 3. Konfigurasi mirror

Isi Cloudflare Worker Variables dengan URL base mirror yang valid, dipisahkan koma:

- `OTAKUDESU_BASE_URL`
- `OTAKUDESU_BACKUP_URLS`
- `ANICHIN_BASE_URL`
- `ANICHIN_BACKUP_URLS`

Jangan isi path endpoint di variable tersebut; cukup origin/domain, misalnya `https://domain-sumber.example`. Semua mirror akan dicoba berurutan. Jika semua mirror menolak request, API tetap mengembalikan error upstream beserta daftar percobaan, bukan membuat data palsu.

### 4. Verifikasi setelah deploy

Tes secara berurutan:

1. `GET /health`
2. `GET /v1/anime/home`
3. `GET /v1/donghua/home`
4. Ambil slug dari item home/search, lalu tes endpoint detail.
5. Ambil `episodes[].slug` dari detail anime, lalu tes endpoint episode.
6. Periksa `meta.cached` dan `meta.stale` untuk mengetahui apakah data berasal dari cache atau fallback data lama.

Cache API Cloudflare memerlukan custom domain sebagaimana dijelaskan di atas. Pada `workers.dev`, request tetap berfungsi tetapi cache edge/stale-if-error tidak tersedia.

## Perubahan v1.2

- Timeout HTTP sekarang mencakup proses membaca response body, bukan hanya menunggu response headers.
- Resolver slug tidak lagi menyamarkan gangguan upstream 5xx sebagai slug yang tidak ditemukan.
- Parser judul episode Otakudesu menggunakan selector fallback untuk variasi wrapper HTML.
- Dokumentasi endpoint episode tidak lagi memakai contoh slug Naruto statis yang belum tervalidasi; gunakan slug aktual dari `episodes[]`.
